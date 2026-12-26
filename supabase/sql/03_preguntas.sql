-- Paso 8: preguntas del público.
-- Pega todo este texto en Supabase → SQL Editor → Run. Se ejecuta una sola vez.

create table public.preguntas (
  id         uuid primary key default gen_random_uuid(),
  texto      text not null check (length(trim(texto)) between 3 and 200),
  -- Toda pregunta nace «por_revisar». Nadie más la ve hasta que el dueño la publica.
  estado     text not null default 'por_revisar' check (estado in ('por_revisar', 'visible', 'respondida', 'oculta')),
  aparato    uuid not null,
  creado_en  timestamptz not null default now()
);

create table public.apoyos (
  pregunta  uuid not null references public.preguntas (id) on delete cascade,
  aparato   uuid not null,
  primary key (pregunta, aparato)
);

-- Permisos: el dueño cambia el estado y nada más. No puede editar lo que alguien escribió ni ver qué celular lo envió.
revoke all on public.preguntas, public.apoyos from anon, authenticated;
grant select (id, texto, estado, creado_en), update (estado) on public.preguntas to authenticated;
alter table public.preguntas enable row level security;
alter table public.apoyos enable row level security;
create policy "ver preguntas" on public.preguntas for select to authenticated using ((select public.es_dueno()));
create policy "revisar preguntas" on public.preguntas for update to authenticated using ((select public.es_dueno())) with check ((select public.es_dueno()));

-- El público pregunta: máximo 5 por celular, y 300 sin revisar en total.
create function public.enviar_pregunta(p_texto text, p_aparato uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.preguntas where aparato = p_aparato) >= 5 then raise exception 'MUCHAS'; end if;
  if (select count(*) from public.preguntas where estado = 'por_revisar') >= 300 then raise exception 'LLENO'; end if;
  insert into public.preguntas (texto, aparato) values (trim(p_texto), p_aparato);
end;
$$;

-- «Yo también quiero saber.» Un apoyo por celular. Tocar otra vez lo quita.
create function public.apoyar_pregunta(p_pregunta uuid, p_aparato uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.preguntas where id = p_pregunta and estado = 'visible') then raise exception 'NOESTA'; end if;
  delete from public.apoyos where pregunta = p_pregunta and aparato = p_aparato;
  if not found then
    insert into public.apoyos (pregunta, aparato) values (p_pregunta, p_aparato) on conflict do nothing;
  end if;
end;
$$;

-- La lista, con la más apoyada primero. El público ve las publicadas y las suyas sin revisar. El dueño ve todas.
create function public.ver_preguntas(p_aparato uuid)
returns table (id uuid, texto text, estado text, apoyos bigint, mia boolean, ya_apoye boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.texto, p.estado, count(a.aparato), coalesce(p.aparato = p_aparato, false), coalesce(bool_or(a.aparato = p_aparato), false)
  from public.preguntas p left join public.apoyos a on a.pregunta = p.id
  where p.estado in ('visible', 'respondida') or (p.estado = 'por_revisar' and p.aparato = p_aparato) or public.es_dueno()
  group by p.id
  order by count(a.aparato) desc, p.creado_en;
$$;

grant execute on function public.enviar_pregunta(text, uuid), public.apoyar_pregunta(uuid, uuid), public.ver_preguntas(uuid) to anon, authenticated;

-- Los avisos. Una pregunta nueva solo le importa al dueño; una publicada, a toda la sala.
create trigger al_preguntar after insert on public.preguntas
  for each statement execute function public.avisar('pantalla');
create trigger al_revisar after update on public.preguntas
  for each statement execute function public.avisar('sala', 'pantalla');
create trigger al_apoyar after insert or delete on public.apoyos
  for each statement execute function public.avisar('pantalla');
