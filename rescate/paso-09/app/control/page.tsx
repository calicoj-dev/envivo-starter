import { redirect } from "next/navigation";
import { Barras } from "@/components/barras";
import { BotonEnviar } from "@/components/boton-enviar";
import { EnVivo } from "@/components/en-vivo";
import { AvisoConectarSupabase, AvisoCrearTabla, SoloDueno } from "@/components/pasos";
import { Reloj } from "@/components/reloj";
import { supabaseConectado } from "@/lib/config";
import { conVotos, recibeVotos } from "@/lib/encuestas";
import { faltaLaTabla } from "@/lib/errores";
import { perfilActual } from "@/lib/perfil";
import { crearCliente } from "@/lib/supabase/server";
import { abrirEncuesta, borrarEncuesta, borrarVotos, cerrarEncuesta, crearEncuesta } from "./acciones";

const ESTADOS: Record<string, string> = { lista: "Sin abrir", abierta: "Abierta", cerrada: "Cerrada" };

// Desde aquí el dueño maneja el evento.
export default async function Control({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!supabaseConectado()) return <AvisoConectarSupabase />;
  const perfil = await perfilActual();
  if (!perfil) redirect("/entrar");
  if (perfil.faltaTabla) return <AvisoCrearTabla tabla="perfiles" archivo="01_base.sql" />;
  if (!perfil.esDueno) return <SoloDueno />;
  const { error } = await searchParams;
  const supabase = await crearCliente();
  const { data, error: falla } = await supabase.from("encuestas").select("*").order("creado_en", { ascending: false });
  if (faltaLaTabla(falla)) return <AvisoCrearTabla tabla="encuestas" archivo="01_base.sql" />;
  // Sin la columna `cierra_en` falta ejecutar el SQL del reloj.
  if (data?.length && !("cierra_en" in data[0]!)) return <AvisoCrearTabla tabla="encuestas" archivo="04_reloj.sql" />;
  const encuestas = await Promise.all((data ?? []).map(async (e) => ({ ...e, ...(await conVotos(supabase, e.id)), viva: recibeVotos(e) })));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Control</h1>
        <EnVivo canal="pantalla" />
      </div>
      {(error || falla) && <p className="error">{error ?? falla?.message}</p>}
      <form action={crearEncuesta} className="tarjeta space-y-4">
        <div>
          <label className="etiqueta" htmlFor="pregunta">Nueva pregunta para votar</label>
          <input className="campo" id="pregunta" name="pregunta" required minLength={3} maxLength={140} />
        </div>
        <div>
          <label className="etiqueta" htmlFor="opciones">Respuestas, una por línea</label>
          <textarea className="campo" id="opciones" name="opciones" required rows={4} />
        </div>
        <BotonEnviar enviando="Guardando…">Guardar</BotonEnviar>
      </form>
      {!encuestas.length && !falla && <p className="text-stone-700">Todavía no hay encuestas. Crea la primera.</p>}
      <ul className="space-y-4">
        {encuestas.map((e) => (
          <li key={e.id} className={`tarjeta space-y-4 ${e.viva ? "border-2 border-principal" : ""}`}>
            <div className="flex items-start justify-between gap-4">
              <h2 className="min-w-0 break-words text-lg font-semibold">{e.pregunta}</h2>
              <p className={`shrink-0 text-sm ${e.viva ? "font-semibold text-principal" : "text-stone-600"}`}>
                {e.estado === "abierta" && !e.viva ? "Se acabó el tiempo" : ESTADOS[e.estado]}{" "}
                {e.viva && e.cierra_en && <Reloj quedan={(Date.parse(e.cierra_en) - Date.now()) / 1000} />}
              </p>
            </div>
            <Barras opciones={e.opciones} total={e.total} />
            <div className="flex flex-wrap items-center gap-3">
              {e.viva ? (
                <form action={cerrarEncuesta}>
                  <input type="hidden" name="id" value={e.id} />
                  <BotonEnviar className="boton" enviando="Cerrando…">Cerrar votación</BotonEnviar>
                </form>
              ) : (
                <form action={abrirEncuesta} className="flex flex-wrap items-center gap-3">
                  <input type="hidden" name="id" value={e.id} />
                  <select className="campo w-auto" name="segundos" defaultValue="0" aria-label="Tiempo para votar">
                    <option value="0">Sin reloj</option>
                    <option value="30">30 segundos</option>
                    <option value="60">1 minuto</option>
                    <option value="180">3 minutos</option>
                  </select>
                  <BotonEnviar className="boton" enviando="Abriendo…">Abrir votación</BotonEnviar>
                </form>
              )}
              {e.total > 0 && (
                <form action={borrarVotos}>
                  <input type="hidden" name="id" value={e.id} />
                  <BotonEnviar className="boton-claro" enviando="Borrando…">Borrar votos</BotonEnviar>
                </form>
              )}
              {!e.viva && (
                <form action={borrarEncuesta}>
                  <input type="hidden" name="id" value={e.id} />
                  <BotonEnviar className="boton-claro" enviando="Borrando…">Borrar encuesta</BotonEnviar>
                </form>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
