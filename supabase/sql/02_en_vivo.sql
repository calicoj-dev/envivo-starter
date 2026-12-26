-- Paso 7: la base de datos avisa cuando algo cambia.
-- Pega todo este texto en Supabase → SQL Editor → Run. Se ejecuta una sola vez.

-- Envía un aviso por cada canal que se le pida:
--   «sala»: lo oyen los celulares del público. «pantalla»: lo oyen la pantalla grande y el control.
-- El aviso va vacío a propósito. Solo dice que algo cambió; los datos se leen después, con sus permisos.
create function public.avisar() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  canal text;
begin
  foreach canal in array tg_argv loop
    perform realtime.send(payload => '{}'::jsonb, event => 'cambio', topic => canal, private => false);
  end loop;
  return null;
end;
$$;

-- Cada voto le avisa solo a la pantalla. Si le avisara a toda la sala, 100 votos en un salón de 100 celulares
-- serían 10.000 avisos, y el plan gratis de Supabase tiene un límite.
create trigger al_votar after insert or update or delete on public.votos
  for each statement execute function public.avisar('pantalla');

-- Abrir, cerrar o borrar una encuesta sí le importa a todo el mundo.
create trigger al_cambiar_encuesta after insert or update or delete on public.encuestas
  for each statement execute function public.avisar('sala', 'pantalla');
