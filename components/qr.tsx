import { encode } from "uqr";

// Un código QR. Va siempre en negro sobre blanco para que cualquier cámara lo lea.
export function Qr({ enlace, className }: { enlace: string; className?: string }) {
  const { data, size } = encode(enlace, { border: 2 });
  const trazo = data.flatMap((fila, y) => fila.map((lleno, x) => (lleno ? `M${x} ${y}h1v1h-1z` : ""))).join("");
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className={className} role="img" aria-label={`Código QR de ${enlace}`} shapeRendering="crispEdges">
      <rect width={size} height={size} fill="#fff" />
      <path d={trazo} fill="#000" />
    </svg>
  );
}
