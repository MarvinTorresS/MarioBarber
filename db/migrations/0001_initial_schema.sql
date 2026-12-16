-- =============================================================================
-- 0001_initial_schema.sql
-- Esquema inicial de MarioBarber (PostgreSQL / Supabase).
--
-- Idea general: la base de datos es la ÚLTIMA línea de defensa. Aunque el
-- código de la aplicación valide todo, aquí repetimos las reglas críticas con
-- CHECK y EXCLUDE, para que ni un error de programación ni dos personas
-- reservando al mismo segundo puedan dejar datos inválidos o citas que chocan.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- Extensiones
-- btree_gist permite combinar en un mismo índice GiST una igualdad normal
-- (barber_id WITH =) con un solapamiento de rangos (tstzrange WITH &&).
-- Sin ella no se puede escribir la restricción anti-choques de `appointments`.
-- -----------------------------------------------------------------------------
create extension if not exists btree_gist;


-- -----------------------------------------------------------------------------
-- barbers: quién atiende. Hoy solo Mario, pero modelarlo como tabla permite
-- agregar otro barbero más adelante sin rehacer el esquema.
-- auth_user_id enlaza con el usuario de Supabase Auth con el que inicia sesión.
-- -----------------------------------------------------------------------------
create table barbers (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(trim(name)) between 1 and 60),
  timezone     text not null default 'America/Costa_Rica',
  auth_user_id uuid unique references auth.users (id) on delete set null,
  created_at   timestamptz not null default now()
);


-- -----------------------------------------------------------------------------
-- services: lo que se ofrece (Corte, Corte y barba...).
-- El precio se guarda en colones como ENTERO para evitar errores de redondeo.
-- El barbero lo podrá editar desde su panel; por eso las citas guardan su
-- propia copia del precio (ver appointments.price_crc).
-- -----------------------------------------------------------------------------
create table services (
  id               uuid primary key default gen_random_uuid(),
  barber_id        uuid not null references barbers (id) on delete cascade,
  name             text not null check (char_length(trim(name)) between 1 and 60),
  duration_minutes integer not null check (duration_minutes > 0),
  price_crc        integer not null check (price_crc >= 0),
  -- Desactivar en lugar de borrar: las citas viejas siguen apuntando al servicio.
  is_active        boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  -- (id, barber_id) ya es único porque id lo es, pero declararlo permite que
  -- appointments apunte a ESTE par con una llave foránea compuesta y así la
  -- base garantiza que el barbero de la cita sea el mismo del servicio.
  constraint services_id_barber_unique unique (id, barber_id),
  -- Un mismo barbero no puede tener dos servicios con el mismo nombre
  -- (evita dos "Corte" con precios distintos y confusión al reservar).
  constraint services_unique_name_per_barber unique (barber_id, name)
);


-- -----------------------------------------------------------------------------
-- working_hours: horario semanal en hora LOCAL del barbero.
-- weekday sigue la convención de JavaScript: 0 = domingo ... 6 = sábado.
-- Un día sin fila significa "cerrado". unique(barber_id, weekday) impide tener
-- dos horarios distintos para el mismo día (un solo tramo por día, por ahora;
-- los descansos como el almuerzo se manejan con time_blocks).
-- -----------------------------------------------------------------------------
create table working_hours (
  id         uuid primary key default gen_random_uuid(),
  barber_id  uuid not null references barbers (id) on delete cascade,
  weekday    smallint not null check (weekday between 0 and 6),
  start_time time not null,
  end_time   time not null,
  constraint working_hours_valid_range check (start_time < end_time),
  constraint working_hours_one_per_day unique (barber_id, weekday)
);


-- -----------------------------------------------------------------------------
-- time_blocks: bloqueos puntuales (almuerzo, vacaciones, una diligencia).
-- Se guardan como instantes (timestamptz) porque son fechas concretas.
-- -----------------------------------------------------------------------------
create table time_blocks (
  id         uuid primary key default gen_random_uuid(),
  barber_id  uuid not null references barbers (id) on delete cascade,
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  reason     text check (reason is null or char_length(reason) <= 120),
  created_at timestamptz not null default now(),
  constraint time_blocks_valid_range check (ends_at > starts_at)
);


