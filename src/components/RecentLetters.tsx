"use client";

export interface CartaGuardada {
  id: string;
  nombre: string;
  ciudad: string;
  respuesta: {
    saludo: string;
    cuerpo: string;
    despedida: string;
    posdata: string;
  };
  createdAt: string;
}

interface RecentLettersProps {
  cartas: CartaGuardada[];
  cargando: boolean;
  onBorrarHistorial?: () => void | Promise<void>;
  borrando?: boolean;
  error?: string | null;
  mensaje?: string | null;
}

export function RecentLetters({ cartas, cargando, onBorrarHistorial, borrando = false, error, mensaje }: RecentLettersProps) {
  if (cargando) {
    return (
      <div className="space-y-3" aria-live="polite">
        <p className="text-sm text-[#F5E8D0]/75">Cargando tus cartas guardadas...</p>
      </div>
    );
  }

  if (cartas.length === 0 && !error && !mensaje && !borrando) {
    return (
      <div className="rounded-2xl border border-dashed border-[#D4AF37]/30 bg-[#081827]/50 p-6 text-center">
        <p className="font-display text-xl font-semibold text-[#F5E8D0]">
          Aún no tienes cartas guardadas
        </p>
        <p className="mt-1 text-sm text-[#F5E8D0]/75">
          Aquí aparecerán las respuestas de Santa que decidas guardar en tu sesión privada.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4" aria-busy={borrando}>
      {error && <p role="alert" className="rounded-lg border border-[#D4AF37]/50 bg-[#081827]/80 p-3 text-sm text-[#F5E8D0]">{error}</p>}
      {mensaje && <p role="status" className="text-sm text-[#F5E8D0]">{mensaje}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4AF37]/30 bg-[#081827]/50 p-4">
        <div className="max-w-md text-xs leading-relaxed text-[#F5E8D0]/85">
          <p className="font-semibold text-[#E8C785]">Tu archivo postal en este navegador</p>
          <p className="mt-1">Si compartes este navegador y sesión, otra persona podría ver tus cartas. Bórralas cuando termines. Si pierdes la cookie de sesión, no podrás recuperar ni borrar este historial desde el navegador.</p>
        </div>
        {onBorrarHistorial && (
          <button
            type="button"
            disabled={borrando}
            onClick={() => {
              if (window.confirm("¿Quieres borrar todas las cartas guardadas en esta sesión?")) {
                void onBorrarHistorial();
              }
            }}
            className="rounded-lg border border-[#D4AF37]/50 px-3 py-2 text-xs font-semibold text-[#F5E8D0] transition disabled:cursor-not-allowed disabled:opacity-50 hover:bg-[#A51D30] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8C785]"
          >
            {borrando ? "Borrando historial..." : "Borrar historial"}
          </button>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {cartas.map((item) => {
          const fechaGuardada = new Date(item.createdAt);
          const fecha = Number.isNaN(fechaGuardada.getTime()) ? "Sin fecha" : fechaGuardada.toLocaleDateString("es-ES", {
            day: "2-digit",
            month: "short",
          });

          return (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-[#D4AF37]/30 bg-[#F5E8D0]/95 p-5 text-[#081827] shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-2 border-b border-[#081827]/10 pb-2">
                  <div>
                    <h4 className="font-display text-lg font-bold text-[#081827]">{item.nombre}</h4>
                    <p className="text-xs font-medium text-[#123D32]">{item.ciudad}</p>
                  </div>
                  <span className="rounded-full bg-[#A51D30]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#A51D30]">
                    {fecha}
                  </span>
                </div>
                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#081827]/90">
                  {item.respuesta.saludo}
                </p>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#081827]/90">
                  {item.respuesta.cuerpo}
                </p>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm font-semibold">
                  {item.respuesta.despedida}
                </p>
                <p className="mt-2 whitespace-pre-wrap break-words text-xs italic">
                  {item.respuesta.posdata}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
