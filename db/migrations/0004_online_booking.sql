-- =============================================================================
-- 0004_online_booking.sql
-- Lo que necesita la reserva en línea:
--   1. Cerrar un hueco: una cuenta cualquiera podía crearse como barbero.
--   2. push_subscriptions: a qué teléfonos avisar cuando entra una cita.
--   3. Permisos mínimos para el servidor (rol service_role).
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. barbers: nadie crea ni borra barberos desde la app
-- La política "owner full access" dejaba que cualquier cuenta con sesión
-- insertara una fila en `barbers` a su nombre. No vería los datos de Mario, pero
-- sí quedaría como "barbero". Los barberos se crean a mano en el SQL Editor, así
-- que se quita el permiso completo en vez de complicar la política.
-- -----------------------------------------------------------------------------
revoke insert, delete on table public.barbers from authenticated;


-- -----------------------------------------------------------------------------
-- 2. push_subscriptions
-- Cuando Mario toca "Activar avisos", su navegador entrega una "dirección"
-- (endpoint) y dos claves para cifrar el mensaje. Hay una fila por teléfono o
-- computadora, por eso es una tabla y no una columna en `barbers`.
-- -----------------------------------------------------------------------------
create table public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  barber_id  uuid not null references public.barbers (id) on delete cascade,
  -- Único: si el mismo teléfono se vuelve a registrar, se actualiza su fila y
  -- Mario no recibe el mismo aviso dos veces.
  endpoint   text not null unique
             check (endpoint ~ '^https://' and char_length(endpoint) <= 2048),
  p256dh     text not null check (char_length(p256dh) between 1 and 256),
  auth       text not null check (char_length(auth) between 1 and 256),
  created_at timestamptz not null default now()
);

create index push_subscriptions_barber_id_idx
  on public.push_subscriptions (barber_id);

alter table public.push_subscriptions enable row level security;

create policy "push_subscriptions: owner full access"
  on public.push_subscriptions for all
  to authenticated
  using (public.is_barber_owner(barber_id))
  with check (public.is_barber_owner(barber_id));

grant select, insert, update, delete on table public.push_subscriptions
  to authenticated;


-- -----------------------------------------------------------------------------
-- 3. service_role: el servidor, cuando atiende a un cliente sin cuenta
-- Con la clave secreta, el servidor entra como `service_role`, que se SALTA la
-- RLS. Pero los GRANT sí le aplican, y aquí se le da solo lo que la reserva en
-- línea usa: leer la agenda, y crear clientes y citas.
--
-- ¿Por qué no abrirle las tablas a `anon`? La clave pública está a la vista en
-- el navegador: cualquiera podría leer los teléfonos o guardar citas sin pasar
-- por las reglas (horario, aviso mínimo, topes) que se revisan en el servidor.
-- -----------------------------------------------------------------------------
grant select on table
  public.services,
  public.working_hours,
  public.time_blocks,
  public.customers,
  public.appointments
to service_role;

grant insert on table public.customers, public.appointments to service_role;

-- Leer a quién avisar y borrar los teléfonos que ya no existen.
grant select, delete on table public.push_subscriptions to service_role;

grant execute on function public.book_appointment(
  uuid, uuid, timestamptz, timestamptz, integer, text, uuid, text, text
) to service_role;
