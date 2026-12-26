import Link from "next/link";
import { Barras } from "@/components/barras";
import { EnVivo } from "@/components/en-vivo";
import { AvisoConectarSupabase, AvisoCrearTabla } from "@/components/pasos";
import { Qr } from "@/components/qr";
import { Reloj } from "@/components/reloj";
import { EVENTO, supabaseConectado } from "@/lib/config";
import { encuestaActual } from "@/lib/encuestas";
import { enlacePublico } from "@/lib/enlace";
import { faltaLaTabla } from "@/lib/errores";
import type { Pregunta } from "@/lib/preguntas";
import { crearCliente } from "@/lib/supabase/server";

// La pantalla del salón. Tapa el menú y se lee desde lejos. No muestra nada que el público no pueda ver.
export default async function Pantalla() {
  if (!supabaseConectado()) return <AvisoConectarSupabase />;
  const supabase = await crearCliente();
  const [{ encuesta, error }, { data: preguntas, error: fallaPreguntas }, enlace] = await Promise.all([
    encuestaActual(supabase),
    supabase.rpc("ver_preguntas", { p_aparato: null }),
    enlacePublico(),
  ]);
  if (faltaLaTabla(error)) return <AvisoCrearTabla tabla="encuestas" archivo="01_base.sql" />;
  if (faltaLaTabla(fallaPreguntas)) return <AvisoCrearTabla tabla="preguntas" archivo="03_preguntas.sql" />;
  // Si el dueño mira la pantalla, la función le devuelve todas: aquí solo salen las publicadas.
  const visibles = ((preguntas ?? []) as Pregunta[]).filter((p) => p.estado === "visible").slice(0, 3);

  return (
    <div className="fixed inset-0 z-10 overflow-auto bg-stone-950 text-white">
      <div className="mx-auto grid min-h-full max-w-[1700px] gap-10 p-6 lg:grid-cols-[1fr_19rem] lg:p-8 tall:lg:p-12">
        <div className="flex min-w-0 flex-col">
          <Link href="/" className="text-2xl text-white/70">{EVENTO.nombre}</Link>
          {error && <p className="error mt-6">{error.message}</p>}
          {encuesta ? (
            <>
              <div className="mt-4 flex items-start justify-between gap-8">
                <h1 className="min-w-0 break-words text-4xl font-bold leading-tight tall:lg:text-6xl">{encuesta.pregunta}</h1>
                {encuesta.reloj && <Reloj quedan={(Date.parse(encuesta.reloj) - Date.now()) / 1000} className="text-5xl text-acento tall:lg:text-7xl" />}
              </div>
              <div className="mt-6 tall:mt-10"><Barras opciones={encuesta.opciones} total={encuesta.total} grande /></div>
              <p className="mt-5 text-2xl text-white/80 tall:lg:text-3xl">{encuesta.total} {encuesta.total === 1 ? "voto" : "votos"} · {encuesta.abierta ? "Votación abierta" : "Votación cerrada"}</p>
            </>
          ) : (
            <h1 className="mt-6 text-4xl font-bold leading-tight lg:text-5xl">Abre la página en tu celular. Ya vamos a empezar.</h1>
          )}
          {visibles.length > 0 && (
            <section className="mt-auto pt-5 tall:pt-10">
              <h2 className="text-2xl text-white/70">Preguntas del público</h2>
              <ul className="mt-3 space-y-2 text-2xl tall:space-y-3 tall:lg:text-3xl">
                {visibles.map((p) => (
                  <li key={p.id} className="flex items-baseline gap-5">
                    <span className="shrink-0 font-semibold tabular-nums text-acento">▲ {p.apoyos}</span>
                    <span className="min-w-0 break-words">{p.texto}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <aside className="self-start">
          <Qr enlace={enlace} className="w-full rounded-2xl" />
          <p className="mt-4 text-center text-xl font-semibold">Participa desde tu celular</p>
          <p className="mt-1 break-all text-center text-lg text-white/70">{enlace.replace(/^https?:\/\//, "")}</p>
          <EnVivo canal="pantalla" className="mt-4 justify-center text-white/70" />
        </aside>
      </div>
    </div>
  );
}
