import Link from "next/link";
import { votar } from "@/app/acciones";
import { Barras } from "@/components/barras";
import { BotonEnviar } from "@/components/boton-enviar";
import { EnVivo } from "@/components/en-vivo";
import { AvisoConectarSupabase, AvisoCrearTabla } from "@/components/pasos";
import { Reloj } from "@/components/reloj";
import { leerAparato } from "@/lib/aparato";
import { EVENTO, supabaseConectado } from "@/lib/config";
import { encuestaActual } from "@/lib/encuestas";
import { faltaLaTabla } from "@/lib/errores";
import { crearCliente } from "@/lib/supabase/server";

// Lo que ve el público en su celular. No necesita cuenta.
export default async function Inicio({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-xl space-y-8">
      <section>
        <p className="text-stone-600">{EVENTO.lugar}</p>
        <h1 className="mt-1 text-4xl font-bold tracking-tight text-principal">{EVENTO.nombre}</h1>
        <p className="mt-2 text-lg text-stone-700">{EVENTO.lema}</p>
      </section>
      {error && <p className="error">{error}</p>}
      {supabaseConectado() ? <Votacion /> : <AvisoConectarSupabase />}
      <p className="text-center text-sm text-stone-600">App de práctica. Tu voto no lleva tu nombre: tu celular guarda un código al azar para contar un voto por celular.</p>
    </div>
  );
}

async function Votacion() {
  const [supabase, aparato] = await Promise.all([crearCliente(), leerAparato()]);
  const { encuesta, error } = await encuestaActual(supabase);
  if (faltaLaTabla(error)) return <AvisoCrearTabla tabla="encuestas" archivo="01_base.sql" />;
  if (error) return <p className="error">{error.message}</p>;
  if (!encuesta) return <SinEncuesta />;

  const { data: miVoto } = aparato ? await supabase.rpc("mi_voto", { p_encuesta: encuesta.id, p_aparato: aparato }) : { data: null };
  return (
    <section className="tarjeta space-y-5">
      <div className="flex items-center justify-between gap-4">
        <EnVivo canal="sala" />
        {encuesta.reloj && <Reloj quedan={(Date.parse(encuesta.reloj) - Date.now()) / 1000} className="text-2xl text-principal" />}
      </div>
      <h2 className="break-words text-2xl font-semibold">{encuesta.pregunta}</h2>
      {encuesta.abierta ? (
        <>
          <ul className="space-y-3">
            {encuesta.opciones.map((o) => (
              <li key={o.id}>
                <form action={votar}>
                  <input type="hidden" name="opcion" value={o.id} />
                  <BotonEnviar enviando="Enviando tu voto…" className={`${o.id === miVoto ? "boton" : "boton-claro"} min-h-14 w-full text-lg`}>
                    {o.id === miVoto ? `✓ ${o.texto}` : o.texto}
                  </BotonEnviar>
                </form>
              </li>
            ))}
          </ul>
          <p className="text-stone-700">{miVoto ? "Tu voto quedó guardado. Puedes cambiarlo mientras la votación esté abierta." : "Toca una respuesta."}</p>
        </>
      ) : (
        <>
          <Barras opciones={encuesta.opciones} total={encuesta.total} />
          <p className="text-stone-700">La votación cerró con {encuesta.total} {encuesta.total === 1 ? "voto" : "votos"}.</p>
        </>
      )}
    </section>
  );
}

async function SinEncuesta() {
  const supabase = await crearCliente();
  const { data: hayDueno } = await supabase.rpc("hay_dueno");
  if (hayDueno === false) {
    return (
      <section className="tarjeta space-y-4">
        <p className="text-lg">Esta app todavía no tiene dueño.</p>
        <Link href="/crear-cuenta" className="boton">Crear mi cuenta de dueño</Link>
      </section>
    );
  }
  return (
    <section className="tarjeta space-y-4">
      <EnVivo canal="sala" />
      <p className="text-lg">Todavía no hay nada que votar. Deja esta página abierta.</p>
    </section>
  );
}
