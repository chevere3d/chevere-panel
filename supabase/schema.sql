-- ═══════════════════════════════════════════════════════════
--  ChéVere · Panel — esquema de base de datos (Supabase)
--  Pegá TODO este archivo en Supabase → SQL Editor → Run.
--  Se puede volver a correr sin romper nada.
-- ═══════════════════════════════════════════════════════════

-- 1) Miembros: solo los emails de esta lista pueden ver y editar datos.
create table if not exists miembros (
  email text primary key
);

create or replace function es_miembro() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from miembros where lower(email) = lower(auth.jwt() ->> 'email'));
$$;

-- 2) Perfiles: el nombre que ve el otro usuario.
create table if not exists perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null
);

-- 3) Ajustes compartidos (una sola fila, id = 'general').
create table if not exists ajustes (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_by uuid default auth.uid(),
  updated_at timestamptz default now()
);

-- 4) Tablas de datos. Todas tienen la misma forma: el contenido va en "data".
do $$
declare t text;
begin
  foreach t in array array['filamentos', 'productos', 'clientes', 'presupuestos', 'pedidos', 'movimientos', 'modelos', 'insumos'] loop
    execute format($f$
      create table if not exists %I (
        id uuid primary key default gen_random_uuid(),
        data jsonb not null default '{}'::jsonb,
        created_by uuid default auth.uid(),
        updated_by uuid default auth.uid(),
        created_at timestamptz default now(),
        updated_at timestamptz default now()
      )$f$, t);
  end loop;
end $$;

-- 5) Quién y cuándo editó, automático.
create or replace function marcar_edicion() returns trigger
language plpgsql as $$
begin
  new.updated_by := auth.uid();
  new.updated_at := now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['filamentos', 'productos', 'clientes', 'presupuestos', 'pedidos', 'movimientos', 'modelos', 'insumos', 'ajustes'] loop
    execute format('drop trigger if exists trg_edicion on %I', t);
    execute format('create trigger trg_edicion before update on %I for each row execute function marcar_edicion()', t);
  end loop;
end $$;

-- 6) Seguridad: nadie fuera de "miembros" puede leer ni escribir.
do $$
declare t text;
begin
  foreach t in array array['filamentos', 'productos', 'clientes', 'presupuestos', 'pedidos', 'movimientos', 'modelos', 'insumos', 'ajustes', 'perfiles'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists solo_miembros on %I', t);
    execute format('create policy solo_miembros on %I for all to authenticated using (es_miembro()) with check (es_miembro())', t);
  end loop;
end $$;
alter table miembros enable row level security;  -- sin políticas: no se lee desde la web

-- 7) Permisos para la página (por si el proyecto no los da solo).
--    Solo usuarios con sesión iniciada; igual las reglas de arriba filtran por "miembros".
grant usage on schema public to authenticated;
do $$
declare t text;
begin
  foreach t in array array['filamentos', 'productos', 'clientes', 'presupuestos', 'pedidos', 'movimientos', 'modelos', 'insumos', 'ajustes', 'perfiles'] loop
    execute format('grant select, insert, update, delete on %I to authenticated', t);
  end loop;
end $$;
grant execute on function es_miembro() to authenticated;
revoke all on miembros from anon, authenticated;

-- ═══════════════════════════════════════════════════════════
--  ÚLTIMO PASO (editá los emails y corré solo estas líneas):
-- ═══════════════════════════════════════════════════════════
-- insert into miembros (email) values
--   ('tu-email@ejemplo.com'),
--   ('email-de-tu-socia@ejemplo.com')
-- on conflict do nothing;
