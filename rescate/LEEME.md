# Versiones de rescate

Para quien se atrasa en el taller. No hacen parte de la app. La persona escribe:
«Me atrasé. Usa la versión de rescate hasta el paso 9».

| Carpeta | La app queda con |
| --- | --- |
| `paso-06` | La pantalla grande, con el código QR |
| `paso-07` | Todo se mueve solo |
| `paso-08` | Las preguntas del público, revisadas por el dueño |
| `paso-09` | Votaciones con reloj |

## Instrucciones para Claude

1. Cada carpeta trae **solo los archivos que cambian** frente a la anterior. Aplica las que falten en orden, hasta la que
   pidió la persona.
2. **Conserva lo que ya hizo:** `lib/config.ts`, los dos colores de `app/globals.css` y cualquier sección propia. Une los
   cambios; no copies a ciegas encima de `components/encabezado.tsx`, `app/page.tsx` ni `app/control/`.
3. Los SQL ya están en `supabase/sql/`: paso 7 → `02`, paso 8 → `03`, paso 9 → `04`. No los cambies.
   Si alguno dice «already exists», ya estaba ejecutado.
4. Al responder, entrega el SQL que falta en orden, **un bloque por archivo**, y pide ejecutarlos uno por uno.
5. El paso 6 no tiene SQL.
6. Ejecuta `npm run build` antes de terminar.
