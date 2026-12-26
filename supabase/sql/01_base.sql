-- Paso 5: cuentas, dueño, encuestas y votos.
-- Pega todo este texto en Supabase → SQL Editor → Run.
-- Se ejecuta una sola vez. Si dice «already exists», ya está creado: sigue adelante.

create table public.perfiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  nombre     text not null default '',
  es_dueno   boolean not null default false,
  creado_en  timestamptz not null default now()
);

-- Solo puede haber un dueño.
create unique index un_solo_dueno on public.perfiles (es_dueno) where es_dueno;

-- Permisos: con la sesión iniciada se puede leer, y cambiar solo el nombre.
revoke all on public.perfiles from anon, authenticated;
grant select on public.perfiles to authenticated;
grant update (nombre) on public.perfiles to authenticated;

-- Reglas: cada persona ve y cambia únicamente su perfil.
alter table public.perfiles enable row level security;
create policy "ver mi perfil" on public.perfiles for select to authenticated using (id = (select auth.uid()));
create policy "editar mi perfil" on public.perfiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Cada cuenta nueva recibe su perfil. La primera cuenta es la del dueño.
create function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfiles (id, nombre, es_dueno)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'nombre', ''), split_part(coalesce(new.email, ''), '@', 1)),
    not exists (select 1 from public.perfiles where es_dueno)
  );
  return new;
end;
$$;

create trigger al_crear_cuenta after insert on auth.users
  for each row execute function public.crear_perfil();

-- Perfiles para las cuentas que ya existían: la más antigua es la del dueño.
insert into public.perfiles (id, nombre, es_dueno)
select id,
       coalesce(nullif(raw_user_meta_data ->> 'nombre', ''), split_part(coalesce(email, ''), '@', 1)),
       row_number() over (order by created_at, id) = 1
from auth.users;

-- ¿Quien pregunta es el dueño? La usan las reglas de las otras tablas.
create function public.es_dueno() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfiles where id = (select auth.uid()) and es_dueno);
$$;

-- ¿La app ya tiene dueño? El inicio lo pregunta para saber si muestra el botón de crear la primera cuenta.
create function public.hay_dueno() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfiles where es_dueno);
$$;

-- Encuestas. «lista» es un borrador que solo ve el dueño.
create table public.encuestas (
  id          uuid primary key default gen_random_uuid(),
  pregunta    text not null check (length(trim(pregunta)) between 3 and 140),
  estado      text not null default 'lista' check (estado in ('lista', 'abierta', 'cerrada')),
  abierta_en  timestamptz,
  creado_en   timestamptz not null default now()
);
-- Solo puede haber una abierta a la vez.
create unique index una_sola_abierta on public.encuestas (estado) where estado = 'abierta';

create table public.opciones (
  id        uuid primary key default gen_random_uuid(),
  encuesta  uuid not null references public.encuestas (id) on delete cascade,
  texto     text not null check (length(trim(texto)) between 1 and 60),
  orden     int not null,
  unique (encuesta, id)
);

-- Votos. La regla más importante: cada celular tiene un solo voto por encuesta.
create table public.votos (
  encuesta   uuid not null,
  opcion     uuid not null,
  aparato    uuid not null,
  creado_en  timestamptz not null default now(),
  primary key (encuesta, aparato),
  foreign key (encuesta, opcion) references public.opciones (encuesta, id) on delete cascade
);
create index votos_por_opcion on public.votos (encuesta, opcion);

-- Permisos: todo el mundo ve las encuestas que ya se abrieron. La app no le muestra los votos a nadie, ni al dueño.
revoke all on public.encuestas, public.opciones, public.votos from anon, authenticated;
grant select on public.encuestas, public.opciones to anon, authenticated;
grant delete on public.encuestas to authenticated;
alter table public.encuestas enable row level security;
alter table public.opciones enable row level security;
alter table public.votos enable row level security;
create policy "ver encuestas" on public.encuestas for select to anon, authenticated using (estado <> 'lista' or (select public.es_dueno()));
create policy "borrar encuestas" on public.encuestas for delete to authenticated using ((select public.es_dueno()));
create policy "ver opciones" on public.opciones for select to anon, authenticated
  using (exists (select 1 from public.encuestas e where e.id = encuesta));

