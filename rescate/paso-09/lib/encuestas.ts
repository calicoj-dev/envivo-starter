import type { PostgrestError } from "@supabase/supabase-js";
import type { Base } from "@/lib/supabase/server";

export type Opcion = { id: string; texto: string; votos: number };
export type Encuesta = { id: string; pregunta: string; abierta: boolean; opciones: Opcion[]; total: number; reloj: string | null };

type Fila = { id: string; pregunta: string; estado: string; cierra_en?: string | null };

// Se puede votar si está abierta y su reloj, si tiene, no ha llegado a cero.
export const recibeVotos = (e: { estado: string; cierra_en?: string | null }) =>
  e.estado === "abierta" && (!e.cierra_en || Date.parse(e.cierra_en) > Date.now());

// La encuesta que está en la pantalla: la última que se abrió. Si ya cerró, se ven sus resultados.
export async function encuestaActual(supabase: Base): Promise<{ encuesta: Encuesta | null; error: PostgrestError | null }> {
  const { data, error } = await supabase.from("encuestas").select("*").neq("estado", "lista").order("abierta_en", { ascending: false }).limit(1);
  const fila = data?.[0] as Fila | undefined;
  if (error || !fila) return { encuesta: null, error };
  const abierta = recibeVotos(fila);
  const { opciones, total } = await conVotos(supabase, fila.id);
  return { encuesta: { id: fila.id, pregunta: fila.pregunta, abierta, opciones, total, reloj: abierta ? (fila.cierra_en ?? null) : null }, error: null };
}

// Las respuestas de una encuesta, en orden y con sus votos.
export async function conVotos(supabase: Base, encuesta: string): Promise<{ opciones: Opcion[]; total: number }> {
  const [{ data: opciones }, { data: cuenta }] = await Promise.all([
    supabase.from("opciones").select("id, texto").eq("encuesta", encuesta).order("orden"),
    supabase.rpc("contar_votos", { p_encuesta: encuesta }),
  ]);
  const votos = new Map((cuenta as { opcion: string; votos: number }[] | null)?.map((c) => [c.opcion, Number(c.votos)]));
  const lista = (opciones ?? []).map((o) => ({ id: o.id as string, texto: o.texto as string, votos: votos.get(o.id) ?? 0 }));
  return { opciones: lista, total: lista.reduce((suma, o) => suma + o.votos, 0) };
}
