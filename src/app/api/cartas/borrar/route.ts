import { NextResponse, type NextRequest } from "next/server";
import { deriveUserId, readSessionToken, isTrustedOrigin } from "@/lib/session";
import { borrarCartasUsuario } from "@/lib/firestore";

export const runtime = "nodejs";

const headers = { "Cache-Control": "no-store" };

export async function DELETE(request: NextRequest) {
  if (!isTrustedOrigin(request)) {
    return NextResponse.json(
      { ok: false, error: "Origen de solicitud no autorizado." },
      { status: 403, headers }
    );
  }

  const token = readSessionToken(request);
  const userId = token ? deriveUserId(token) : null;
  if (!userId) {
    return NextResponse.json(
      { ok: false, error: "Sesión inválida. No se pueden borrar las cartas." },
      { status: 401, headers }
    );
  }

  try {
    const result = await borrarCartasUsuario(userId);

    if (result.error) {
      return NextResponse.json(
        {
          ok: false,
          borradas: result.borradas,
          parcial: true,
          error: "No se pudo confirmar el borrado completo. Inténtalo nuevamente.",
        },
        { status: 503, headers }
      );
    }

    if (result.parcial) {
      return NextResponse.json(
        {
          ok: false,
          borradas: result.borradas,
          parcial: true,
          mensaje: "Todavía quedan cartas. Inténtalo nuevamente para completar el borrado.",
        },
        { status: 200, headers }
      );
    }

    // Keep the session cookie intact, including after a successful deletion.
    return NextResponse.json(
      {
        ok: true,
        borradas: result.borradas,
        parcial: false,
        mensaje: "Tus cartas han sido borradas exitosamente.",
      },
      { status: 200, headers }
    );
  } catch {
    console.error("[api/cartas/borrar] delete_failed");
    return NextResponse.json(
      {
        ok: false,
        parcial: true,
        error: "No se pudo confirmar el borrado completo. Inténtalo nuevamente.",
      },
      { status: 503, headers }
    );
  }
}
