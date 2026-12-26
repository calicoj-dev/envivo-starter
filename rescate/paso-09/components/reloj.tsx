"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

// Cuenta regresiva. `quedan` llega del servidor en segundos, así no importa si el celular tiene mal la hora.
// Es solo un dibujo: quien cierra la votación es la base de datos.
export function Reloj({ quedan, className = "" }: { quedan: number; className?: string }) {
  const router = useRouter();
  const [faltan, setFaltan] = useState(quedan);

  useEffect(() => {
    const fin = performance.now() + quedan * 1000;
    let final: ReturnType<typeof setTimeout> | undefined;
    const tic = setInterval(() => {
      const ahora = Math.max(0, (fin - performance.now()) / 1000);
      setFaltan(ahora);
      if (ahora > 0) return;
      clearInterval(tic);
      final = setTimeout(() => router.refresh(), 400);
    }, 200);
    return () => {
      clearInterval(tic);
      clearTimeout(final);
    };
  }, [quedan, router]);

  const s = Math.ceil(faltan);
  return <span className={`font-semibold tabular-nums ${className}`} role="timer">{Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}</span>;
}
