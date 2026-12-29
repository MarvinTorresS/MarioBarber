/**
 * Caso de uso: qué turnos libres hay un día, para CADA servicio.
 *
 * Se calcula por servicio porque la duración importa: si solo queda media hora
 * entre dos citas, un corte de 30 min cabe y un servicio de 60 min no. Con
 * todo calculado de una vez, cambiar de servicio en pantalla es instantáneo.
 */
import type { BookingPolicy } from "../domain/booking-rules";
import { businessDayRange, parseBusinessDate } from "../domain/business-time";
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
