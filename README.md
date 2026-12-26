# En vivo

Una app para tu evento: el público vota y pregunta desde el celular, y la pantalla grande se mueve sola. Creada por ti con ayuda de Claude.

App de práctica del taller de Certidemy. No escribas datos personales.

## Cómo empezar

Para no perder esta página, abre cada enlace en otra pestaña: **Ctrl + clic** (en Mac, **Cmd + clic**).

1. **Crea tu copia:** [pulsa aquí para crear tu repositorio](https://github.com/new?template_owner=calicoj-dev&template_name=envivo-starter) y llámalo `envivo-` y el nombre de tu evento.
2. **Publícala:** en [Vercel](https://vercel.com/new), importa tu copia y pulsa **Deploy**.
3. **Abre tu enlace.** La app te dice qué paso sigue.
4. **Más adelante:** conecta la base de datos de [Supabase](https://supabase.com/dashboard). La app te muestra dónde.

## Dónde está cada cosa

| Quiero cambiar | Está en |
| --- | --- |
| El nombre, el lugar y el lema del evento | `lib/config.ts` |
| Los colores | `app/globals.css` |
| Lo que ve el público | `app/page.tsx` |
| Lo que maneja el dueño | `app/control/` |
| Las tablas de la base de datos | `supabase/sql/` |

No tienes que editar estos archivos: pídele el cambio a Claude. Las reglas que él sigue están en [`AGENTS.md`](AGENTS.md).

**Un voto por celular no es un voto por persona.** Sirve para animar un evento, no para una elección.

¿Cómo va tu app? Abre `/api/estado` al final de tu enlace.
