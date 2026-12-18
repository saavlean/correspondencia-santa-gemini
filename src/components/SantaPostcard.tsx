"use client";

import { useState } from "react";
import { PostalStampSvg } from "./PostalStampSvg";

export interface RespuestaSanta {
  saludo: string;
  cuerpo: string;
  despedida: string;
  posdata: string;
}

export interface PostalRespuesta {
  id: string;
  nombre: string;
  ciudad: string;
  respuesta: RespuestaSanta;
  fechaISO: string;
}

interface SantaPostcardProps {
  postal: PostalRespuesta | null;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];

  for (const paragraph of paragraphs) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean).flatMap((word) => {
      if (ctx.measureText(word).width <= maxWidth) return [word];
      const chunks: string[] = [];
      let chunk = "";
      for (const char of word) {
        if (chunk && ctx.measureText(chunk + char).width > maxWidth) {
          chunks.push(chunk);
          chunk = "";
        }
        chunk += char;
      }
      if (chunk) chunks.push(chunk);
      return chunks;
    });
    if (words.length === 0) {
      lines.push("");
      continue;
    }

    let currentLine = words[0];
    for (let i = 1; i < words.length; i += 1) {
      const candidate = `${currentLine} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
      } else {
        lines.push(currentLine);
        currentLine = words[i];
      }
    }
    lines.push(currentLine);
  }

  return lines;
}

export function SantaPostcard({ postal }: SantaPostcardProps) {
  const [descargando, setDescargando] = useState(false);
  const [errorDescarga, setErrorDescarga] = useState(false);

  if (!postal) {
    return (
      <div className="relative isolate flex min-h-[380px] flex-col items-center justify-center overflow-hidden rounded-[24px] border border-[#e8c785]/40 bg-[#0d2334] px-8 py-12 text-center shadow-[0_20px_60px_#0004]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_30%,#315e5b,transparent_65%)]" />
        <div aria-hidden="true" className="mb-5 flex items-center gap-4 text-[#e8c785]"><span>✧</span><PostalStampSvg className="h-24 w-24 drop-shadow-[0_0_20px_#e8c78555]" /><span>✧</span></div>
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#e8c785]">Correspondencia reservada</p>
        <h3 className="mt-3 font-display text-3xl font-semibold text-[#fff3d8]">Tu postal aparecerá aquí</h3>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#f5e8d0]/90">Cuando envíes tu carta, los elfos la sellarán y recibirás la respuesta personalizada de Santa Claus lista para imprimir o descargar.</p>
      </div>
    );
  }

  const fechaFormateada = new Date(postal.fechaISO).toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  function manejarImpresion() {
    window.print();
  }

  function manejarDescargaPng() {
    if (!postal) return;
    setDescargando(true);
    setErrorDescarga(false);

    try {
      const width = 1400;
      const paddingX = 110;
      const contentWidth = width - paddingX * 2;

      const measureCanvas = document.createElement("canvas");
      const mCtx = measureCanvas.getContext("2d");
      if (!mCtx) throw new Error("Canvas no disponible");

      mCtx.font = "600 34px Georgia, serif";
      const saludoLines = wrapLines(mCtx, postal.respuesta.saludo, contentWidth);

      mCtx.font = "400 28px system-ui, -apple-system, sans-serif";
      const cuerpoLines = wrapLines(mCtx, postal.respuesta.cuerpo, contentWidth);
      mCtx.font = "500 28px system-ui, -apple-system, sans-serif";
      const despedidaLines = wrapLines(
        mCtx,
        postal.respuesta.despedida,
        contentWidth
      );

      mCtx.font = "italic 24px Georgia, serif";
      const posdataLines = wrapLines(mCtx, postal.respuesta.posdata, contentWidth);

      mCtx.font = "700 48px Georgia, serif";
      const nombreLines = wrapLines(mCtx, `Para: ${postal.nombre}`, contentWidth);
      mCtx.font = "600 24px system-ui, -apple-system, sans-serif";
      const destinoLines = wrapLines(mCtx, `Destino: ${postal.ciudad} · ${fechaFormateada}`, contentWidth);
      const bodyStart = 390 + nombreLines.length * 58 + destinoLines.length * 34;
      const dynamicHeight =
        bodyStart +
        saludoLines.length * 44 +
        cuerpoLines.length * 40 +
        despedidaLines.length * 40 +
        posdataLines.length * 34 +
        350;
      const height = Math.max(920, dynamicHeight);

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas no disponible");

      // Pergamino y doble marco de correspondencia de lujo.
      const paper = ctx.createLinearGradient(0, 0, width, height);
      paper.addColorStop(0, "#fff7e7");
      paper.addColorStop(0.5, "#f5e8d0");
      paper.addColorStop(1, "#e8d5b1");
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = "#123d32";
      ctx.lineWidth = 12;
      ctx.strokeRect(25, 25, width - 50, height - 50);
      ctx.strokeStyle = "#a47d3e";
      ctx.lineWidth = 3;
      ctx.strokeRect(45, 45, width - 90, height - 90);
      ctx.strokeRect(57, 57, width - 114, height - 114);
      // Motivos ornamentales simétricos en las esquinas.
      for (const [x, y, sx, sy] of [[72,72,1,1],[width-72,72,-1,1],[72,height-72,1,-1],[width-72,height-72,-1,-1]]) {
        ctx.save(); ctx.translate(x,y); ctx.scale(sx,sy);
        ctx.strokeStyle = "#a47d3e"; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(0,100); ctx.bezierCurveTo(0,35,35,0,100,0); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0,60); ctx.bezierCurveTo(25,20,20,25,60,0); ctx.stroke();
        ctx.fillStyle = "#a47d3e"; ctx.font = "30px Georgia, serif"; ctx.fillText("✦", 12, 34); ctx.restore();
      }
      // Cabecera verde, sello de lacre y firma editorial.
      const band = ctx.createLinearGradient(paddingX, 0, width-paddingX, 0);
      band.addColorStop(0,"#0b302a"); band.addColorStop(0.5,"#205447"); band.addColorStop(1,"#0b302a");
      ctx.fillStyle = band; ctx.fillRect(paddingX, 95, contentWidth, 160);
      ctx.strokeStyle = "#e8c785"; ctx.lineWidth = 2; ctx.strokeRect(paddingX+9,104,contentWidth-18,142);
      ctx.textAlign = "center";
      ctx.fillStyle = "#e8c785"; ctx.font = "600 22px ui-monospace, monospace";
      ctx.fillText("NORTH POLE EXPRESS · CORRESPONDENCIA OFICIAL", width/2, 142);
      ctx.fillStyle = "#fff7e7"; ctx.font = "700 53px Georgia, serif";
      ctx.fillText("Desde el escritorio de Santa", width/2, 211);
      ctx.textAlign = "left";
      let headerY = 325;
      ctx.fillStyle = "#70202b"; ctx.font = "700 48px Georgia, serif";
      for (const line of nombreLines) { ctx.fillText(line,paddingX,headerY); headerY += 58; }
      ctx.fillStyle = "#123d32"; ctx.font = "600 24px system-ui, -apple-system, sans-serif";
      for (const line of destinoLines) { ctx.fillText(line,paddingX,headerY); headerY += 34; }
      ctx.strokeStyle = "#a47d3e"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(paddingX,headerY+12); ctx.lineTo(width-paddingX,headerY+12); ctx.stroke();
      let y = bodyStart;

      // Saludo
      ctx.fillStyle = "#A51D30";
      ctx.font = "600 34px Georgia, serif";
      for (const line of saludoLines) {
        ctx.fillText(line, paddingX, y);
        y += 44;
      }

      y += 16;

      // Cuerpo
      ctx.fillStyle = "#081827";
      ctx.font = "400 28px system-ui, -apple-system, sans-serif";
      for (const line of cuerpoLines) {
        ctx.fillText(line, paddingX, y);
        y += 40;
      }

      y += 16;

      // Despedida
      ctx.fillStyle = "#123D32";
      ctx.font = "500 28px system-ui, -apple-system, sans-serif";
      for (const line of despedidaLines) {
        ctx.fillText(line, paddingX, y);
        y += 40;
      }

      y += 20;

      // Posdata
      ctx.fillStyle = "#081827";
      ctx.font = "italic 24px Georgia, serif";
      for (const line of posdataLines) {
        ctx.fillText(line, paddingX, y);
        y += 34;
      }

      // Firma de Santa
      y = Math.max(y + 110, height - 180);
      ctx.strokeStyle = "rgba(212, 175, 55, 0.7)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(paddingX, y - 75);
      ctx.lineTo(width - paddingX, y - 75);
      ctx.stroke();

      ctx.fillStyle = "#A51D30";
      ctx.font = "700 34px Georgia, serif";
      ctx.font = "italic 700 42px Georgia, serif";
      ctx.fillText("Santa Claus", paddingX, y + 10);
      ctx.font = "600 18px ui-monospace, monospace";
      ctx.fillStyle = "#123d32";
      ctx.fillText("TALLER DEL POLO NORTE", paddingX, y + 42);
      const sealX = width - paddingX - 68;
      const sealY = y - 5;
      const wax = ctx.createRadialGradient(sealX-15,sealY-20,5,sealX,sealY,62);
      wax.addColorStop(0,"#bb4050"); wax.addColorStop(1,"#651321");
      ctx.fillStyle = wax; ctx.beginPath(); ctx.arc(sealX,sealY,59,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle = "#e8c785"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(sealX,sealY,46,0,Math.PI*2); ctx.stroke();
      ctx.textAlign = "center"; ctx.fillStyle = "#f5d89b"; ctx.font = "38px Georgia, serif";
      ctx.fillText("✦",sealX,sealY+12);

      ctx.fillStyle = "#123D32";
      ctx.font = "600 18px ui-monospace, monospace";
      ctx.textAlign = "right";
      ctx.fillText(`ID: ${postal.id.slice(0, 8).toUpperCase()}`, width - paddingX, y + 82);

      const url = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      const safeName = postal.nombre
        .toLowerCase()
        .replace(/[^a-z0-9]+/gi, "-")
        .replace(/^-|-$/g, "");
      link.download = `postal-santa-${safeName || "navidad"}.png`;
      link.href = url;
      link.click();
    } catch {
      setErrorDescarga(true);
    } finally {
      setDescargando(false);
    }
  }

  return (
    <article
      key={postal.id}
      aria-label="Postal de respuesta de Santa Claus"
      className="print-only-postcard cinematic-reveal relative isolate overflow-hidden rounded-[24px] border-[3px] border-[#a47d3e] bg-gradient-to-br from-[#fff7e7] via-[#f5e8d0] to-[#e8d5b1] px-5 py-6 text-[#172735] shadow-[0_24px_60px_#0005,inset_0_0_0_5px_#fff5db] sm:px-8 sm:py-8"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-[9px] -z-10 rounded-[15px] border border-[#a47d3e]/65" />
      <div className="relative overflow-hidden rounded-xl border border-[#a47d3e] bg-gradient-to-r from-[#0b302a] via-[#205447] to-[#0b302a] px-4 py-6 text-center text-[#fff7e7] shadow-md print:bg-none print:bg-[#f5e8d0] print:text-[#172735] print:shadow-none">
        <div aria-hidden="true" className="pointer-events-none absolute inset-1.5 rounded-lg border border-[#e8c785]/60" />
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#f8d99a] print:text-[#70202b]">North Pole Express · Postal oficial</p>
        <p className="mt-2 font-display text-2xl font-semibold sm:text-3xl">Desde el escritorio de Santa</p>
        <div aria-hidden="true" className="mt-3 flex items-center justify-center gap-3 text-[#e8c785]"><span className="h-px w-10 bg-[#e8c785]/70" />✧<span className="h-px w-10 bg-[#e8c785]/70" /></div>
      </div>
      <div className="mt-6 flex flex-wrap items-start justify-between gap-3 border-b border-[#a47d3e]/50 pb-5">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#70202b]">Entregado especialmente a</p>
          <h3 className="mt-1 break-words font-display text-3xl font-bold text-[#70202b] sm:text-4xl">Para: {postal.nombre}</h3>
          <p className="mt-2 break-words text-sm font-medium text-[#123d32]">{postal.ciudad} · {fechaFormateada}</p>
        </div>
        <PostalStampSvg className="h-16 w-16 shrink-0" />
      </div>
      <div className="mt-6 space-y-5 break-words text-base leading-[1.8] text-[#172735]">
        <p className="font-display text-xl font-semibold text-[#70202b]">{postal.respuesta.saludo}</p>
        <p className="whitespace-pre-line">{postal.respuesta.cuerpo}</p>
        <p className="whitespace-pre-line font-medium text-[#123d32]">{postal.respuesta.despedida}</p>
        <p className="border-l-2 border-[#a47d3e] bg-[#fff7e7]/55 px-4 py-3 font-display italic text-[#172735]">{postal.respuesta.posdata}</p>
      </div>
      <div className="mt-7 flex items-center justify-center gap-3 text-[#a47d3e]" aria-hidden="true"><span className="h-px flex-1 bg-[#a47d3e]/50" />✦<span className="h-px flex-1 bg-[#a47d3e]/50" /></div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-display text-3xl font-bold italic text-[#70202b]">Santa Claus</p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-[#123d32]">Taller del Polo Norte</p>
        </div>
        <div aria-label="Sello de Santa" className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-full border-2 border-[#8c202d] bg-[radial-gradient(circle_at_35%_25%,#bd4855,#651321_75%)] shadow-[0_4px_10px_#70202b55,inset_0_0_0_4px_#9e293b]">
          <span aria-hidden="true" className="flex h-12 w-12 items-center justify-center rounded-full border border-[#e8c785] text-2xl text-[#f8d99a]">✦</span>
        </div>
      </div>
      <p className="mt-4 break-all font-mono text-[10px] tracking-wider text-[#123d32]">REFERENCIA · {postal.id.slice(0, 8).toUpperCase()}</p>
      <div className="no-print mt-6 flex flex-wrap gap-2 border-t border-[#a47d3e]/40 pt-5">
        <button type="button" onClick={manejarImpresion} className="flex-1 rounded-xl border border-[#a47d3e] bg-[#fff7e7] px-4 py-3 text-xs font-semibold text-[#172735] transition hover:bg-white">Imprimir postal</button>
        <button type="button" onClick={manejarDescargaPng} disabled={descargando} className="flex-1 rounded-xl border border-[#a47d3e] bg-[#123d32] px-4 py-3 text-xs font-semibold text-[#fff7e7] transition hover:bg-[#205447] disabled:opacity-60">{descargando ? "Generando PNG..." : "Descargar PNG"}</button>
        {errorDescarga && <p role="alert" className="w-full text-sm text-[#70202b]">No se pudo generar el PNG. Puedes intentarlo nuevamente o imprimir la postal.</p>}
      </div>
    </article>
  );
}
