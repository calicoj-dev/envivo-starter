"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { miAparato } from "@/lib/aparato";
import { crearCliente } from "@/lib/supabase/server";

const FRASES: Record<string, string> = {
  CERRADA: "La votación ya cerró. Ese voto no se guardó.",
  LLENO: "Esta encuesta llegó al máximo de votos.",
};

export async function votar(formulario: FormData) {
  const supabase = await crearCliente();
  const { error } = await supabase.rpc("votar", { p_opcion: String(formulario.get("opcion")), p_aparato: await miAparato() });
  if (error) redirect(`/?error=${encodeURIComponent(FRASES[error.message] ?? error.message)}`);
  revalidatePath("/");
  redirect("/");
}
