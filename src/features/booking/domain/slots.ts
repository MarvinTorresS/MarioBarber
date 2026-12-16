import { TZDate } from "@date-fns/tz";
import { addDays, addMinutes } from "date-fns";

import {
  ACTIVE_STATUSES,
  BOOKING_WINDOW_DAYS,
  BUSINESS_TIME_ZONE,
  MIN_NOTICE_MINUTES,
  SLOT_STEP_MINUTES,
} from "./booking-rules";
import type {
  ExistingAppointment,
  TimeBlock,
  TimeRange,
  WorkingHours,
} from "./types";

/**
 * Cálculo de turnos disponibles.
 *
 * Todas las funciones de este archivo son PURAS: con los mismos datos de
 * entrada devuelven siempre lo mismo, no leen la base de datos y no llaman a
 * `new Date()` para saber "qué hora es". La hora actual entra como parámetro
 * (`now`). Gracias a eso los tests pueden fijar `now` y dar siempre el mismo
 * resultado, sin importar el día en que se ejecuten.
 *
 * Sobre fechas y zonas horarias: un `Date` de JavaScript es un instante
 * absoluto (internamente, milisegundos desde 1970 en UTC). El horario de Mario
 * ("de 09:00 a 19:30") está en hora de Costa Rica, así que para convertir esas
 * horas locales en instantes usamos `TZDate`, que interpreta año/mes/día/hora
 * en la zona que le indiquemos, sin depender de la zona del servidor (que en
 * producción normalmente es UTC).
 */

/**
 * ¿Se solapan dos intervalos semiabiertos [start, end)?
 *
 * Se solapan si cada uno empieza antes de que el otro termine. Usamos `<`
 * estricto para que los bordes que solo se tocan (10:00-10:30 y 10:30-11:00)
 * NO cuenten como choque: una cita puede empezar justo cuando termina otra.
 */
export function rangesOverlap(a: TimeRange, b: TimeRange): boolean {
  return (
    a.start.getTime() < b.end.getTime() && b.start.getTime() < a.end.getTime()
  );
}

type SlotCheckInput = {
  slot: TimeRange;
  workingHours: readonly WorkingHours[];
  blocks: readonly TimeBlock[];
  appointments: readonly ExistingAppointment[];
  now: Date;
};

/**
 * ¿Se puede reservar exactamente este intervalo?
 *
 * Se usa al generar la lista de turnos y también servirá para volver a
 * validar en el servidor justo antes de guardar una cita: nunca hay que
 * confiar en que el turno que el cliente eligió en pantalla sigue libre.
 */
export function isSlotAvailable({
  slot,
  workingHours,
  blocks,
  appointments,
  now,
}: SlotCheckInput): boolean {
  // Un intervalo vacío o al revés no es un turno válido.
  if (slot.end.getTime() <= slot.start.getTime()) return false;

  // Aviso mínimo: el turno debe empezar al menos MIN_NOTICE_MINUTES después de ahora.
  if (slot.start.getTime() < addMinutes(now, MIN_NOTICE_MINUTES).getTime())
    return false;

  // Ventana de reserva: no se aceptan turnos más allá de BOOKING_WINDOW_DAYS días.
  // Se suma en la zona de la barbería para que "30 días" sean días de calendario de CR.
  const windowEnd = addDays(
    new TZDate(now.getTime(), BUSINESS_TIME_ZONE),
    BOOKING_WINDOW_DAYS,
  );
  if (slot.start.getTime() > windowEnd.getTime()) return false;

  // El turno tiene que caber completo dentro del horario de ese día (hora de CR).
  const localStart = new TZDate(slot.start.getTime(), BUSINESS_TIME_ZONE);
  const hours = workingHours.find((wh) => wh.weekday === localStart.getDay());
  if (!hours) return false;
  const opening = localTimeOnDay(localStart, hours.startTime);
  const closing = localTimeOnDay(localStart, hours.endTime);
  if (
    slot.start.getTime() < opening.getTime() ||
    slot.end.getTime() > closing.getTime()
  ) {
    return false;
  }

  // No puede chocar con un bloqueo (almuerzo, vacaciones...).
  const hitsBlock = blocks.some((block) =>
    rangesOverlap(slot, { start: block.startsAt, end: block.endsAt }),
  );
  if (hitsBlock) return false;

  // Solo chocan las citas activas: una cancelada o un no_show liberan el espacio.
  const hitsAppointment = appointments.some(
    (appt) =>
      ACTIVE_STATUSES.includes(appt.status) &&
      rangesOverlap(slot, { start: appt.startsAt, end: appt.endsAt }),
  );
  return !hitsAppointment;
}

