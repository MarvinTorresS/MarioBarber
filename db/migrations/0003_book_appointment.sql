-- =============================================================================
-- 0003_book_appointment.sql
-- Funciones para el formulario de agendar:
--   1. book_appointment: guarda cliente + cita en una sola transacción.
--   2. search_customers: sugiere clientes ignorando mayúsculas y tildes.
--
-- Las dos son SECURITY INVOKER (el valor por defecto, aquí escrito para que se
-- note): corren con los permisos de quien las llama, así que RLS sigue
-- mandando. Aunque alguien envíe el p_barber_id de otro barbero, las políticas
-- "owner full access" no le dejan leer ni escribir nada suyo.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- book_appointment
-- Una función de Postgres se ejecuta COMPLETA dentro de una transacción: si el
-- insert de la cita falla (por ejemplo, porque choca con otra), el cliente
-- recién creado también se deshace. Todo o nada.
-- Devuelve el id de la cita. Si hay choque, lanza el error 23P01.
-- -----------------------------------------------------------------------------
create or replace function public.book_appointment(
  p_barber_id      uuid,
  p_service_id     uuid,
  p_starts_at      timestamptz,
  p_ends_at        timestamptz,
  p_price_crc      integer,
  p_source         text,
  p_customer_id    uuid default null,
  p_customer_name  text default null,
  p_customer_phone text default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_customer_id    uuid := p_customer_id;
  v_appointment_id uuid;
begin
  -- Sin cliente elegido: si ya existe uno con el MISMO teléfono y nombre, se
  -- reutiliza. Solo el teléfono no basta, porque una familia puede compartirlo.
  -- Sin teléfono no hay forma segura de saber si es la misma persona.
  if v_customer_id is null and p_customer_phone is not null then
    select c.id into v_customer_id
    from public.customers c
    where c.barber_id = p_barber_id
      and c.phone = p_customer_phone
      and lower(c.name) = lower(trim(p_customer_name))
    order by c.created_at
    limit 1;
  end if;

  if v_customer_id is null then
    insert into public.customers (barber_id, name, phone)
    values (p_barber_id, trim(p_customer_name), p_customer_phone)
    returning id into v_customer_id;
  end if;

  insert into public.appointments
    (barber_id, service_id, customer_id, starts_at, ends_at, price_crc, source)
  values
    (p_barber_id, p_service_id, v_customer_id, p_starts_at, p_ends_at,
     p_price_crc, p_source)
  returning id into v_appointment_id;

  return v_appointment_id;
end;
$$;


-- -----------------------------------------------------------------------------
-- search_customers
-- `translate` cambia letra por letra: á por a, é por e... Se aplica a los dos
-- lados de la comparación, así "andres" encuentra "Andrés" y al revés.
-- `position` busca el texto tal cual; con LIKE, un "%" escrito por el usuario
-- funcionaría como comodín.
-- -----------------------------------------------------------------------------
create or replace function public.search_customers(
  p_barber_id uuid,
  p_query     text,
  p_limit     integer default 4
)
returns table (id uuid, name text, phone text)
language sql
stable
security invoker
set search_path = ''
as $$
  with search as (
    select
      translate(lower(trim(p_query)), 'áéíóúüñ', 'aeiouun') as text_query,
      regexp_replace(p_query, '\D', '', 'g')                as digits
  ),
  candidates as (
    select
      c.id, c.name, c.phone,
      translate(lower(c.name), 'áéíóúüñ', 'aeiouun') as plain_name
    from public.customers c
    where c.barber_id = p_barber_id
  )
  select c.id, c.name, c.phone
  from candidates c, search s
  where (s.text_query <> '' and position(s.text_query in c.plain_name) > 0)
     or (length(s.digits) >= 3 and starts_with(c.phone, s.digits))
  -- Primero los nombres que EMPIEZAN con lo escrito.
  order by starts_with(c.plain_name, s.text_query) desc, c.plain_name, c.id
  limit least(greatest(p_limit, 1), 20);
$$;


-- -----------------------------------------------------------------------------
-- Permisos: Postgres deja que cualquiera (PUBLIC) ejecute una función nueva, y
-- Supabase además se lo da a `anon`. Lo quitamos y lo damos solo al barbero con
-- sesión.
-- -----------------------------------------------------------------------------
revoke execute on function public.book_appointment(
  uuid, uuid, timestamptz, timestamptz, integer, text, uuid, text, text
) from public, anon;
revoke execute on function public.search_customers(uuid, text, integer)
  from public, anon;

grant execute on function public.book_appointment(
  uuid, uuid, timestamptz, timestamptz, integer, text, uuid, text, text
) to authenticated;
grant execute on function public.search_customers(uuid, text, integer)
  to authenticated;
