import type { Opcion } from "@/lib/encuestas";

// Los resultados de una encuesta. `grande` es para la pantalla del salón.
export function Barras({ opciones, total, grande }: { opciones: Opcion[]; total: number; grande?: boolean }) {
  return (
    <ul className={grande ? `grid gap-x-10 gap-y-5 tall:gap-y-8 ${opciones.length > 4 ? "lg:grid-cols-2" : ""}` : "space-y-4"}>
      {opciones.map((o) => {
        const parte = total ? Math.round((o.votos / total) * 100) : 0;
        return (
          <li key={o.id}>
            <div className={`flex items-baseline justify-between gap-4 ${grande ? "text-2xl tall:text-4xl" : ""}`}>
              <span className="min-w-0 break-words">{o.texto}</span>
              <span className="shrink-0 font-semibold tabular-nums">{o.votos} <span className="font-normal opacity-70">({parte} %)</span></span>
            </div>
            <div className={`mt-2 overflow-hidden rounded-full ${grande ? "h-5 bg-white/15 tall:h-8" : "h-3 bg-stone-200"}`}>
              <div className="h-full rounded-full bg-acento transition-[width] duration-700 ease-out motion-reduce:transition-none" style={{ width: `${parte}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
