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
 * Política de reserva: CUÁNDO se permite agendar según quién lo hace.
 *
 * El horario, los bloqueos y los choques son iguales para todos. Lo que cambia
 * es el aviso mínimo y la ventana: a un cliente por internet le pedimos una
 * hora de aviso, pero Mario tiene que poder anotar a quien acaba de entrar.
 * Pasar la política como dato evita llenar `slots.ts` de `if (esMario)`.
 */
export type BookingPolicy = {
  /**
   * Minutos de aviso antes de que empiece el turno. Un número NEGATIVO permite
   * turnos que ya empezaron (-30 = empezó hace 30 minutos o menos).
   */
  minNoticeMinutes: number;
  /** Días hacia adelante que se pueden reservar; `null` = sin límite. */
  windowDays: number | null;
};

/** Reserva del cliente por internet (paso 4 del proyecto). */
export const ONLINE_BOOKING_POLICY: BookingPolicy = {
  minNoticeMinutes: MIN_NOTICE_MINUTES,
  windowDays: BOOKING_WINDOW_DAYS,
};

/**
 * Topes de la reserva en línea. La página es pública y no pide cuenta, así que
 * sin topes una sola persona (o un programa) podría llenar la agenda.
 */
export const ONLINE_BOOKING_LIMITS = {
  /** Citas pendientes por teléfono. Son 3 porque una familia puede compartirlo. */
  maxUpcomingPerPhone: 3,
  /** Reservas en línea de TODOS los clientes en una hora. */
  maxPerHour: 30,
} as const;

/** Cita que anota Mario: también el turno en curso, y sin límite de días. */
export const ADMIN_BOOKING_POLICY: BookingPolicy = {
  minNoticeMinutes: -SLOT_STEP_MINUTES,
  windowDays: null,
};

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
