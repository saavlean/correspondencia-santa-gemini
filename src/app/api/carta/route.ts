import { NextResponse, type NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { generarRespuesta, type RespuestaSanta } from "@/lib/santa";
import { guardarCarta } from "@/lib/firestore";
import { deriveUserId, generateSessionToken, readSessionToken, setSessionCookie, isTrustedOrigin } from "@/lib/session";

const MAX_NOMBRE = 60;
const MAX_CIUDAD = 80;
const MAX_CARTA = 500;
const MIN_EDAD = 1;
const MAX_EDAD = 120;
const MAX_BODY_BYTES = 8 * 1024;
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 60_000;
let rateLimitWindowStart = 0;
let rateLimitRequests = 0;

function reservarSolicitud(): number {
  const ahora = Date.now();
  if (rateLimitRequests === 0 || ahora - rateLimitWindowStart >= RATE_LIMIT_WINDOW_MS) {
    rateLimitWindowStart = ahora;
    rateLimitRequests = 0;
  }
  if (rateLimitRequests >= RATE_LIMIT_MAX) {
    return Math.max(1, Math.ceil((rateLimitWindowStart + RATE_LIMIT_WINDOW_MS - ahora) / 1000));
  }
  rateLimitRequests++;
  return 0;
}

export interface CartaPrivada {
  id: string;
  nombre: string;
  ciudad: string;
  carta: string;
  fechaISO: string;
}

export interface PostalRespuesta {
  id: string;
  nombre: string;
  ciudad: string;
  respuesta: RespuestaSanta;
  fechaISO: string;
}

function limpiarTexto(valor: unknown): string {
  if (typeof valor !== "string") return "";
  return valor.replace(/\s+/g, " ").trim();
}

function jsonError(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET() {
  return NextResponse.json({ cartas: [] }, { status: 200, headers: { "Cache-Control": "no-store" } });
}

class BodyTooLargeError extends Error {}

async function leerJsonLimitado(request: Request): Promise<unknown> {
  const longitud = request.headers.get("content-length");
  if (longitud !== null && Number(longitud) > MAX_BODY_BYTES) throw new BodyTooLargeError();
  if (!request.body) throw new Error("Cuerpo vacío");
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let texto = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BODY_BYTES) {
        void reader.cancel().catch(() => {});
        throw new BodyTooLargeError();
      }
      texto += decoder.decode(value, { stream: true });
    }
    texto += decoder.decode();
    return JSON.parse(texto) as unknown;
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: NextRequest) {
  if (!isTrustedOrigin(request)) return jsonError("Origen de solicitud no autorizado.", 403);
  let body: Record<string, unknown>;
  try {
    const parsed = await leerJsonLimitado(request);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return jsonError("El cuerpo de la solicitud debe ser un objeto JSON válido.", 400);
    }
    body = parsed as Record<string, unknown>;
  } catch (error) {
    if (error instanceof BodyTooLargeError) return jsonError("La solicitud supera el tamaño máximo permitido de 8 KiB.", 413);
    return jsonError("No se pudo interpretar el JSON enviado.", 400);
  }

  const nombre = limpiarTexto(body.nombre);
  const ciudad = limpiarTexto(body.ciudad);
  const carta = limpiarTexto(body.carta);
  const edad = body.edad;
  if (edad !== undefined && (typeof edad !== "number" || !Number.isInteger(edad) || edad < MIN_EDAD || edad > MAX_EDAD)) {
    return jsonError(`La edad debe ser un número entero entre ${MIN_EDAD} y ${MAX_EDAD}.`, 400);
  }
  if (!nombre) return jsonError("El nombre es obligatorio.", 400);
  if (nombre.length > MAX_NOMBRE) return jsonError(`El nombre no puede superar los ${MAX_NOMBRE} caracteres.`, 400);
  if (!ciudad) return jsonError("La ciudad es obligatoria.", 400);
  if (ciudad.length > MAX_CIUDAD) return jsonError(`La ciudad no puede superar los ${MAX_CIUDAD} caracteres.`, 400);
  if (!carta) return jsonError("La carta para Santa es obligatoria.", 400);
  if (carta.length > MAX_CARTA) return jsonError(`La carta no puede superar los ${MAX_CARTA} caracteres.`, 400);

  const segundosEspera = reservarSolicitud();
  if (segundosEspera > 0) {
    return NextResponse.json(
      { error: `Santa está recibiendo muchas cartas. Inténtalo nuevamente en ${segundosEspera} segundos.` },
      { status: 429, headers: { "Retry-After": String(segundosEspera), "Cache-Control": "no-store" } }
    );
  }

  let respuesta: RespuestaSanta;
  try {
    respuesta = await generarRespuesta({ nombre, ciudad, carta, edad });
  } catch {
    return jsonError("Ocurrió un error al procesar tu carta. Inténtalo nuevamente.", 500);
  }

  let id = randomUUID() as string;
  const fechaISO = new Date().toISOString();
  const consentimiento = body.guardarCarta === true;
  let guardada = false;
  let tokenNuevo: string | null = null;

  // Only the server derives ownership. Never accept owner IDs from the client.
  if (consentimiento) {
    try {
      const existente = readSessionToken(request);
      const token = existente ?? generateSessionToken();
      if (!existente) tokenNuevo = token;
      const userId = deriveUserId(token);
      if (userId) {
        const resultado = await guardarCarta(userId, true, { nombre, ciudad, carta, respuesta });
        if (resultado.success && resultado.docId) {
          id = resultado.docId;
          guardada = true;
        }
      }
    } catch {
      console.error("[carta] persistence_failed");
    }
  }

  const cartaPrivada: CartaPrivada = { id, nombre, ciudad, carta, fechaISO };
  const postal: PostalRespuesta = { id, nombre, ciudad, respuesta, fechaISO };
  const firestoreError = consentimiento && !guardada;
  const response = NextResponse.json(
    {
      ok: true,
      publicada: false,
      postal,
      cartaReciente: cartaPrivada,
      guardada,
      firestoreError,
      ...(firestoreError ? {
        firestoreErrorMessage: "Tu postal está lista, pero no se pudo confirmar el guardado de la carta."
      } : {}),
    },
    { status: 201, headers: { "Cache-Control": "no-store" } }
  );
  if (tokenNuevo) setSessionCookie(response, tokenNuevo);
  return response;
}
