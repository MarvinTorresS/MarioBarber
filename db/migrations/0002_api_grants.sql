-- =============================================================================
-- 0002_api_grants.sql
-- Permisos de tabla (GRANT) para los roles que usa la API de Supabase.
--
-- ¿Por qué hace falta si ya hay RLS? En PostgreSQL hay DOS puertas y una
-- consulta tiene que pasar ambas:
--   1. GRANT: ¿este rol puede tocar la tabla en general? (nivel tabla)
--   2. RLS:   de esa tabla, ¿qué filas puede ver o cambiar? (nivel fila)
-- La migración 0001 definió la puerta 2, pero en este proyecto de Supabase las
-- tablas nuevas no reciben permisos automáticos para `anon` y `authenticated`,
-- así que la puerta 1 estaba cerrada: la app recibía
-- "permission denied for table services" (código 42501).
--
-- Damos solo lo que las políticas RLS ya contemplan; RLS sigue filtrando.
-- =============================================================================

-- Visitantes sin sesión: solo leer servicios. La política
-- "services: public reads active" limita la lectura a los activos.
grant select on table public.services to anon;

-- Barbero con sesión: las políticas "owner full access" ya existen para estas
-- tablas, pero sin GRANT nunca llegarían a aplicarse. RLS se encarga de que
-- cada barbero solo vea y cambie sus propios datos.
grant select, insert, update, delete on table
  public.barbers,
  public.services,
  public.working_hours,
  public.time_blocks,
  public.customers,
  public.appointments
to authenticated;
