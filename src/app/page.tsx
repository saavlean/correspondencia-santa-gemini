"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { LetterJourney } from "@/components/LetterJourney";
import { NorthPoleHero } from "@/components/NorthPoleHero";
import { RecentLetters, type CartaGuardada } from "@/components/RecentLetters";
import { SantaPostcard, type PostalRespuesta } from "@/components/SantaPostcard";
import { SnowfallBackdrop } from "@/components/SnowfallBackdrop";

const MAX_NOMBRE = 60;
const MAX_CIUDAD = 80;
const MAX_CARTA = 500;
const HISTORIAL_KEY = "santa-v31-historial";
const REQUEST_TIMEOUT_MS = 45000;

type EstadoEnvio =
  | "escribiendo"
  | "enviando"
  | "recibida"
  | "respuesta_disponible";

const SUGERENCIAS_RAPIDAS = [
  "Este año me esforcé mucho y deseo paz y alegría para mi familia.",        
  "Me gustaría recibir un libro de aventuras y compartir tiempo con mis seres queridos.",
  "Gracias por la magia de cada Navidad. ¡Saluda a Rodolfo y a los elfos!",  
  "Deseo salud, abrazos cálidos y mucha nieve en Nochebuena.",
];

export default function Home() {
  const [nombre, setNombre] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [carta, setCarta] = useState("");
  const [edad, setEdad] = useState("");
  const [guardarCarta, setGuardarCarta] = useState(false);
  const [avisoHistorial, setAvisoHistorial] = useState<string | null>(null); 

  const [estadoEnvio, setEstadoEnvio] = useState<EstadoEnvio>("escribiendo");
  const [error, setError] = useState<string | null>(null);
  const [pestanaActiva, setPestanaActiva] = useState<"postal" | "recientes">(
    "postal"
  );

  const [postalActual, setPostalActual] = useState<PostalRespuesta | null>(  
    null
  );
  const [cartasRecientes, setCartasRecientes] = useState<CartaGuardada[]>([]);
  const [cargandoRecientes, setCargandoRecientes] = useState(true);
  const [errorHistorial, setErrorHistorial] = useState<string | null>(null);
  const [mensajeHistorial, setMensajeHistorial] = useState<string | null>(null);
  const [borrando, setBorrando] = useState(false);
  const operacion = useRef(false);
  const [animationsEnabled, setAnimationsEnabled] = useState(false);

  const cargarHistorial = useCallback(async (signal?: AbortSignal): Promise<boolean> => {
    try {
      const res = await fetch("/api/cartas", {
        cache: "no-store", credentials: "same-origin",
        signal: signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.cartas)) throw new Error("history_read_failed");
      const cartas: CartaGuardada[] = data.cartas.map((item: unknown) => {
        if (!item || typeof item !== "object") throw new Error("invalid_history");
        const c = item as CartaGuardada;
        if (![c.id, c.nombre, c.ciudad, c.createdAt, c.respuesta?.saludo,
          c.respuesta?.cuerpo, c.respuesta?.despedida, c.respuesta?.posdata]
          .every((value) => typeof value === "string")) throw new Error("invalid_history");
        return c;
      }).slice(0, 20);
      if (signal?.aborted) return false;
      setCartasRecientes(cartas);
      setErrorHistorial(null);
      return true;
    } catch {
      if (!signal?.aborted) setErrorHistorial("No se pudo recuperar el historial. Recarga la página para reintentar.");
      return false;
    } finally {
      if (!signal?.aborted) setCargandoRecientes(false);
    }
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => setAnimationsEnabled(!e.matches);
    const animationFrame = window.requestAnimationFrame(() => {
      setAnimationsEnabled(!mediaQuery.matches);
    });
    mediaQuery.addEventListener("change", onChange);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const historialFrame = window.requestAnimationFrame(() => {
      // Do not migrate old letters to the cloud without fresh consent.
      try { window.sessionStorage.removeItem(HISTORIAL_KEY); } catch { /* unavailable storage */ }
      void cargarHistorial(controller.signal).then(() => {
        window.clearTimeout(timeout);
      });
    });
    const onTimeout = () => {
      setErrorHistorial("La consulta del historial fue interrumpida. Recarga la página para reintentar.");
      setCargandoRecientes(false);
    };
    controller.signal.addEventListener("abort", onTimeout);
    return () => {
      controller.signal.removeEventListener("abort", onTimeout);
      controller.abort();
      window.clearTimeout(timeout);
      window.cancelAnimationFrame(historialFrame);
      window.cancelAnimationFrame(animationFrame);
      mediaQuery.removeEventListener("change", onChange);
    };
  }, [cargarHistorial]);

  async function borrarHistorial() {
    if (operacion.current || cargandoRecientes) return;
    operacion.current = true;
    setBorrando(true);
    setMensajeHistorial(null);
    setErrorHistorial(null);
    try {
      const res = await fetch("/api/cartas/borrar", {
        method: "DELETE", credentials: "same-origin", cache: "no-store",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      const data = await res.json();
      if (res.ok && data.ok === true && data.parcial === false) {
        setCartasRecientes([]);
        setPostalActual(null);
        setAvisoHistorial(null);
        setMensajeHistorial("Tus cartas guardadas fueron borradas.");
      } else {
        const actualizado = await cargarHistorial();
        setErrorHistorial((data.parcial === true
          ? "No se confirmó el borrado completo. Puedes reintentar."
          : "No se pudo borrar el historial. Inténtalo nuevamente.") +
          (actualizado ? "" : " Tampoco se pudo actualizar la lista."));
      }
    } catch {
      const actualizado = await cargarHistorial();
      setErrorHistorial("No se pudo confirmar el borrado. Puedes reintentar." +
        (actualizado ? "" : " Tampoco se pudo actualizar la lista."));
    } finally {
      setBorrando(false);
      operacion.current = false;
    }
  }

  function aplicarSugerencia(texto: string) {
    setCarta((prev) => {
      const combinado = prev.trim() ? `${prev.trim()} ${texto}` : texto;     
      return combinado.slice(0, MAX_CARTA);
    });
    setError(null);
    if (estadoEnvio !== "enviando") {
      setEstadoEnvio("escribiendo");
    }
  }

  async function manejarEnvio(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (operacion.current || estadoEnvio === "enviando" || cargandoRecientes) return;

    setError(null);

    const nombreLimpio = nombre.trim();
    const ciudadLimpia = ciudad.trim();
    const cartaLimpia = carta.trim();

    if (!nombreLimpio || !ciudadLimpia || !cartaLimpia) {
      setError("Por favor completa tu nombre, ciudad y tu carta para Santa.");
      return;
    }

    if (nombreLimpio.length > MAX_NOMBRE) {
      setError(`El nombre no puede superar los ${MAX_NOMBRE} caracteres.`);  
      return;
    }

    if (ciudadLimpia.length > MAX_CIUDAD) {
      setError(`La ciudad no puede superar los ${MAX_CIUDAD} caracteres.`);  
      return;
    }

    if (cartaLimpia.length > MAX_CARTA) {
      setError(`La carta no puede superar los ${MAX_CARTA} caracteres.`);    
      return;
    }

    const edadNumero = edad.trim() === "" ? undefined : Number(edad);        
    if (edadNumero !== undefined && (!Number.isInteger(edadNumero) || edadNumero < 1 || edadNumero > 120)) {
      setError("La edad debe ser un número entero entre 1 y 120.");
      return;
    }

    operacion.current = true;
    setAvisoHistorial(null);
    setMensajeHistorial(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(
      () => controller.abort(),
      REQUEST_TIMEOUT_MS
    );

    try {
      setEstadoEnvio("enviando");

      const res = await fetch("/api/carta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          nombre: nombreLimpio,
          ciudad: ciudadLimpia,
          carta: cartaLimpia,
          edad: edadNumero,
          guardarCarta,
        }),
      });

      let data: {
        error?: string;
        postal?: PostalRespuesta;
        guardada?: boolean;
        firestoreError?: boolean;
      } = {};

      try {
        data = (await res.json()) as typeof data;
      } catch {
        setEstadoEnvio("escribiendo");
        setError(
          "La oficina postal devolvió una respuesta inesperada. Inténtalo de nuevo."
        );
        return;
      }

      if (!res.ok || !data.postal) {
        setEstadoEnvio("escribiendo");
        setError(
          data.error ?? "No se pudo enviar tu carta. Inténtalo de nuevo."    
        );
        return;
      }

      setPostalActual(data.postal);
      setPestanaActiva("postal");

      if (guardarCarta) {
        if (data.guardada === true && data.firestoreError !== true) {
          if (!(await cargarHistorial())) {
            setAvisoHistorial("Tu postal está lista y el guardado fue confirmado, pero no se pudo actualizar el historial.");
          }
        } else {
          setAvisoHistorial("Tu postal está lista, pero no se pudo confirmar el guardado de la carta.");
        }
      }

      setEstadoEnvio("recibida");
      setCarta("");
      setEdad("");
      setGuardarCarta(false);
      setEstadoEnvio("respuesta_disponible");
    } catch (err) {
      setEstadoEnvio("escribiendo");
      if (err instanceof DOMException && err.name === "AbortError") {        
        setError(
          "El envío tardó demasiado. Tu texto se conservó; si autorizaste guardarlo, verifica Mis cartas antes de reintentar."
        );
      } else {
        setError(
          "Error de conexión al enviar tu carta al Polo Norte. Tu texto se conservó. Si autorizaste guardarlo, verifica Mis cartas antes de reintentar."
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      operacion.current = false;
    }
  }

  const enviando = estadoEnvio === "enviando";

  return (
    <div className={animationsEnabled ? "" : "reduce-motion"}>
      <SnowfallBackdrop enabled={animationsEnabled} />

      <NorthPoleHero
        animationsEnabled={animationsEnabled}
        onToggleAnimations={() => setAnimationsEnabled((prev) => !prev)}     
      />

      <main
        id="escritorio-postal"
        className="relative z-20 mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
      >
        <div className="no-print mb-10 text-center">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.3em] text-[#E8C785]">✦ &nbsp; Estación postal 01 &nbsp; ✦</p>
          <h2 className="mt-3 font-display text-4xl font-bold text-[#F5E8D0] sm:text-5xl">El escritorio de los deseos</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#F5E8D0]/85 sm:text-base">Cada carta empieza una pequeña aventura. Escribe la tuya y deja que la magia viaje hasta el Polo Norte.</p>
          <div aria-hidden="true" className="mx-auto mt-6 h-px w-48 bg-gradient-to-r from-transparent via-[#E8C785] to-transparent" />
        </div>
        {/* Indicador de estado del flujo postal */}
        <div
          aria-live="polite"
          className="no-print mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D4AF37]/25 bg-[#123D32]/35 px-5 py-3 text-xs text-[#F5E8D0]"
        >
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className={`h-2.5 w-2.5 rounded-full ${estadoEnvio === "enviando"
                ? "animate-pulse bg-[#D4AF37]"
                : estadoEnvio === "respuesta_disponible"
                  ? "bg-emerald-400"
                  : "bg-[#F5E8D0]/60"
                }`}
            />
            <span className="font-semibold uppercase tracking-[0.15em] text-[#D4AF37]">
              Estado del despacho:
            </span>
            <span>
              {estadoEnvio === "escribiendo" && "Redactando carta en escritorio"}
              {estadoEnvio === "enviando" &&
                "Los elfos están entregando tu carta al Polo Norte..."}      
              {estadoEnvio === "recibida" && "Carta recibida y sellada"}     
              {estadoEnvio === "respuesta_disponible" &&
                "Postal de Santa disponible"}
            </span>
          </div>
          <span className="font-mono text-[11px] text-[#F5E8D0]/70">
            RUTA: EXPRESS-ÁRTICO
          </span>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-12 xl:gap-10">   
          {/* Panel izquierdo: Formulario postal en pergamino */}
          <section
            aria-labelledby="titulo-formulario"
            className="no-print lg:col-span-5"
          >
            <div className="relative overflow-hidden rounded-[26px] border-2 border-[#D4AF37]/50 bg-[#F5E8D0] p-5 text-[#081827] shadow-[0_20px_50px_rgba(0,0,0,0.45)] sm:p-8">
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-3 top-3 h-1 rounded-full bg-gradient-to-r from-[#8C202D] via-[#D4AF67] to-[#123D32]" />
              <div className="relative mb-6 min-h-32 overflow-hidden rounded-xl border border-[#B89459] bg-[#10283B] px-5 py-5 text-[#FFF1D6]">
                <div aria-hidden="true" className="absolute inset-0 bg-[url('/cinematic/north-pole-hero.webp')] bg-cover bg-left" />
                <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#071321]/95 via-[#071321]/80 to-[#071321]/30" />
                <div className="relative">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-[#E8C785]">North Pole Express</p>
                  <p className="mt-2 font-display text-2xl font-bold">Correspondencia especial</p>
                  <p className="mt-1 text-xs text-[#FFF1D6]">Destino: taller de Santa Claus</p>
                </div>
              </div>
              <div className="border-b border-[#081827]/15 pb-5">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A51D30]">
                  Papel de carta · Edición de Navidad
                </p>
                <h2
                  id="titulo-formulario"
                  className="mt-1 font-display text-3xl font-bold text-[#081827]"
                >
                  Escribe tu carta
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#354C44]">Un deseo, un agradecimiento o una historia que quieras compartir con Santa.</p>

              </div>

              <form onSubmit={manejarEnvio} className="mt-6 space-y-6" noValidate>
                <div>
                  <label
                    htmlFor="nombre"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#123D32]"
                  >
                    Tu nombre o apodo
                  </label>
                  <input
                    id="nombre"
                    name="nombre"
                    disabled={enviando || borrando}
                    type="text"
                    required
                    maxLength={MAX_NOMBRE}
                    value={nombre}
                    onChange={(e) => {
                      setNombre(e.target.value);
                      if (estadoEnvio !== "enviando") setEstadoEnvio("escribiendo");
                    }}
                    placeholder="Ej. Sofía"
                    className="mt-1.5 w-full rounded-xl border border-[#081827]/25 bg-white/85 px-4 py-3 text-base text-[#081827] placeholder:text-[#081827]/45 focus:border-[#A51D30] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ciudad"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#123D32]"
                  >
                    Ciudad
                  </label>
                  <input
                    id="ciudad"
                    name="ciudad"
                    disabled={enviando || borrando}
                    type="text"
                    required
                    maxLength={MAX_CIUDAD}
                    value={ciudad}
                    onChange={(e) => {
                      setCiudad(e.target.value);
                      if (estadoEnvio !== "enviando") setEstadoEnvio("escribiendo");
                    }}
                    placeholder="Ej. Ciudad de México"
                    className="mt-1.5 w-full rounded-xl border border-[#081827]/25 bg-white/85 px-4 py-3 text-base text-[#081827] placeholder:text-[#081827]/45 focus:border-[#A51D30] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="edad" className="block text-xs font-semibold uppercase tracking-wider text-[#123D32]">
                    Edad (opcional)
                  </label>
                  <input id="edad" name="edad" type="number" min={1} max={120} step={1}
                    disabled={enviando || borrando} value={edad} onChange={(e) => setEdad(e.target.value)}
                    placeholder="Ej. 9" aria-describedby="edad-ayuda"        
                    className="mt-1.5 w-full rounded-xl border border-[#081827]/25 bg-white/85 px-4 py-3 text-base text-[#081827] placeholder:text-[#081827]/45 focus:border-[#A51D30] focus:outline-none" />
                  <p id="edad-ayuda" className="mt-1 text-xs text-[#081827]/70">Ayuda a adaptar el lenguaje de Santa. No se guarda como campo del historial.</p>
                </div>

                <div>
                  <div className="flex items-center justify-between">        
                    <label
                      htmlFor="carta"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#123D32]"
                    >
                      Tu carta para Santa
                    </label>
                    <span className="font-mono text-[11px] text-[#081827]/70">
                      {carta.length}/{MAX_CARTA}
                    </span>
                  </div>
                  <textarea
                    id="carta"
                    name="carta"
                    disabled={enviando || borrando}
                    required
                    rows={6}
                    maxLength={MAX_CARTA}
                    value={carta}
                    onChange={(e) => {
                      setCarta(e.target.value);
                      if (estadoEnvio !== "enviando") setEstadoEnvio("escribiendo");
                    }}
                    placeholder="Cuéntale a Santa tus deseos, agradecimientos o buenos propósitos..."
                    className="mt-1.5 w-full rounded-xl border border-[#081827]/25 bg-white/85 px-4 py-3 text-base leading-relaxed text-[#081827] placeholder:text-[#081827]/45 focus:border-[#A51D30] focus:outline-none"
                  />
                </div>

                {/* Chips de sugerencias rápidas */}
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#123D32]">
                    Inspiración rápida
                  </p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                    {SUGERENCIAS_RAPIDAS.map((sug, idx) => (
                      <button
                        key={idx}
                        type="button"
                        disabled={enviando || borrando}
                        onClick={() => aplicarSugerencia(sug)}
                        className="rounded-xl border border-[#9D8255]/40 bg-[#FFF8E8]/75 px-4 py-3 text-left text-xs leading-relaxed font-medium text-[#18392F] shadow-sm transition hover:border-[#9D8255] hover:bg-[#FFF8E8] disabled:opacity-60"
                      >
                        <span aria-hidden="true" className="mr-1 text-[#A51D30]">✦</span> {sug}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Aviso de privacidad */}
                <div className="rounded-xl border border-[#081827]/15 bg-white/60 p-3.5 text-xs leading-relaxed text-[#081827]">
                  <p className="font-semibold">Privacidad y uso de inteligencia artificial</p>
                  <p className="mt-1.5">
                    Cuando la inteligencia artificial está habilitada, tu nombre o apodo,
                    ciudad, carta y, si la indicas, una franja de edad se procesan mediante Google Gemini para generar una
                    respuesta personalizada. No hay un muro público de cartas.
                  </p>
                  <p className="mt-1.5">
                    Utiliza datos ficticios y evita compartir información personal sensible.
                    Si eres menor de edad, utiliza esta experiencia con la supervisión de un adulto.
                  </p>
                </div>

                {/* Opción de historial por sesión */}
                <div className="rounded-xl border border-[#081827]/15 bg-white/60 p-3.5">
                  <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[#081827]">
                    <input
                      type="checkbox"
                      checked={guardarCarta}
                      disabled={enviando || borrando}
                      onChange={(e) => setGuardarCarta(e.target.checked)}    
                      className="mt-0.5 h-4 w-4 rounded border-[#081827]/40 accent-[#A51D30]"
                    />
                    <span>
                      Guardar mi carta y la respuesta de Santa en <strong>Mis cartas</strong> (opcional).
                    </span>
                  </label>
                  <p className="mt-1.5 pl-6 text-[11px] text-[#081827]/70">  
                    Se guardan en Google Cloud Firestore con tu sesión privada, no se publican. Si compartes el navegador, otras personas podrían verlas. Bórralas antes de perder la cookie: cerrar el navegador no garantiza el borrado de los datos.
                  </p>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#A51D30]/40 bg-[#A51D30]/10 px-4 py-3 text-xs font-medium text-[#A51D30]"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={enviando || borrando || cargandoRecientes}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#A51D30] px-5 py-3.5 text-sm font-semibold text-[#F5E8D0] shadow-md transition hover:bg-[#8c1728] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {enviando ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="animate-envelope inline-block"
                      >
                        ✉️
                      </span>
                      Los elfos están entregando tu carta...
                    </>
                  ) : (
                    "Enviar carta al Polo Norte"
                  )}
                </button>
              </form>
            </div>
          </section>

          {/* Panel derecho: Postal de Santa y Mis cartas */}
          <section aria-label="Buzón navideño" className="lg:col-span-7">    
            <div className="no-print mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-[#D4AF37]/30 bg-[#0C2233]/90 p-2 shadow-lg">        
              <button
                type="button"
                onClick={() => setPestanaActiva("postal")}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${pestanaActiva === "postal"
                  ? "bg-[#D4AF37] text-[#081827]"
                  : "bg-[#123D32]/40 text-[#F5E8D0] hover:bg-[#123D32]/70"   
                  }`}
              >
                Postal de Santa
              </button>
              <button
                type="button"
                onClick={() => setPestanaActiva("recientes")}
                disabled={enviando || borrando}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${pestanaActiva === "recientes"
                  ? "bg-[#D4AF37] text-[#081827]"
                  : "bg-[#123D32]/40 text-[#F5E8D0] hover:bg-[#123D32]/70"   
                  }`}
              >
                Mis cartas ({cartasRecientes.length})
              </button>
            </div>

            <div className="no-print mb-5 overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-[#0D2536] p-5 shadow-lg sm:p-6">
              <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-[#E8C785]">Buzón reservado · Polo Norte</p>
              <h2 className="mt-2 font-display text-3xl text-[#F5E8D0]">Tu correspondencia</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#F5E8D0]/85">Aquí recibirás un recuerdo de Navidad escrito especialmente para ti.</p>      
            </div>
            {avisoHistorial && <p role="status" className="no-print mb-3 text-sm text-[#F5E8D0]">{avisoHistorial}</p>}
            {pestanaActiva === "postal" ? (
              <SantaPostcard postal={postalActual} />
            ) : (
              <RecentLetters
                cartas={cartasRecientes}
                cargando={cargandoRecientes}
                onBorrarHistorial={enviando || cargandoRecientes ? undefined : borrarHistorial}
                borrando={borrando}
                error={errorHistorial}
                mensaje={mensajeHistorial}   
              />
            )}

            <LetterJourney ciudad={ciudad} estadoEnvio={estadoEnvio} />      
          </section>
        </div>
      </main>

      <footer className="no-print relative z-20 mt-12 overflow-hidden border-t border-[#D4AF37]/40 bg-[#06121e] py-16 text-center text-xs text-[#F5E8D0]/85">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[url('/cinematic/north-pole-hero.webp')] bg-cover bg-bottom opacity-25" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#071321] via-[#071321]/80 to-[#071321]/95" />      
        <div className="relative mx-auto max-w-6xl space-y-3 px-4 sm:px-6 lg:px-8">
          <div aria-hidden="true" className="mx-auto mb-5 flex w-48 items-center gap-3 text-[#E8C785]"><span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#E8C785]" />✦<span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#E8C785]" /></div>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#D4AF37]">
            North Pole Express
          </p>
          <p className="font-display text-3xl font-semibold text-[#F5E8D0]"> 
            La Correspondencia de Santa
          </p>
          <p className="text-sm text-[#F5E8D0]/90">
            Diseñado y desarrollado por <strong>Leandro Saavedra</strong>    
          </p>
          <p className="font-mono text-[11px] text-[#D4AF37]/90">
            Next.js · TypeScript · Docker · Google Cloud Run · Firestore
          </p>
          <p className="text-xs text-[#F5E8D0]/75">
            Proyecto educativo: 12 Días con Gemini — Código Facilito powered by
            Google
          </p>
          <p className="pt-1 font-mono text-[11px] uppercase tracking-widest text-[#F5E8D0]/60">
            Navidad 2026
          </p>
        </div>
      </footer>
    </div>
  );
}
