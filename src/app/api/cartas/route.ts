import { NextResponse, type NextRequest } from "next/server";
import { deriveUserId, readSessionToken } from "@/lib/session";
import { obtenerCartas } from "@/lib/firestore";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const HEADERS = { "Cache-Control": "no-store" };

export async function GET(request: NextRequest) {
  try {
    const token = readSessionToken(request);
    const userId = token ? deriveUserId(token) : null;

    // No valid session means no database query.
    if (!userId) {
      return NextResponse.json({ cartas: [] }, { headers: HEADERS });
    }

    const result = await obtenerCartas(userId);
    if (result.error) {
      return NextResponse.json(
        { error: "No se pudieron obtener las cartas. Inténtalo nuevamente." },
        { status: 503, headers: HEADERS }
      );
    }

    // Explicit allowlist: never expose the original letter or session hash.
    const cartas = result.cartas.map((c) => ({
      id: c.id,
      nombre: c.nombre,
      ciudad: c.ciudad,
      respuesta: {
        saludo: c.respuesta.saludo,
        cuerpo: c.respuesta.cuerpo,
        despedida: c.respuesta.despedida,
        posdata: c.respuesta.posdata,
      },
      createdAt: c.createdAt,
    }));

    return NextResponse.json({ cartas }, { headers: HEADERS });
  } catch {
    console.error("[api/cartas] read_failed");
    return NextResponse.json(
      { error: "No se pudieron obtener las cartas. Inténtalo nuevamente." },
      { status: 503, headers: HEADERS }
    );
  }
}
