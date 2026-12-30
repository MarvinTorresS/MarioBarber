/**
 * Formatos de fecha y dinero, siempre en hora de Costa Rica. Los usan el panel
 * de Mario y la reserva en línea.
 *
 * Son funciones puras (fáciles de probar) y viven en `ui` porque solo deciden
 * CÓMO se ve un dato, no reglas del negocio.
 */
import { BUSINESS_TIME_ZONE } from "@/features/booking/domain/booking-rules";
import { parseBusinessDate } from "@/features/booking/domain/business-time";

// Los `Intl.*Format` son caros de crear: se crean una vez y se reutilizan.
const timeFormat = new Intl.DateTimeFormat("es-CR", {
  timeZone: BUSINESS_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const dayFormat = new Intl.DateTimeFormat("es-CR", {
  timeZone: BUSINESS_TIME_ZONE,
  weekday: "long",
  day: "numeric",
  month: "long",
});

const hudDayFormat = new Intl.DateTimeFormat("es-CR", {
  timeZone: BUSINESS_TIME_ZONE,
  weekday: "short",
  day: "numeric",
});

const crcFormat = new Intl.NumberFormat("es-CR", {
  style: "currency",
  currency: "CRC",
  maximumFractionDigits: 0,
});

/** "09:00", "14:30" (24 h, igual que en la libreta de Mario). */
export function formatTime(instant: Date): string {
  return timeFormat.format(instant);
}

/** "Lunes 21 de diciembre". */
export function formatDayLabel(date: string): string {
  const day = parseBusinessDate(date);
  if (!day) return date;
  const label = dayFormat.format(day);
  // `Intl` devuelve "lunes, 21 de diciembre": quitamos la coma y ponemos mayúscula.
  const clean = label.replace(",", "");
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

/** "JUE 17": día corto en mayúsculas para el HUD. */
export function formatHudDay(date: string): string {
  const day = parseBusinessDate(date);
  if (!day) return date;
  // `Intl` puede devolver "jue, 17" o "jue. 17": dejamos solo letras, números y un espacio.
  return hudDayFormat
    .format(day)
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .toUpperCase();
}

/** "₡5000" con el separador de miles de Costa Rica. */
export function formatCrc(amount: number): string {
  return crcFormat.format(amount);
}

/** "88881111" → "8888 1111", como se dicta en Costa Rica. */
export function formatPhone(phone: string): string {
  return phone.replace(/^(\d{4})(\d{4})$/, "$1 $2");
}

/** Minutos entre dos instantes, redondeados. */
export function minutesBetween(start: Date, end: Date): number {
  return Math.round((end.getTime() - start.getTime()) / 60_000);
}

/** "ahora", "en 25 min", "en 1 h", "en 2 h 10 min". */
export function formatStartsIn(start: Date, now: Date): string {
  const minutes = minutesBetween(now, start);
  if (minutes <= 0) return "ahora";
  if (minutes < 60) return `en ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `en ${hours} h` : `en ${hours} h ${rest} min`;
}
