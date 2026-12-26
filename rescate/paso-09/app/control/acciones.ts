"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { crearCliente } from "@/lib/supabase/server";

const volver = (error: string) => redirect(`/control?error=${encodeURIComponent(error)}`);

const FRASES: Record<string, string> = {
  PERMISO: "Solo el dueño puede hacer eso.",
  OPCIONES: "Escribe de 2 a 6 respuestas distintas, una por línea.",
  TIEMPO: "El reloj va de 10 segundos a 10 minutos.",
  NOESTA: "Esa encuesta ya no existe.",
};

// Llama una función de la base de datos. Si algo falla lo dice, y si no, vuelve a la página.
async function pedir(funcion: string, datos: Record<string, unknown>): Promise<never> {
  const supabase = await crearCliente();
  const { error } = await supabase.rpc(funcion, datos);
  if (error) volver(FRASES[error.message] ?? error.message);
  revalidatePath("/", "layout");
  redirect("/control");
}

export async function crearEncuesta(formulario: FormData) {
  const pregunta = String(formulario.get("pregunta") ?? "").trim();
  const opciones = String(formulario.get("opciones") ?? "").split("\n").map((o) => o.trim()).filter(Boolean);
  if (pregunta.length < 3 || pregunta.length > 140) volver("Escribe la pregunta, de 3 a 140 letras.");
  if (opciones.some((o) => o.length > 60)) volver("Cada respuesta puede tener hasta 60 letras.");
  await pedir("crear_encuesta", { p_pregunta: pregunta, p_opciones: opciones });
}

export async function abrirEncuesta(formulario: FormData) {
  const encuesta = String(formulario.get("id"));
  const segundos = Number(formulario.get("segundos") ?? 0);
  if (segundos) await pedir("abrir_con_reloj", { p_encuesta: encuesta, p_segundos: segundos });
  await pedir("abrir_encuesta", { p_encuesta: encuesta });
}

export async function cerrarEncuesta(formulario: FormData) {
  await pedir("cerrar_encuesta", { p_encuesta: String(formulario.get("id")) });
}

export async function borrarVotos(formulario: FormData) {
  await pedir("borrar_votos", { p_encuesta: String(formulario.get("id")) });
}

export async function borrarEncuesta(formulario: FormData) {
  const supabase = await crearCliente();
  const { data, error } = await supabase.from("encuestas").delete().eq("id", String(formulario.get("id"))).select("id");
  if (error || !data?.length) volver(error?.message ?? "No se borró: esa encuesta ya no existe o no eres el dueño.");
  revalidatePath("/", "layout");
  redirect("/control");
}
