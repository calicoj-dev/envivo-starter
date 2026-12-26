"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { miAparato } from "@/lib/aparato";
import { crearCliente } from "@/lib/supabase/server";

const volver = (error: string) => redirect(`/preguntas?error=${encodeURIComponent(error)}`);

const FRASES: Record<string, string> = {
  MUCHAS: "Ya enviaste 5 preguntas. Deja espacio para los demás.",
  LLENO: "Hay demasiadas preguntas por revisar. Intenta más tarde.",
  NOESTA: "Esa pregunta ya no está abierta.",
};

export async function enviarPregunta(formulario: FormData) {
  const texto = String(formulario.get("texto") ?? "").trim();
  if (texto.length < 3 || texto.length > 200) volver("Escribe tu pregunta, de 3 a 200 letras.");
  const supabase = await crearCliente();
  const { error } = await supabase.rpc("enviar_pregunta", { p_texto: texto, p_aparato: await miAparato() });
  if (error) volver(FRASES[error.message] ?? error.message);
  revalidatePath("/preguntas");
  redirect("/preguntas?enviada=1");
}

export async function apoyar(formulario: FormData) {
  const supabase = await crearCliente();
  const { error } = await supabase.rpc("apoyar_pregunta", { p_pregunta: String(formulario.get("id")), p_aparato: await miAparato() });
  if (error) volver(FRASES[error.message] ?? error.message);
  revalidatePath("/preguntas");
  redirect("/preguntas");
}