type GenerateSlotsInput = {
  /** Día a consultar, en el calendario de Costa Rica, con formato "YYYY-MM-DD". */
  date: string;
  serviceDurationMinutes: number;
  workingHours: readonly WorkingHours[];
  blocks: readonly TimeBlock[];
  appointments: readonly ExistingAppointment[];
  now: Date;
};

/**
 * Devuelve los posibles inicios de turno de un día, cada SLOT_STEP_MINUTES.
 *
 * Los resultados son `Date` normales (instantes en UTC); la interfaz se
 * encargará de mostrarlos en hora de Costa Rica. Si el día no tiene horario,
 * la fecha es inválida o el servicio no tiene duración, devuelve `[]`.
 */
export function generateAvailableSlots({
  date,
  serviceDurationMinutes,
  workingHours,
  blocks,
  appointments,
  now,
}: GenerateSlotsInput): Date[] {
  const day = parseLocalDate(date);
  if (!day || serviceDurationMinutes <= 0) return [];

  const hours = workingHours.find((wh) => wh.weekday === day.getDay());
  if (!hours) return [];

  const opening = localTimeOnDay(day, hours.startTime);
  const closing = localTimeOnDay(day, hours.endTime);

  const slots: Date[] = [];
  // Recorremos el día cada SLOT_STEP_MINUTES minutos. La condición del ciclo ya evita
  // que el servicio termine después del cierre (inicio + duración <= cierre).
  for (
    let start: Date = opening;
    addMinutes(start, serviceDurationMinutes).getTime() <= closing.getTime();
    start = addMinutes(start, SLOT_STEP_MINUTES)
  ) {
    const slot = { start, end: addMinutes(start, serviceDurationMinutes) };
    if (isSlotAvailable({ slot, workingHours, blocks, appointments, now })) {
      // Convertimos a un Date "normal" para no filtrar TZDate fuera del dominio.
      slots.push(new Date(start.getTime()));
    }
  }
  return slots;
}

/**
 * Convierte "YYYY-MM-DD" en la medianoche de ese día en Costa Rica.
 * Devuelve `null` si el texto no es una fecha real (por ejemplo "2026-02-30").
 */
function parseLocalDate(date: string): TZDate | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return null;
  const [year, month, dayOfMonth] = match.slice(1).map(Number);
  // En JavaScript los meses van de 0 a 11, por eso `month - 1`.
  const result = new TZDate(year, month - 1, dayOfMonth, BUSINESS_TIME_ZONE);
  // Si la fecha no existe, JavaScript la "desborda" al mes siguiente; lo detectamos así.
  if (result.getMonth() !== month - 1 || result.getDate() !== dayOfMonth)
    return null;
  return result;
}

/**
 * Construye el instante de una hora local ("09:00") en el mismo día de
 * Costa Rica que `day`. Acepta también "HH:mm:ss", que es como PostgreSQL
 * devuelve las columnas de tipo `time`.
 */
function localTimeOnDay(day: TZDate, time: string): TZDate {
  const [hours, minutes] = time.split(":").map(Number);
  return new TZDate(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    hours,
    minutes,
    BUSINESS_TIME_ZONE,
  );
}