-- Lo que hace el dueño.
create function public.crear_encuesta(p_pregunta text, p_opciones text[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  nueva uuid;
  limpias text[] := array(select trim(o) from unnest(p_opciones) with ordinality as x (o, n) where trim(o) <> '' order by n);
begin
  if not public.es_dueno() then raise exception 'PERMISO'; end if;
  if cardinality(limpias) not between 2 and 6 or (select count(distinct lower(o)) from unnest(limpias) o) <> cardinality(limpias) then
    raise exception 'OPCIONES';
  end if;
  insert into public.encuestas (pregunta) values (trim(p_pregunta)) returning id into nueva;
  insert into public.opciones (encuesta, texto, orden)
  select nueva, o, n from unnest(limpias) with ordinality as x (o, n);
  return nueva;
end;
$$;

create function public.abrir_encuesta(p_encuesta uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_dueno() then raise exception 'PERMISO'; end if;
  update public.encuestas set estado = 'cerrada' where estado = 'abierta' and id <> p_encuesta;
  update public.encuestas set estado = 'abierta', abierta_en = now() where id = p_encuesta;
  if not found then raise exception 'NOESTA'; end if;
end;
$$;

create function public.cerrar_encuesta(p_encuesta uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_dueno() then raise exception 'PERMISO'; end if;
  update public.encuestas set estado = 'cerrada' where id = p_encuesta and estado = 'abierta';
end;
$$;

create function public.borrar_votos(p_encuesta uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_dueno() then raise exception 'PERMISO'; end if;
  delete from public.votos where encuesta = p_encuesta;
end;
$$;

-- Lo que hace el público, sin cuenta. Son puertas pequeñas: solo dejan hacer esto.

-- Votar, o cambiar el voto mientras la encuesta esté abierta.
create function public.votar(p_opcion uuid, p_aparato uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  e public.encuestas;
begin
  -- «for share»: si el dueño cierra en este mismo instante, uno de los dos espera al otro.
  select en.* into e from public.encuestas en join public.opciones o on o.encuesta = en.id where o.id = p_opcion for share of en;
  if e.id is null or e.estado <> 'abierta' then raise exception 'CERRADA'; end if;
  if (select count(*) from public.votos v where v.encuesta = e.id) >= 1000 then raise exception 'LLENO'; end if;
  insert into public.votos (encuesta, opcion, aparato) values (e.id, p_opcion, p_aparato)
  on conflict (encuesta, aparato) do update set opcion = excluded.opcion;
end;
$$;

-- Qué votó este celular.
create function public.mi_voto(p_encuesta uuid, p_aparato uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select opcion from public.votos where encuesta = p_encuesta and aparato = p_aparato;
$$;

-- Cuántos votos tiene cada respuesta. Dice cuántos, nunca quién.
create function public.contar_votos(p_encuesta uuid) returns table (opcion uuid, votos bigint)
language sql stable security definer set search_path = '' as $$
  select v.opcion, count(*) from public.votos v join public.encuestas e on e.id = v.encuesta
  where v.encuesta = p_encuesta and (e.estado <> 'lista' or public.es_dueno())
  group by v.opcion;
$$;

grant execute on function public.es_dueno(), public.hay_dueno(), public.votar(uuid, uuid), public.mi_voto(uuid, uuid),
  public.contar_votos(uuid) to anon, authenticated;
grant execute on function public.crear_encuesta(text, text[]), public.abrir_encuesta(uuid), public.cerrar_encuesta(uuid),
  public.borrar_votos(uuid) to authenticated;
