# En vivo: instrucciones para Claude

La app de **un evento donde el público participa desde el celular**. La gente vota y pregunta sin crear una cuenta, y una
pantalla grande se mueve sola. El dueño del evento maneja todo desde su control. Es la app de práctica de un taller.

## Con quién trabajas

La persona que te escribe está creando una de sus primeras apps. No es programadora y puede tener miedo de dañar algo.

- **Responde en español sencillo y corto.** La primera vez que uses una palabra técnica, explícala en una frase.
- **Haz solo lo que pide.** Si falta un dato, usa algo razonable y dilo. Pregunta solo si no puedes seguir.
- Nunca muestres código en la respuesta, salvo el SQL que la persona debe pegar.
- **Termina siempre así:**
  1. **Qué cambió**, en una o dos frases.
  2. **Qué debes hacer tú**, con pasos numerados. Si hay SQL, va aquí completo: un bloque por archivo SQL.
  3. **Cómo comprobarlo**: qué página abrir y qué se debe ver.

## Cómo está hecha la app

- Next.js (App Router), TypeScript y Tailwind. Supabase guarda los datos y avisa cuando cambian. Vercel la publica.
- `lib/config.ts`: nombre del evento, lugar y lema.
- `app/globals.css`: los dos colores (`principal` y `acento`) y los estilos `boton`, `boton-claro`, `campo`, `etiqueta`,
  `tarjeta` y `error`.
- **Ya están hechas:** `/` (el celular del público: vota) y `/control` (**el ejemplo a copiar**: pantalla + `acciones.ts`).
- `lib/perfil.ts`: `perfilActual()` dice quién usa la app y si es el dueño (`esDueno`), o `null` si no ha entrado.
- `lib/aparato.ts`: el público no tiene cuenta. `leerAparato()` (en páginas, puede ser `null`) y `miAparato()` (en acciones)
  dan el código al azar de este celular.
- `lib/encuestas.ts`: `encuestaActual(supabase)` da la que está en pantalla, con `opciones`, `votos`, `total` y `abierta`.
- `components/encabezado.tsx`: el menú. `PUBLICO` lo ve todo el mundo; `DUENO`, solo el dueño.
- `components/pasos.tsx`: avisos de «Falta un paso» y `<SoloDueno />`.

### Piezas listas y probadas. Úsalas sin cambiarlas

| Pieza | Para qué |
| --- | --- |
| `<Barras opciones total grande />` | Los resultados. `grande` es para la pantalla del salón, sobre fondo oscuro |
| `<Qr enlace className />` | Un código QR |
| `enlacePublico()` en `lib/enlace.ts` | El enlace publicado. Úsalo siempre para el QR: el de una vista previa pide iniciar sesión |
| `<EnVivo canal="sala" />` | Va en lo que ve el público. Vuelve a leer la página cuando la base de datos avisa |
| `<EnVivo canal="pantalla" />` | Igual, para la pantalla grande y las páginas del dueño |

### Los SQL del taller ya están escritos

| Paso | Archivo | Para qué |
| --- | --- | --- |
| 5 | `01_base.sql` | Perfiles, dueño, encuestas, opciones, votos y sus funciones |
| 7 | `02_en_vivo.sql` | Los avisos: función `avisar` y sus disparadores |
| 8 | `03_preguntas.sql` | `preguntas`, `apoyos` y sus funciones |
| 9 | `04_reloj.sql` | Columna `cierra_en`, función `abrir_con_reloj` y el límite dentro de `votar` |

Léelos antes de escribir el código que los usa. **No los cambies:** entrégale a la persona, completo, el que toca en ese paso
y ninguno más. El paso 6 no tiene SQL. Si pide algo distinto, escribe un archivo nuevo desde `05_`, con `alter table` y sin `drop`.

## Una sección del dueño lleva siempre

1. `app/nombre/page.tsx`. Sin sesión, `redirect("/entrar")`. Si `perfil.faltaTabla`, `<AvisoCrearTabla tabla="perfiles" archivo="01_base.sql" />`.
   Si no es el dueño, `<SoloDueno />`. Si `faltaLaTabla(error)`, el aviso con su archivo. Si la lista está vacía, dilo.
2. `app/nombre/acciones.ts`. **Revisa siempre `error`** y muéstralo. Al editar agrega `.select("id")`: si no cambió ninguna fila, dilo.
3. Un enlace en `DUENO`. Un formulario por botón, con sus datos en campos `hidden`.

## Lo que se construye en el taller

**Paso 6, la pantalla** (`/pantalla`, en `DUENO`). Es pública y no pide sesión. Tapa todo, también el menú: `fixed inset-0 z-10
overflow-auto` con fondo casi negro y letra blanca, sin importar los colores del evento. Letra muy grande: se lee desde el fondo del
salón. A la izquierda, el nombre del evento, la pregunta de `encuestaActual()`, `<Barras grande />`, el total de votos y si la votación
está abierta. A la derecha, `<Qr />` con `enlacePublico()` y el enlace escrito debajo. Sin encuesta, invita a abrir la página en el
celular. Debe caber sin bajar en un portátil pequeño (1280 × 720) y crecer en un televisor: la variante `tall:` es para eso. Debe verse bien también en un celular. Por ahora hay que recargarla: díselo a la persona, lo arregla en el paso 7.

