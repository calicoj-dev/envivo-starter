import { redirect } from "next/navigation";
import { BotonEnviar } from "@/components/boton-enviar";
import { EnVivo } from "@/components/en-vivo";
import { AvisoConectarSupabase, AvisoCrearTabla, SoloDueno } from "@/components/pasos";
import { supabaseConectado } from "@/lib/config";
import { faltaLaTabla } from "@/lib/errores";
import { perfilActual } from "@/lib/perfil";
import type { Pregunta } from "@/lib/preguntas";
import { crearCliente } from "@/lib/supabase/server";
import { cambiarEstado } from "./acciones";

type Estado = Pregunta["estado"];

const GRUPOS: { estado: Estado; titulo: string; botones: [Estado, string][] }[] = [
  { estado: "por_revisar", titulo: "Por revisar", botones: [["visible", "Publicar"], ["oculta", "Ocultar"]] },
  { estado: "visible", titulo: "Publicadas", botones: [["respondida", "Ya se respondió"], ["oculta", "Ocultar"]] },
  { estado: "respondida", titulo: "Respondidas", botones: [["visible", "Volver a publicar"]] },
  { estado: "oculta", titulo: "Ocultas", botones: [["visible", "Publicar"]] },
];

// El dueño decide qué preguntas del público se publican.
export default async function Revisar({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!supabaseConectado()) return <AvisoConectarSupabase />;
  const perfil = await perfilActual();
  if (!perfil) redirect("/entrar");
  if (perfil.faltaTabla) return <AvisoCrearTabla tabla="perfiles" archivo="01_base.sql" />;
  if (!perfil.esDueno) return <SoloDueno />;
  const { error } = await searchParams;
  const supabase = await crearCliente();
  const { data, error: falla } = await supabase.rpc("ver_preguntas", { p_aparato: null });
  if (faltaLaTabla(falla)) return <AvisoCrearTabla tabla="preguntas" archivo="03_preguntas.sql" />;
  const lista = (data ?? []) as Pregunta[];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Preguntas del público</h1>
        <EnVivo canal="pantalla" />
      </div>
      {(error || falla) && <p className="error">{error ?? falla?.message}</p>}
      {!lista.length && !falla && <p className="text-stone-700">Todavía no hay preguntas. Comparte tu enlace.</p>}
      {GRUPOS.map((g) => {
        const suyas = lista.filter((p) => p.estado === g.estado);
        if (!suyas.length) return null;
        return (
          <section key={g.estado}>
            <h2 className="text-lg font-semibold">{g.titulo} ({suyas.length})</h2>
            <ul className="mt-3 space-y-3">
              {suyas.map((p) => (
                <li key={p.id} className="tarjeta flex flex-wrap items-center gap-3">
                  <p className="min-w-48 flex-1 break-words">{p.texto} <span className="whitespace-nowrap text-stone-600">▲ {p.apoyos}</span></p>
                  {g.botones.map(([estado, nombre], i) => (
                    <form key={estado} action={cambiarEstado}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="estado" value={estado} />
                      <BotonEnviar className={i ? "boton-claro" : "boton"}>{nombre}</BotonEnviar>
                    </form>
                  ))}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
