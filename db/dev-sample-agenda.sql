-- =============================================================================
-- dev-sample-agenda.sql — SOLO PARA DESARROLLO. No es una migración.
-- Crea unos clientes, citas y un almuerzo para HOY (hora de Costa Rica), para
-- ver la agenda con datos. Se puede correr varias veces (cada vez agrega
-- clientes nuevos; las citas que choquen las rechaza la regla anti-choques).
-- Ejecútalo en el SQL Editor del proyecto de Supabase de desarrollo.
-- =============================================================================
do $$
declare
  v_barber uuid := '00000000-0000-4000-8000-000000000001';
  v_tz     text := 'America/Costa_Rica';
  -- "Hoy" según el reloj de Costa Rica, no el del servidor (UTC).
  v_day    date := (now() at time zone 'America/Costa_Rica')::date;
  v_corte  uuid;
  v_barba  uuid;
  c1 uuid; c2 uuid; c3 uuid; c4 uuid;
begin
  select id into v_corte from services where barber_id = v_barber and name = 'Corte';
  select id into v_barba from services where barber_id = v_barber and name = 'Corte y barba';

  insert into customers (barber_id, name, phone) values (v_barber, 'Carlos Pérez', '88881111') returning id into c1;
  insert into customers (barber_id, name, phone) values (v_barber, 'Luis Mora', '88882222') returning id into c2;
  insert into customers (barber_id, name, phone) values (v_barber, 'Andrés Solís', null) returning id into c3;
  insert into customers (barber_id, name, phone) values (v_barber, 'Diego Rojas', '88884444') returning id into c4;

  -- (fecha + hora) da un timestamp SIN zona; "at time zone" lo interpreta
  -- como hora de Costa Rica y lo convierte al instante correcto (timestamptz).
  insert into appointments (barber_id, service_id, customer_id, starts_at, ends_at, price_crc, status)
  values
    (v_barber, v_corte, c1, (v_day + time '09:00') at time zone v_tz, (v_day + time '09:30') at time zone v_tz, 5000, 'completed'),
    (v_barber, v_barba, c2, (v_day + time '10:00') at time zone v_tz, (v_day + time '11:00') at time zone v_tz, 5500, 'confirmed'),
    (v_barber, v_corte, c3, (v_day + time '15:30') at time zone v_tz, (v_day + time '16:00') at time zone v_tz, 5000, 'confirmed'),
    (v_barber, v_corte, c4, (v_day + time '18:00') at time zone v_tz, (v_day + time '18:30') at time zone v_tz, 5000, 'confirmed');

  insert into time_blocks (barber_id, starts_at, ends_at, reason)
  values (v_barber, (v_day + time '13:00') at time zone v_tz, (v_day + time '14:00') at time zone v_tz, 'Almuerzo');
end $$;