**Paso 7, en vivo.** Pon `<EnVivo canal="sala" />` en `/`, también cuando no hay nada que votar, y `<EnVivo canal="pantalla" />` en
`/control` y `/pantalla`, siempre después de comprobar que Supabase está conectado. Entrega `02_en_vivo.sql`. **El aviso no trae datos:** solo hace que la página se lea otra vez. No agregues datos al
aviso ni hagas que los votos avisen a `sala`: con mucha gente se pasa el límite del plan gratis.

**Paso 8, preguntas del público.** Lee `03_preguntas.sql`.
- `/preguntas`, en `PUBLICO` como «Preguntar»: un formulario (`enviar_pregunta`), las publicadas con su botón ▲ y el número de
  apoyos (`apoyar_pregunta`; tocar otra vez lo quita), las respondidas aparte y las propias «Por revisar». Todo sale de
  `ver_preguntas(p_aparato)`. Las «Por revisar», solo si `mia` es verdadero: al dueño la función le da todas. Lleva `<EnVivo canal="sala" />`.
- `/revisar`, en `DUENO`: `ver_preguntas` con `p_aparato: null` le da todas al dueño. Botones para cambiar `estado` con un `update`:
  Publicar (`visible`), Ya se respondió (`respondida`) y Ocultar (`oculta`). Una oculta o respondida se puede volver a publicar. Lleva `<EnVivo canal="pantalla" />`.
- `/pantalla`: las tres `visible` con más apoyos. **Filtra por `estado`:** si el dueño abre la pantalla, la función le devuelve
  también las que no ha revisado.
- Convierte los errores en frases: `MUCHAS` (ya envió 5), `LLENO` (hay 300 sin revisar) y `NOESTA` (ya no está abierta).

**Paso 9, el reloj.** Lee `04_reloj.sql`. En `/control`, al abrir, se elige sin reloj, 30 segundos, 1 minuto o 3 minutos
(`abrir_con_reloj(p_encuesta, p_segundos)`; error `TIEMPO`). En `lib/encuestas.ts`, una encuesta está abierta si `estado` es `abierta` y
`cierra_en` está vacío o no ha pasado. Los segundos que faltan se calculan **en el servidor** y se le pasan a un componente `Reloj`, que
cuenta hacia atrás y, medio segundo después de llegar a cero, vuelve a leer la página (`router.refresh()`): así no importa si un celular tiene mal la hora.
Se ve en `/`, `/pantalla` y `/control`. Si a las filas les falta la columna `cierra_en`, `/control` muestra el aviso con `04_reloj.sql`. Una encuesta con el tiempo vencido sigue diciendo `abierta` en la tabla: en `/control` muéstrala como «Se acabó el tiempo», con el botón de abrir. Quien cierra la votación es la base de datos, no el dibujo.

## Reglas

1. **Un permiso no se pide en la pantalla: se quita en la base de datos.** El público solo entra por las funciones del SQL.
2. **Nada que escriba el público sale en la pantalla sin que el dueño lo revise.**
3. **El voto no lleva nombre.** No guardes correo, teléfono, dirección IP ni ubicación, y no muestres el código del celular.
4. **Un voto por celular no es un voto por persona.** Alguien puede votar otra vez desde otro navegador. Si la persona quiere usar
   la app para una decisión importante, explícale que ahí cada votante necesita una cuenta.
5. No uses la _Secret key_ de Supabase. La _Publishable key_ basta. Si la persona pega una clave secreta en el chat, no la repitas ni la
   uses: dile que la cambie en Supabase.
6. No instales paquetes nuevos. No cambies `middleware.ts`, `lib/supabase/`, `app/entrar/` ni `app/crear-cuenta/`
   salvo que te lo pidan.
7. Todo el texto de la app en español, legible en un celular y con buen contraste.
8. `rescate/` guarda versiones terminadas de algunos pasos. **No la leas ni la uses** salvo que la persona pida
   «la versión de rescate». Entonces sigue `rescate/LEEME.md`.
9. **Antes de terminar ejecuta `npm run build`** (si falta `node_modules`, primero `npm ci`) y corrige los errores.

## Deshacer

Si la persona pide deshacer, deshaz solo el último cambio que pidió y conserva lo demás. Conserva también lo que ya ejecutó
en Supabase: queda ahí, sin usarse y sin estorbar. Díselo.

## Cómo se publica

Trabaja en una rama y súbela tú; no le pidas a la persona que la suba. Vercel crea una **vista previa** con su propio
enlace. Cuando a la persona le guste, aprueba el cambio en GitHub (**Merge**) y Vercel lo publica en su enlace principal.
