-- Paso 9: votaciones con tiempo.
-- Pega todo este texto en Supabase → SQL Editor → Run. Se ejecuta una sola vez.

alter table public.encuestas add column cierra_en timestamptz;

-- Abrir sin reloj borra el tiempo de la vez anterior.
create or replace function public.abrir_encuesta(p_encuesta uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_dueno() then raise exception 'PERMISO'; end if;
  update public.encuestas set estado = 'cerrada' where estado = 'abierta' and id <> p_encuesta;
  update public.encuestas set estado = 'abierta', abierta_en = now(), cierra_en = null where id = p_encuesta;
  if not found then raise exception 'NOESTA'; end if;
end;
$$;

create function public.abrir_con_reloj(p_encuesta uuid, p_segundos int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_segundos is null or p_segundos not between 10 and 600 then raise exception 'TIEMPO'; end if;
  perform public.abrir_encuesta(p_encuesta);
  update public.encuestas set cierra_en = now() + p_segundos * interval '1 second' where id = p_encuesta;
end;
$$;
grant execute on function public.abrir_con_reloj(uuid, int) to authenticated;

-- El tiempo lo cuida la base de datos. Un voto que llega tarde no entra, diga lo que diga el reloj del celular.
create or replace function public.votar(p_opcion uuid, p_aparato uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  e public.encuestas;
begin
  select en.* into e from public.encuestas en join public.opciones o on o.encuesta = en.id where o.id = p_opcion for share of en;
  if e.id is null or e.estado <> 'abierta' or clock_timestamp() >= e.cierra_en then raise exception 'CERRADA'; end if;
  if (select count(*) from public.votos v where v.encuesta = e.id) >= 1000 then raise exception 'LLENO'; end if;
  insert into public.votos (encuesta, opcion, aparato) values (e.id, p_opcion, p_aparato)
  on conflict (encuesta, aparato) do update set opcion = excluded.opcion;
end;
$$;
