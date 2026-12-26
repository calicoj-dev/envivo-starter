import { headers } from "next/headers";

// El enlace que se comparte con el público. En Vercel es siempre el publicado, aunque se mire una vista previa:
// la vista previa pide iniciar sesión y el público no podría entrar.
export async function enlacePublico(): Promise<string> {
  const publicado = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (publicado) return `https://${publicado}`;
  const host = (await headers()).get("host") ?? "localhost:3000";
  return `${host.startsWith("localhost") ? "http" : "https"}://${host}`;
}
