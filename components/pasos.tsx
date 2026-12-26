import { BotonCopiar } from "@/components/boton-copiar";
import { leerSql } from "@/lib/sql";

// Avisos que aparecen mientras falta un paso. Dicen qué hacer a continuación.

export function AvisoConectarSupabase() {
  return (
    <div className="tarjeta border-amber-300 bg-amber-50">
      <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">Falta un paso</p>
      <h2 className="mt-1 text-lg font-semibold">Conecta tu base de datos</h2>
      <p className="mt-2 text-sm text-stone-700">Tu página ya está publicada. Para guardar encuestas y votos necesita una base de datos.</p>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-stone-700">
        <li>En Vercel, abre tu proyecto → <strong>Settings</strong> → <strong>Environment Variables</strong>.</li>
        <li>Agrega <code>NEXT_PUBLIC_SUPABASE_URL</code> y <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>.</li>
        <li>Ve a <strong>Deployments</strong>, abre el menú del primero y pulsa <strong>Redeploy</strong>.</li>
      </ol>
    </div>
  );
}

export async function AvisoCrearTabla({ tabla, archivo }: { tabla: string; archivo: string }) {
  const sql = await leerSql(archivo);
  return (
    <div className="tarjeta border-amber-300 bg-amber-50">
      <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">Falta un paso</p>
      <h2 className="mt-1 text-lg font-semibold">Crea la tabla «{tabla}»</h2>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-stone-700">
        <li>Copia el texto con el botón.</li>
        <li>En Supabase, abre <strong>SQL Editor</strong>, pégalo y pulsa <strong>Run</strong>.</li>
        <li>Vuelve aquí y recarga la página.</li>
      </ol>
      <div className="mt-4"><BotonCopiar texto={sql} etiqueta="Copiar SQL" /></div>
      <pre className="mt-4 max-h-72 overflow-auto rounded-lg bg-stone-900 p-4 text-xs text-stone-100">{sql}</pre>
      <p className="mt-2 text-xs text-stone-500">Archivo: supabase/sql/{archivo}</p>
    </div>
  );
}

export function SoloDueno() {
  return (
    <div className="tarjeta">
      <h1 className="text-lg font-semibold">Esta página es del dueño del evento</h1>
      <p className="mt-2 text-stone-700">La primera cuenta que se creó en la app es la del dueño. Si eres tú, sal y entra con esa cuenta.</p>
    </div>
  );
}
