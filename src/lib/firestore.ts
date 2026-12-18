import { Firestore, FieldValue, Timestamp } from "@google-cloud/firestore";
import type { RespuestaSanta } from "./santa";

const COLLECTION = "cartas";
const HISTORY_LIMIT = 20;
const DELETE_LIMIT = 100;
let client: Firestore | undefined;

function getFirestoreClient(): Firestore {
  if (!client) {
    const projectId = process.env.GOOGLE_CLOUD_PROJECT?.trim();
    client = new Firestore(projectId ? { projectId } : {});
  }
  return client;
}

function validOwner(userId: unknown): userId is string {
  return typeof userId === "string" && /^[a-f0-9]{64}$/.test(userId);
}

export interface CartaParaGuardar {
  nombre: string;
  ciudad: string;
  carta: string;
  respuesta: RespuestaSanta;
}

export interface CartaReciente {
  id: string;
  nombre: string;
  ciudad: string;
  respuesta: RespuestaSanta;
  createdAt: string;
}

function selectRespuesta(value: unknown): RespuestaSanta {
  if (!value || typeof value !== "object") throw new Error("Invalid response");
  const r = value as Record<string, unknown>;
  const { saludo, cuerpo, despedida, posdata } = r;
  if (typeof saludo !== "string" || typeof cuerpo !== "string" ||
      typeof despedida !== "string" || typeof posdata !== "string") {
    throw new Error("Invalid response");
  }
  return { saludo, cuerpo, despedida, posdata };
}

// Only call with validated server-side data and the owner derived from the cookie.
export async function guardarCarta(
  userId: string,
  consentimiento: boolean,
  datos: CartaParaGuardar
): Promise<{ success: boolean; docId?: string; error?: string; consentimiento?: boolean }> {
  if (consentimiento !== true) return { success: false, consentimiento: false };
  if (!validOwner(userId)) return { success: false, error: "invalid_owner" };
  try {
    const respuesta = selectRespuesta(datos.respuesta);
    const doc = await getFirestoreClient().collection(COLLECTION).add({
      nombre: datos.nombre,
      ciudad: datos.ciudad,
      carta: datos.carta,
      respuesta,
      userId,
      consentimiento: true,
      createdAt: FieldValue.serverTimestamp(),
    });
    return { success: true, docId: doc.id, consentimiento: true };
  } catch {
    console.error("[firestore] write_failed");
    return { success: false, error: "firestore_write_error" };
  }
}

export async function obtenerCartas(
  userId: string | null
): Promise<{ cartas: CartaReciente[]; error?: string }> {
  if (!validOwner(userId)) return { cartas: [] };
  try {
    const snapshot = await getFirestoreClient().collection(COLLECTION)
      .where("userId", "==", userId)
      .orderBy("createdAt", "desc")
      .limit(HISTORY_LIMIT)
      .select("nombre", "ciudad", "respuesta", "createdAt")
      .get();
    const cartas = snapshot.docs.map((doc): CartaReciente => {
      const data = doc.data();
      if (typeof data.nombre !== "string" || typeof data.ciudad !== "string" ||
          !(data.createdAt instanceof Timestamp)) {
        throw new Error("Invalid stored document");
      }
      return {
        id: doc.id,
        nombre: data.nombre,
        ciudad: data.ciudad,
        respuesta: selectRespuesta(data.respuesta),
        createdAt: data.createdAt.toDate().toISOString(),
      };
    });
    return { cartas };
  } catch {
    console.error("[firestore] read_failed");
    // The API must check error and return HTTP 503, not a successful empty list.
    return { cartas: [], error: "firestore_read_error" };
  }
}

export async function borrarCartasUsuario(
  userId: string | null
): Promise<{ borradas: number; parcial: boolean; error?: string }> {
  if (!validOwner(userId)) return { borradas: 0, parcial: false, error: "invalid_owner" };
  let borradas = 0;
  try {
    const db = getFirestoreClient();
    const query = db.collection(COLLECTION).where("userId", "==", userId);
    const snapshot = await query.limit(DELETE_LIMIT).select().get();
    if (!snapshot.empty) {
      const batch = db.batch();
      for (const doc of snapshot.docs) batch.delete(doc.ref);
      await batch.commit();
      borradas = snapshot.size;
    }
    const remaining = await query.limit(1).select().get();
    return { borradas, parcial: !remaining.empty };
  } catch {
    console.error("[firestore] delete_failed");
    return { borradas, parcial: true, error: "firestore_delete_error" };
  }
}
