import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/config";

export type Base = SupabaseClient;

// Cliente de Supabase para páginas y acciones del servidor. Usa la sesión del usuario (cookies).
export async function crearCliente(): Promise<Base> {
  const almacen = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => almacen.getAll(),
      setAll: (lista) => {
        try {
          lista.forEach(({ name, value, options }) => almacen.set(name, value, options));
        } catch {
          // Llamado desde una página (no una acción): el middleware ya renueva la sesión.
        }
      },
    },
  });
}
