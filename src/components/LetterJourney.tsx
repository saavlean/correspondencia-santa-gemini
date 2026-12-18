"use client";

interface LetterJourneyProps {
  ciudad?: string;
  estadoEnvio: "escribiendo" | "enviando" | "recibida" | "respuesta_disponible";
}

function PostalEnvelope({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 80 60" fill="none" className={className}>
      <rect x="3" y="5" width="74" height="50" rx="6" fill="#f5e8d0" stroke="#d4af67" strokeWidth="2" />
      <path d="M5 52 29 30M75 52 51 30" stroke="#b7985b" strokeWidth="1.5" />
      <path d="M5 8 40 36 75 8" fill="#e8d4a9" stroke="#b7985b" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="40" cy="36" r="9" fill="#8c202d" stroke="#e8c785" strokeWidth="1.5" />
      <path d="m40 30 1.5 4.5H46l-3.7 2.7 1.4 4.3-3.7-2.7-3.7 2.7 1.4-4.3-3.7-2.7h4.5Z" fill="#e8c785" />
    </svg>
  );
}

export function LetterJourney({ ciudad, estadoEnvio }: LetterJourneyProps) {
  const origen = ciudad?.trim() || "Tu ciudad";
  const enviando = estadoEnvio === "enviando";
  const recibida = estadoEnvio === "recibida";
  const terminada = estadoEnvio === "respuesta_disponible";
  const actual = terminada ? 2 : enviando || recibida ? 1 : 0;
  const pasos = [
    { titulo: origen, subtitulo: "El comienzo de tu historia" },
    { titulo: "Polo Norte", subtitulo: "Oficina postal de los elfos" },
    { titulo: "Santa Claus", subtitulo: "Tu recuerdo de Navidad" },
  ];
  const mensaje = terminada
    ? "Tu postal ha llegado"
    : enviando
      ? "Tu carta está en camino"
      : recibida
        ? "Tu carta ha sido recibida"
        : "Todo empieza con un deseo";
  const detalle = terminada
    ? "Tu respuesta está lista para leer, imprimir o guardar."
    : enviando
      ? "Estamos preparando tu respuesta. Mantén esta página abierta."
      : recibida
        ? "Estamos preparando la entrega de tu postal."
        : "Escribe tu carta para comenzar el viaje al Polo Norte.";

  return (
    <section aria-label="El viaje de tu carta" className="no-print mt-6 overflow-hidden rounded-[24px] border border-[#e8c785]/35 bg-[#091b2a] shadow-[0_20px_60px_#0005]">
      <div className="relative isolate overflow-hidden px-5 pb-6 pt-6 sm:px-7 sm:pt-8">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[url('/cinematic/north-pole-hero.webp')] bg-cover bg-center" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,#07132180_0%,#07132155_35%,#091b2af5_100%)]" />
        <p className="text-center font-mono text-[10px] font-semibold uppercase tracking-[0.26em] text-[#f8d99a]">✦ &nbsp; Ruta postal · Express Ártico &nbsp; ✦</p>
        <h3 className="mt-2 text-center font-display text-3xl font-bold text-[#fff3d8] drop-shadow-lg">El viaje de tu carta</h3>
        <div aria-hidden="true" className="relative mx-auto mt-5 flex h-28 max-w-sm items-center justify-center">
          <div className="absolute inset-x-4 top-1/2 h-px bg-gradient-to-r from-transparent via-[#f8d99a] to-transparent shadow-[0_0_15px_#e8c785]" />
          <div className={`absolute h-24 w-24 rounded-full bg-[#e8c785]/25 blur-2xl ${enviando ? "cinematic-glimmer" : ""}`} />
          <span className="absolute left-[15%] top-[28%] text-xl text-[#f8d99a] cinematic-glimmer">✧</span>
          <span className="absolute right-[15%] bottom-[18%] text-2xl text-[#f8d99a] cinematic-glimmer">✦</span>
          <PostalEnvelope className={`relative h-20 w-28 drop-shadow-[0_8px_14px_#0009] ${enviando ? "animate-envelope" : ""}`} />
        </div>
        <div role="status" aria-live="polite" className="relative mx-auto mt-1 max-w-md rounded-2xl border border-[#e8c785]/25 bg-[#071321]/90 px-4 py-4 text-center shadow-lg">
          <p className="font-display text-xl font-semibold text-[#f8d99a]">{mensaje}</p>
          <p className="mt-1 text-sm leading-relaxed text-[#f5e8d0]">{detalle}</p>
          {enviando && <div aria-hidden="true" className="mx-auto mt-3 h-1 w-28 rounded-full bg-[#e8c785]/30"><div className="cinematic-glimmer h-full rounded-full bg-[#e8c785]" /></div>}
        </div>
      </div>
      <ol className="grid gap-3 border-t border-[#e8c785]/20 bg-[#091b2a] px-4 py-5 sm:grid-cols-3 sm:gap-0 sm:px-5">
        {pasos.map((paso, index) => {
          const completo = index < actual || terminada;
          const activo = index === actual && !terminada;
          return (
            <li key={index} aria-current={activo ? "step" : undefined} className="relative flex min-w-0 items-start gap-3 sm:flex-col sm:items-center sm:gap-2 sm:text-center">
              {index < pasos.length - 1 && <span aria-hidden="true" className={`absolute left-5 top-11 h-5 w-px sm:left-[calc(50%+22px)] sm:top-5 sm:h-px sm:w-[calc(100%-44px)] ${completo ? "bg-[#e8c785]" : "bg-[#e8c785]/25"}`} />}
              <span aria-hidden="true" className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border font-mono text-sm font-bold ${completo ? "border-[#e8c785] bg-[#e8c785] text-[#071321]" : activo ? "border-[#e8c785] bg-[#164d48] text-[#fff3d8] shadow-[0_0_18px_#e8c78545]" : "border-[#e8c785]/35 bg-[#10283b] text-[#e8c785]"}`}>{completo ? "✓" : `0${index + 1}`}</span>
              <div className="min-w-0 sm:px-2">
                <p className="break-words font-display text-base font-semibold text-[#fff3d8]">{paso.titulo}</p>
                <p className="mt-1 text-xs leading-relaxed text-[#f5e8d0]/80">{paso.subtitulo}</p>
                <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#e8c785]">{completo ? "Completado" : activo ? "En curso" : "Pendiente"}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
