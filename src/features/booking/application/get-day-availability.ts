/**
 * Caso de uso: qué turnos libres hay un día, para CADA servicio.
 *
 * Se calcula por servicio porque la duración importa: si solo queda media hora
 * entre dos citas, un corte de 30 min cabe y un servicio de 60 min no. Con
 * todo calculado de una vez, cambiar de servicio en pantalla es instantáneo.
 */
import type { BookingPolicy } from "../domain/booking-rules";
import {
  addBusinessDays,
  businessDayRange,
  parseBusinessDate,
} from "../domain/business-time";
import { generateAvailableSlots } from "../domain/slots";
import type { Service } from "../domain/types";
import { listActiveServices } from "./list-active-services";
import type { AvailabilityRepository, ServiceRepository } from "./ports";

export type DayAvailability = {
  /** Día consultado, "YYYY-MM-DD" en Costa Rica. */
  date: string;
  /** `false` si ese día no hay horario (el domingo, por ejemplo). */
  isOpen: boolean;
  services: { service: Service; slots: Date[] }[];
};

type Dependencies = {
  services: ServiceRepository;
  availability: AvailabilityRepository;
};

export async function getDayAvailability(
  deps: Dependencies,
  { date, now, policy }: { date: string; now: Date; policy: BookingPolicy },
): Promise<DayAvailability | null> {
  const day = parseBusinessDate(date);
  const range = businessDayRange(date);
  if (!day || !range) return null;

  const [services, workingHours, appointments, blocks] = await Promise.all([
    listActiveServices(deps.services),
    deps.availability.listWorkingHours(),
    deps.availability.listAppointments(range),
    deps.availability.listBlocks(range),
  ]);

  return {
    date,
    isOpen: workingHours.some((hours) => hours.weekday === day.getDay()),
    services: services.map((service) => ({
      service,
      slots: generateAvailableSlots({
        date,
        serviceDurationMinutes: service.durationMinutes,
        workingHours,
        appointments,
        blocks,
        now,
        policy,
      }),
    })),
  };
}

/** Hasta cuántos días adelante se busca: una semana cubre domingos y feriados. */
const MAX_DAYS_TO_SEARCH = 7;

/**
 * El primer día, desde `from`, con algún turno libre. Quien abre la página un
 * domingo o a las 8 de la noche ve de una vez turnos que sí puede tomar.
 *
 * Los días se revisan de uno en uno a propósito: casi siempre basta con el
 * primero o el segundo, y pedir la semana entera sería trabajo perdido. Si no
 * hay nada en una semana, devuelve el día pedido.
 */
export async function findFirstAvailableDay(
  deps: Dependencies,
  { from, now, policy }: { from: string; now: Date; policy: BookingPolicy },
): Promise<DayAvailability | null> {
  const requested = await getDayAvailability(deps, { date: from, now, policy });
  if (!requested || hasFreeSlots(requested)) return requested;

  for (let offset = 1; offset <= MAX_DAYS_TO_SEARCH; offset++) {
    const date = addBusinessDays(from, offset);
    const day = date && (await getDayAvailability(deps, { date, now, policy }));
    if (day && hasFreeSlots(day)) return day;
  }
  return requested;
}

function hasFreeSlots(day: DayAvailability): boolean {
  return day.services.some(({ slots }) => slots.length > 0);
}