-- -----------------------------------------------------------------------------
-- customers: los clientes de cada barbero.
-- Antes el nombre y el teléfono se copiaban en cada cita; tenerlos en su propia
-- tabla evita repetirlos, permite corregirlos en un solo lugar y le da a Mario
-- el historial de cada cliente.
--  * phone es opcional: Mario puede anotar a alguien que llegó sin pedirle el
--    número; la aplicación lo exige cuando la reserva es 'online'.
--  * phone NO es único a propósito: una familia puede compartir el mismo
--    número (la mamá reserva para ella y para sus hijos), y cada uno es un
--    cliente distinto con su propio nombre.
--  * customers_id_barber_unique existe para la llave foránea compuesta de
--    appointments (igual que en services).
-- -----------------------------------------------------------------------------
create table customers (
  id         uuid primary key default gen_random_uuid(),
  barber_id  uuid not null references barbers (id) on delete cascade,
  name       text not null check (char_length(trim(name)) between 2 and 60),
  phone      text check (phone is null or phone ~ '^[0-9]{8}$'),
  notes      text check (notes is null or char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint customers_id_barber_unique unique (id, barber_id)
);


-- -----------------------------------------------------------------------------
-- appointments: las citas.
--  * customer_id: el cliente de la cita (sus datos viven en customers).
--  * price_crc: COPIA del precio del servicio al momento de reservar. Si Mario
--    sube el precio mañana, las citas ya hechas conservan el precio acordado
--    y los reportes de lo cobrado no cambian hacia atrás.
--  * source: 'admin' (la anotó Mario) u 'online' (la hizo el cliente).
--  * on delete restrict en servicio y cliente: no se puede borrar un servicio
--    o un cliente con citas; el servicio se desactiva (is_active = false).
--  * barber_id parece repetido, porque ya se sabe por el servicio y por el
--    cliente. Se queda porque la restricción anti-choques (EXCLUDE) necesita
--    el barbero en la MISMA fila. Para que no pueda contradecirse, las llaves
--    foráneas son compuestas: (service_id, barber_id) y (customer_id,
--    barber_id) deben existir tal cual en services y customers. Así la base
--    garantiza que coincidan (3FN) sin perder la regla anti-choques.
-- -----------------------------------------------------------------------------
create table appointments (
  id             uuid primary key default gen_random_uuid(),
  barber_id      uuid not null references barbers (id) on delete cascade,
  service_id     uuid not null,
  customer_id    uuid not null,
  starts_at      timestamptz not null,
  ends_at        timestamptz not null,
  price_crc      integer not null check (price_crc >= 0),
  status         text not null default 'confirmed'
                 check (status in ('confirmed', 'completed', 'cancelled', 'no_show')),
  source         text not null default 'admin' check (source in ('admin', 'online')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint appointments_valid_range check (ends_at > starts_at),
  constraint appointments_service_same_barber
    foreign key (service_id, barber_id) references services (id, barber_id)
    on delete restrict,
  constraint appointments_customer_same_barber
    foreign key (customer_id, barber_id) references customers (id, barber_id)
    on delete restrict,
  -- La regla de oro: para un mismo barbero, dos citas ACTIVAS no pueden
  -- solaparse. tstzrange(a, b) es por defecto semiabierto [a, b), igual que en
  -- el código, así que 10:00-10:30 y 10:30-11:00 sí se permiten.
  -- Las canceladas y no_show quedan fuera (WHERE) y no bloquean el espacio.
  -- Esto lo garantiza la base aunque dos clientes reserven al mismo tiempo.
  constraint appointments_no_overlap exclude using gist (
    barber_id with =,
    tstzrange(starts_at, ends_at) with &&
  ) where (status in ('confirmed', 'completed'))
);


-- -----------------------------------------------------------------------------
-- Índices
-- La consulta más frecuente es "citas de este barbero en este rango de
-- fechas" (agenda del día, cálculo de turnos), por eso (barber_id, starts_at).
-- Las llaves foráneas sin índice hacen lentos los JOIN y los borrados en
-- cascada, así que también se indexan.
-- -----------------------------------------------------------------------------
create index appointments_barber_starts_at_idx on appointments (barber_id, starts_at);
create index appointments_service_id_idx on appointments (service_id);
create index appointments_customer_id_idx on appointments (customer_id);
create index services_barber_id_idx on services (barber_id);
-- Autocompletado de Mario al anotar una cita: buscar por teléfono o por nombre
-- sin importar mayúsculas (lower(name)).
create index customers_barber_phone_idx on customers (barber_id, phone);
create index customers_barber_lower_name_idx on customers (barber_id, lower(name));
create index time_blocks_barber_starts_at_idx on time_blocks (barber_id, starts_at);


-- -----------------------------------------------------------------------------
-- updated_at automático: cada vez que se modifica una fila de services,
-- customers o appointments, el trigger pone la hora actual, sin depender del
-- código.
-- -----------------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger services_set_updated_at
  before update on services
  for each row execute function set_updated_at();

create trigger customers_set_updated_at
  before update on customers
  for each row execute function set_updated_at();

create trigger appointments_set_updated_at
  before update on appointments
  for each row execute function set_updated_at();


-- -----------------------------------------------------------------------------
-- Row Level Security (RLS)
-- En Supabase el navegador habla directo con la base usando la clave pública
-- (rol `anon`) o la sesión del barbero (rol `authenticated`). RLS decide fila
-- por fila qué puede ver o cambiar cada uno. Con RLS activo y sin políticas,
-- NADIE (salvo el service_role del servidor) puede leer ni escribir nada:
-- partimos de "todo cerrado" y abrimos solo lo necesario.
-- -----------------------------------------------------------------------------
alter table barbers       enable row level security;
alter table services      enable row level security;
alter table working_hours enable row level security;
alter table time_blocks   enable row level security;
alter table customers     enable row level security;
alter table appointments  enable row level security;

-- Función auxiliar: ¿el usuario con sesión es el dueño de este barber_id?
-- security definer + search_path vacío: se ejecuta con permisos del dueño de
-- la función para poder leer `barbers` sin caer en recursión de RLS, y el
-- search_path vacío evita que alguien la engañe creando tablas con el mismo
-- nombre en otro esquema. `(select auth.uid())` se evalúa una sola vez por
-- consulta en lugar de una vez por fila (recomendación de Supabase).
create or replace function is_barber_owner(target_barber_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.barbers b
    where b.id = target_barber_id
      and b.auth_user_id = (select auth.uid())
  );
$$;

-- barbers: el barbero solo ve y edita su propio perfil.
create policy "barbers: owner full access"
  on barbers for all
  to authenticated
  using (auth_user_id = (select auth.uid()))
  with check (auth_user_id = (select auth.uid()));

-- services: el público (anon) solo puede LEER los servicios activos, para
-- mostrarlos en la página de reservas. No ve los inactivos ni puede escribir.
create policy "services: public reads active"
  on services for select
  to anon
  using (is_active);

-- services: el barbero hace todo sobre sus servicios (incluido cambiar precios).
create policy "services: owner full access"
  on services for all
  to authenticated
  using (is_barber_owner(barber_id))
  with check (is_barber_owner(barber_id));

-- working_hours, time_blocks, customers y appointments: solo el barbero dueño.
-- El público NO lee estas tablas directamente: los turnos libres se calcularán
-- en el servidor y se devolverán solo las horas disponibles, sin exponer
-- nombres ni teléfonos de otros clientes.
create policy "working_hours: owner full access"
  on working_hours for all
  to authenticated
  using (is_barber_owner(barber_id))
  with check (is_barber_owner(barber_id));

create policy "time_blocks: owner full access"
  on time_blocks for all
  to authenticated
  using (is_barber_owner(barber_id))
  with check (is_barber_owner(barber_id));

-- customers: datos personales (nombre, teléfono, notas). El público (anon) no
-- tiene política, así que no puede leer ni escribir esta tabla; las reservas
-- online crean o buscan al cliente desde el servidor.
create policy "customers: owner full access"
  on customers for all
  to authenticated
  using (is_barber_owner(barber_id))
  with check (is_barber_owner(barber_id));

create policy "appointments: owner full access"
  on appointments for all
  to authenticated
  using (is_barber_owner(barber_id))
  with check (is_barber_owner(barber_id));
