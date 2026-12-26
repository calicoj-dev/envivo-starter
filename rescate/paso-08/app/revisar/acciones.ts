"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { crearCliente } from "@/lib/supabase/server";

export async function cambiarEstado(formulario: FormData) {
  const supabase = await crearCliente();
  const { data, error } = await supabase
    .from("preguntas")
    .update({ estado: String(formulario.get("estado")) })
    .eq("id", String(formulario.get("id")))
    .select("id");
  if (error || !data?.length) {
    redirect(`/revisar?error=${encodeURIComponent(error?.message ?? "No cambió nada: esa pregunta ya no existe o no eres el dueño.")}`);
  }
  revalidatePath("/", "layout");
  redirect("/revisar");
}
