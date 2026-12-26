// Los datos de tu evento. Son lo primero que vas a cambiar.
export const EVENTO = {
  nombre: "Mi Evento",
  lugar: "Cali",
  lema: "Participa desde tu celular. No necesitas una cuenta.",
};

export const NOMBRE_APP = EVENTO.nombre;

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

export function supabaseConectado(): boolean {
  return SUPABASE_URL.startsWith("https://") && SUPABASE_KEY.length > 20;
}
