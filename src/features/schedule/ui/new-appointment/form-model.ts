/**
 * Traduce la disponibilidad del dominio a lo que el formulario dibuja.
 *
 * El formulario corre en el navegador. Le mandamos textos ya formateados (no
 * `Date`), así la hora siempre es la de Costa Rica, aunque el teléfono esté en
 * otra zona horaria, y no hay diferencias entre servidor y navegador.
 */
import type { DayAvailability } from "@/features/booking/application/get-day-availability";

import { formatCrc, formatTime } from "../format";

export type SlotOption = {
  /** Instante ISO: es el valor que se envía. */
  startsAt: string;
  /** "10:30" */
  label: string;
  period: "morning" | "afternoon";
};

export type ServiceOption = {
  id: string;
  name: string;
  durationMinutes: number;
  priceLabel: string;
  slots: SlotOption[];
};

export function toServiceOptions(day: DayAvailability): ServiceOption[] {
  return day.services.map(({ service, slots }) => ({
    id: service.id,
    name: service.name,
    durationMinutes: service.durationMinutes,
    priceLabel: formatCrc(service.priceCrc),
    slots: slots.map((start) => {
      const label = formatTime(start);
      return {
        startsAt: start.toISOString(),
        label,
        // "09:30" y "12:00" tienen siempre dos dígitos: se comparan como texto.
        period: label < "12:00" ? "morning" : "afternoon",
      };
    }),
  }));
}
