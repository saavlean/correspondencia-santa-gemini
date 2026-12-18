"use client";

import Image from "next/image";
import { ChristmasCountdown } from "./ChristmasCountdown";
import { PostalStampSvg } from "./PostalStampSvg";

interface NorthPoleHeroProps {
  animationsEnabled: boolean;
  onToggleAnimations: () => void;
}

export function NorthPoleHero({ animationsEnabled, onToggleAnimations }: NorthPoleHeroProps) {
  return (
    <header className="no-print relative isolate overflow-hidden border-b border-[#e8c785]/30 bg-[#071321] text-[#f5e8d0]">
      <div className="relative z-10 mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8 lg:px-10">
        <div className="flex items-center gap-3">
          <PostalStampSvg className="h-12 w-12 shrink-0" />
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#e8c785]">Oficina postal oficial · 90°00&apos;N</p>
            <p className="font-display text-xl font-semibold">North Pole Express</p>
          </div>
        </div>
        <button type="button" onClick={onToggleAnimations} aria-pressed={!animationsEnabled} className="rounded-full border border-[#e8c785]/40 bg-[#10283b] px-4 py-2.5 text-xs font-medium transition hover:bg-[#164d48]">
          <span aria-hidden="true" className={`mr-2 inline-block h-2 w-2 rounded-full ${animationsEnabled ? "bg-[#e8c785]" : "bg-white/40"}`} />
          {animationsEnabled ? "Pausar nieve y efectos" : "Activar nieve y efectos"}
        </button>
      </div>

      <div className="relative mx-auto max-w-[1600px] px-3 sm:px-6">
        <figure className="relative m-0 overflow-hidden rounded-[24px] border border-[#e8c785]/40 shadow-[0_20px_70px_#0008] sm:rounded-[32px]">
          <Image src="/cinematic/north-pole-hero.webp" alt="Santa y sus renos vuelan sobre una aldea nevada del Polo Norte, iluminada por la luna y la aurora boreal." width={1536} height={633} sizes="100vw" priority className="block h-auto w-full" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#071321]/75 via-transparent to-transparent" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {Array.from({ length: 14 }, (_, i) => (
              <span key={i} className={`${animationsEnabled ? "cinematic-glimmer" : ""} absolute rounded-full bg-[#fff4ce] shadow-[0_0_12px_3px_#f7d89888]`} style={{ left: `${12 + (i * 23) % 77}%`, top: `${8 + (i * 17) % 63}%`, width: i % 3 === 0 ? 3 : 2, height: i % 3 === 0 ? 3 : 2, animationDelay: `${i * 0.38}s` }} />
            ))}
          </div>
          <figcaption className="absolute bottom-0 left-0 right-0 flex items-end justify-between gap-2 px-4 pb-3 sm:px-8 sm:pb-6">
            <div><p className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#ffe0a0] sm:text-xs">Postal desde el Polo Norte</p><p className="mt-1 font-display text-base font-semibold text-white sm:text-2xl">La ruta de Nochebuena</p></div>
            <span className="hidden rounded-full border border-[#e8c785]/45 bg-[#071321]/75 px-4 py-2 font-mono text-[10px] tracking-widest sm:inline-block">NAVIDAD 2026</span>
          </figcaption>
        </figure>
      </div>

      <div className="relative mx-auto max-w-6xl px-5 pb-10 pt-9 text-center sm:px-8 sm:pb-14 sm:pt-12">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,#22564b50,transparent_70%)]" />
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.28em] text-[#e8c785] sm:text-xs">Edición especial V3.0 · Christmas Cinematic Experience</p>
        <h1 className="mx-auto mt-4 max-w-5xl font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">La Correspondencia de <span className="text-[#e8c785]">Santa</span></h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#f5e8d0]/85 sm:text-lg">Una carta, un viaje mágico al Polo Norte y una postal escrita especialmente para ti. Cuando la IA está habilitada, Google Gemini personaliza la respuesta de Santa.</p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
          <a href="#escritorio-postal" className="inline-flex items-center justify-center gap-3 rounded-xl border border-[#e8c785]/70 bg-linear-to-br from-[#b72b42] to-[#751827] px-7 py-4 text-sm font-semibold text-[#fff4df] shadow-[0_10px_35px_#a51d3055] transition hover:-translate-y-0.5 hover:brightness-110">Escribir mi carta <span aria-hidden="true">→</span></a>
          <ChristmasCountdown />
        </div>
        <div aria-hidden="true" className="mx-auto mt-9 flex max-w-md items-center gap-4 text-[#e8c785]"><span className="h-px flex-1 bg-linear-to-r from-transparent to-[#e8c785]/50" /><span>✦</span><span className="h-px flex-1 bg-linear-to-l from-transparent to-[#e8c785]/50" /></div>
        <div className="mt-6 grid gap-3 text-left sm:grid-cols-3">
          {[["01", "Escribe tu deseo", "Una carta para Santa"], ["02", "Viaje al Polo Norte", "La magia de la correspondencia"], ["03", "Recibe tu postal", "Un recuerdo para guardar o imprimir"]].map(([n, title, desc]) => (
            <div key={n} className="flex items-center gap-4 rounded-2xl border border-[#e8c785]/25 bg-[#11283a]/75 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#e8c785]/40 font-mono text-sm text-[#e8c785]">{n}</span>
              <div><p className="font-display text-lg font-semibold">{title}</p><p className="text-xs leading-relaxed text-[#f5e8d0]/75">{desc}</p></div>
            </div>
          ))}
        </div>
      </div>
    </header>
  );
}
