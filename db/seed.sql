-- =============================================================================
-- seed.sql — datos iniciales para desarrollo.
-- Se ejecuta DESPUÉS de las migraciones. Usa un id fijo para el barbero, así
-- las demás filas pueden referenciarlo sin tener que buscarlo primero.
-- =============================================================================

-- Barbero principal.
-- auth_user_id queda NULL a propósito: se vincula después, cuando Mario cree
-- su cuenta en Supabase Auth (update barbers set auth_user_id = '<uuid>' ...).
-- Mientras esté en NULL, nadie puede administrar sus datos desde la app.
insert into barbers (id, name, timezone, auth_user_id)
values ('00000000-0000-4000-8000-000000000001', 'Mario', 'America/Costa_Rica', null);

-- Servicios con sus precios actuales en colones.
-- Son solo el punto de partida: Mario podrá cambiarlos desde el panel de
-- administración, y las citas ya creadas conservan el precio con que se hicieron.
insert into services (barber_id, name, duration_minutes, price_crc)
values
  ('00000000-0000-4000-8000-000000000001', 'Corte', 30, 5000),
  -- Dura 30 min igual que el corte; Mario puede editar la duración desde el panel.
  ('00000000-0000-4000-8000-000000000001', 'Corte y barba', 30, 5500);

-- Horario real, tomado de la nota de Mario: lunes (1) a sábado (6) de 09:00
-- a 19:30 (el último turno empieza a las 19:00), sin pausa de almuerzo.
-- El domingo no trabaja, por eso no tiene fila.
insert into working_hours (barber_id, weekday, start_time, end_time)
select '00000000-0000-4000-8000-000000000001', weekday, '09:00', '19:30'
from generate_series(1, 6) as weekday;
