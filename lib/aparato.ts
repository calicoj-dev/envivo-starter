import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";

// El público no tiene cuenta. Cada celular guarda un código al azar, y con él la app cuenta un voto por celular.
// No dice quién es la persona. Si borra las cookies o abre otro navegador, la app la ve como alguien nuevo.
const NOMBRE = "aparato";
const FORMA = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

// Para las páginas: el código de este celular, o null si todavía no ha participado.
export async function leerAparato(): Promise<string | null> {
  const valor = (await cookies()).get(NOMBRE)?.value ?? "";
  return FORMA.test(valor) ? valor : null;
}

// Para las acciones: el código de este celular. Si no tiene, lo crea.
export async function miAparato(): Promise<string> {
  const ya = await leerAparato();
  if (ya) return ya;
  const nuevo = randomUUID();
  (await cookies()).set(NOMBRE, nuevo, { httpOnly: true, sameSite: "lax", secure: process.env.VERCEL === "1", maxAge: 60 * 60 * 24 * 30, path: "/" });
  return nuevo;
}
