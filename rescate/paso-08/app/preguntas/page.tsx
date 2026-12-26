import { BotonEnviar } from "@/components/boton-enviar";
import { EnVivo } from "@/components/en-vivo";
import { AvisoConectarSupabase, AvisoCrearTabla } from "@/components/pasos";
import { leerAparato } from "@/lib/aparato";
import { supabaseConectado } from "@/lib/config";
import { faltaLaTabla } from "@/lib/errores";
import type { Pregunta } from "@/lib/preguntas";
import { crearCliente } from "@/lib/supabase/server";
import { apoyar, enviarPregunta } from "./acciones";

// El público pregunta sin cuenta. Nada se publica hasta que el dueño lo revisa.
export default async function Preguntas({ searchParams }: { searchParams: Promise<{ error?: string; enviada?: string }> }) {
  if (!supabaseConectado()) return <AvisoConectarSupabase />;
  const { error, enviada } = await searchParams;
  const [supabase, aparato] = await Promise.all([crearCliente(), leerAparato()]);
  const { data, error: falla } = await supabase.rpc("ver_preguntas", { p_aparato: aparato });
  if (faltaLaTabla(falla)) return <AvisoCrearTabla tabla="preguntas" archivo="03_preguntas.sql" />;
  const lista = (data ?? []) as Pregunta[];
  const abiertas = lista.filter((p) => p.estado === "visible");
  const respondidas = lista.filter((p) => p.estado === "respondida");
  const enEspera = lista.filter((p) => p.estado === "por_revisar" && p.mia);

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Preguntas</h1>
        <EnVivo canal="sala" />
      </div>
      {(error || falla) && <p className="error">{error ?? falla?.message}</p>}
      {enviada && <p className="rounded-lg bg-green-50 p-3 text-green-800">Enviada. Sale en la lista cuando la revisen.</p>}
      <form action={enviarPregunta} className="tarjeta space-y-4">
        <div>
          <label className="etiqueta" htmlFor="texto">Tu pregunta</label>
          <textarea className="campo" id="texto" name="texto" required minLength={3} maxLength={200} rows={3} />
          <p className="mt-1 text-sm text-stone-600">No lleva tu nombre. No escribas datos personales.</p>
        </div>
        <BotonEnviar enviando="Enviando…">Enviar pregunta</BotonEnviar>
      </form>
      {enEspera.map((p) => (
        <p key={p.id} className="break-words rounded-xl border border-dashed border-stone-300 p-4 text-stone-700"><span className="block text-sm text-stone-600">Por revisar</span>{p.texto}</p>
      ))}
      <ul className="space-y-3">
        {abiertas.map((p) => (
          <li key={p.id} className="tarjeta flex items-center gap-4">
            <p className="min-w-0 flex-1 break-words">{p.texto}</p>
            <form action={apoyar}>
              <input type="hidden" name="id" value={p.id} />
              <BotonEnviar enviando="…" className={`${p.ya_apoye ? "boton" : "boton-claro"} min-w-16 tabular-nums`}>
                <span className="sr-only">{p.ya_apoye ? "Quitar mi apoyo. " : "Yo también quiero saber. "}</span>▲ {p.apoyos}
              </BotonEnviar>
            </form>
          </li>
        ))}
      </ul>
      {!abiertas.length && !falla && <p className="text-stone-700">Todavía no hay preguntas publicadas.</p>}
      {respondidas.length > 0 && (
        <section>
          <h2 className="font-semibold">Ya respondidas</h2>
          <ul className="mt-2 space-y-2 text-stone-600">
            {respondidas.map((p) => <li key={p.id} className="break-words">✓ {p.texto}</li>)}
          </ul>
        </section>
      )}
    </div>
  );
}
