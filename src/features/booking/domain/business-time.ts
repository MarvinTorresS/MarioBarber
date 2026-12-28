import { TZDate } from "@date-fns/tz";
import { addDays, format } from "date-fns";

import { BUSINESS_TIME_ZONE } from "./booking-rules";
import type { TimeRange } from "./types";

/**
 * Utilidades de fecha en la zona horaria de la barbería (Costa Rica).
 *
 * ¿Por qué un archivo aparte? Antes estas funciones vivían escondidas dentro
 * de `slots.ts`. La agenda del día también las necesita, y copiarlas sería
 * duplicar una regla delicada (las zonas horarias son una fuente clásica de
 * errores). Con un solo lugar, si algo cambia se arregla una vez.
 *
 * Convención: un "día de negocio" se escribe como texto "YYYY-MM-DD" (por
 * ejemplo "2026-12-17") y siempre se entiende en el calendario de Costa Rica,
 * nunca en el del servidor (que en producción suele estar en UTC).
 */

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Convierte "YYYY-MM-DD" en la medianoche de ese día en Costa Rica.
 * Devuelve `null` si el texto no es una fecha real (por ejemplo "2026-02-30").
 */
export function parseBusinessDate(date: string): TZDate | null {
  const match = DATE_PATTERN.exec(date);
  if (!match) return null;
  const [year, month, dayOfMonth] = match.slice(1).map(Number);
  // En JavaScript los meses van de 0 a 11, por eso `month - 1`.
  const result = new TZDate(year, month - 1, dayOfMonth, BUSINESS_TIME_ZONE);
  // Si la fecha no existe, JavaScript la "desborda" al mes siguiente; lo detectamos así.
  if (result.getMonth() !== month - 1 || result.getDate() !== dayOfMonth)
    return null;
  return result;
}

/** ¿Es un "YYYY-MM-DD" que existe en el calendario? */
export function isValidBusinessDate(date: string): boolean {
  return parseBusinessDate(date) !== null;
}

/**
 * Construye el instante de una hora local ("09:00") en el mismo día de
 * Costa Rica que `day`. Acepta también "HH:mm:ss", que es como PostgreSQL
 * devuelve las columnas de tipo `time`.
 */
export function businessTimeOnDay(day: TZDate, time: string): TZDate {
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

/** ¿Qué día es en Costa Rica en este instante? Devuelve "YYYY-MM-DD". */
export function toBusinessDate(instant: Date): string {
  // `format` lee año/mes/día con los getters de TZDate, o sea, en hora de CR.
  return format(
    new TZDate(instant.getTime(), BUSINESS_TIME_ZONE),
    "yyyy-MM-dd",
  );
}

/**
 * Suma (o resta, con números negativos) días de calendario a un día de negocio.
 * Devuelve `null` si `date` no es válida.
 */
export function addBusinessDays(date: string, days: number): string | null {
  const day = parseBusinessDate(date);
  if (!day) return null;
  return format(addDays(day, days), "yyyy-MM-dd");
}

/**
 * El día completo como intervalo semiabierto [00:00, 00:00 del día siguiente)
 * en hora de Costa Rica. Sirve para pedirle a la base "todo lo de este día".
 */
export function businessDayRange(date: string): TimeRange | null {
  const day = parseBusinessDate(date);
  if (!day) return null;
  return {
    start: new Date(day.getTime()),
    end: new Date(addDays(day, 1).getTime()),
  };
}
