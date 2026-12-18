"use client";

import { useEffect, useState } from "react";

interface TimeLeft {
  dias: number;
  horas: number;
  minutos: number;
  segundos: number;
  esNavidad: boolean;
}

function calcularTiempoRestante(ahora: Date): TimeLeft {
  const anio = ahora.getFullYear();
  const mes = ahora.getMonth();
  const dia = ahora.getDate();

  if (mes === 11 && dia === 25) {
    return { dias: 0, horas: 0, minutos: 0, segundos: 0, esNavidad: true };
  }

  const anioObjetivo = mes === 11 && dia > 25 ? anio + 1 : anio;
  const navidad = new Date(anioObjetivo, 11, 25, 0, 0, 0);
  const diff = Math.max(0, navidad.getTime() - ahora.getTime());

  const dias = Math.floor(diff / (1000 * 60 * 60 * 24));
  const horas = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutos = Math.floor((diff / (1000 * 60)) % 60);
  const segundos = Math.floor((diff / 1000) % 60);

  return { dias, horas, minutos, segundos, esNavidad: false };
}

export function ChristmasCountdown() {
  const [tiempo, setTiempo] = useState<TimeLeft | null>(null);

  useEffect(() => {
    const actualizar = () => setTiempo(calcularTiempoRestante(new Date()));
    actualizar();
    const id = window.setInterval(actualizar, 1000);
    return () => window.clearInterval(id);
  }, []);

  if (!tiempo) {
    return (
      <div
        aria-label="Cuenta regresiva para Navidad"
        className="inline-flex items-center gap-3 rounded-2xl border border-[#D4AF37]/30 bg-[#081827]/70 px-5 py-3 backdrop-blur-md"
      >
        <span className="text-xs uppercase tracking-[0.2em] text-[#D4AF37]">
          Calculando ruta del trineo...
        </span>
      </div>
    );
  }

  if (tiempo.esNavidad) {
    return (
      <div className="inline-flex items-center gap-3 rounded-2xl border border-[#D4AF37]/60 bg-[#A51D30]/30 px-6 py-3 backdrop-blur-md">
        <span className="font-display text-xl font-semibold text-[#F5E8D0]">
          ¡Hoy es Navidad! El trineo está en camino
        </span>
      </div>
    );
  }

  const bloques = [
    { valor: tiempo.dias, etiqueta: "Días" },
    { valor: tiempo.horas, etiqueta: "Horas" },
    { valor: tiempo.minutos, etiqueta: "Min" },
    { valor: tiempo.segundos, etiqueta: "Seg" },
  ];

  return (
    <div
      aria-label="Cuenta regresiva hasta Navidad"
      className="inline-flex flex-wrap items-center gap-2 sm:gap-3 rounded-2xl border border-[#D4AF37]/35 bg-[#081827]/75 px-4 py-3 shadow-[0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur-md"
    >
      <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
        Despegue del trineo
      </span>
      <div className="flex items-center gap-2">
        {bloques.map((b) => (
          <div
            key={b.etiqueta}
            className="flex min-w-[3.1rem] flex-col items-center rounded-xl border border-[#D4AF37]/20 bg-[#123D32]/50 px-2.5 py-1.5"
          >
            <span className="font-mono text-lg font-bold leading-none text-[#F5E8D0]">
              {String(b.valor).padStart(2, "0")}
            </span>
            <span className="mt-1 text-[10px] uppercase tracking-wider text-[#F5E8D0]/75">
              {b.etiqueta}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
