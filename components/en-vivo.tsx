"use client";

import { createClient } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/config";

// Escucha los avisos de la base de datos y vuelve a leer la página cuando algo cambia.
// El aviso no trae datos: cualquiera podría enviar uno falso. Solo dice «mira otra vez», y la verdad se lee de la base.
export function EnVivo({ canal, className = "text-stone-600" }: { canal: "sala" | "pantalla"; className?: string }) {
  const router = useRouter();
  const [conectado, setConectado] = useState(false);

  useEffect(() => {
    let ultima = 0;
    let espera: ReturnType<typeof setTimeout> | undefined;
    // Si llegan cien avisos juntos, lee una sola vez por segundo. En la sala, cada celular espera un poco distinto.
    const leer = () => {
      if (espera) return;
      const falta = Math.max(0, ultima + 1000 - Date.now()) + (canal === "sala" ? Math.random() * 600 : 0);
      espera = setTimeout(() => {
        espera = undefined;
        ultima = Date.now();
        router.refresh();
      }, falta);
    };
    const siSeVe = () => {
      if (document.visibilityState === "visible") leer();
    };

    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const oido = supabase.channel(canal).on("broadcast", { event: "cambio" }, leer).subscribe((estado) => {
      setConectado(estado === "SUBSCRIBED");
      if (estado === "SUBSCRIBED") leer();
    });
    // Por si se pierde un aviso o el celular estuvo bloqueado.
    const respaldo = setInterval(siSeVe, 15_000);
    document.addEventListener("visibilitychange", siSeVe);
    return () => {
      clearTimeout(espera);
      clearInterval(respaldo);
      document.removeEventListener("visibilitychange", siSeVe);
      supabase.removeChannel(oido);
    };
  }, [canal, router]);

  return (
    <p className={`flex items-center gap-2 text-sm ${className}`} role="status">
      <span className={`size-2.5 rounded-full ${conectado ? "bg-green-500" : "bg-amber-500"}`} aria-hidden />
      {conectado ? "En vivo" : "Conectando…"}
    </p>
  );
}
