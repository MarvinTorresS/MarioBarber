import type { AppointmentStatus } from "./types";

/**
 * Reglas de configuración del agendamiento.
 *
 * Están juntas en un solo archivo para que cambiar una política del negocio
 * (por ejemplo, pedir 2 horas de aviso en vez de 1) sea editar un número aquí,
 * y no buscar "60" repartido por todo el código.
 */

/**
 * Cada cuántos minutos se ofrece un turno (09:00, 09:30, 10:00...).
 * Coincide con la forma en que Mario organiza su agenda: en bloques de 30 minutos.
 */
export const SLOT_STEP_MINUTES = 30;

/** Aviso mínimo: no se puede reservar un turno que empieza en menos de 60 min. */
export const MIN_NOTICE_MINUTES = 60;

/** Ventana de reserva: solo se puede reservar hasta 30 días hacia adelante. */
export const BOOKING_WINDOW_DAYS = 30;

/**
 * Zona horaria de la barbería. Costa Rica es UTC-6 todo el año (no usa horario
 * de verano), pero igual usamos el nombre IANA para no "quemar" el -6 en el código.
 */
export const BUSINESS_TIME_ZONE = "America/Costa_Rica";

/**
 * Estados que OCUPAN la agenda. Una cita cancelada o en la que el cliente no
 * llegó (no_show) ya no bloquea ese espacio. La base de datos usa esta misma
 * lista en su restricción anti-choques, así que deben mantenerse iguales.
 */
export const ACTIVE_STATUSES: readonly AppointmentStatus[] = [
  "confirmed",
  "completed",
];
