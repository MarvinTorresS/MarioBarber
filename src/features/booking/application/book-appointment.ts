/**
 * Caso de uso: agendar una cita.
 *
 * Lo usan el panel de Mario y la reserva en línea (`book-online.ts`): cambian la
 * política y el `source`, no las reglas.
 *
 * Nunca confía en la pantalla. El navegador solo manda QUÉ servicio y A QUÉ
 * hora; la duración y el precio se leen de la base, y la disponibilidad se
 * calcula otra vez, porque pudo cambiar mientras se llenaba el formulario.
 */
import { addMinutes } from "date-fns";

import type { BookingPolicy } from "../domain/booking-rules";
import { isSlotAvailable } from "../domain/slots";
import type { Service } from "../domain/types";
import type {
  AppointmentWriter,
  AvailabilityRepository,
  ServiceRepository,
} from "./ports";
import type { CreateAppointmentInput } from "./schemas";

/**
 * Que un turno se ocupe es algo NORMAL del negocio, no una falla: por eso se
 * devuelve como resultado y no como excepción. TypeScript obliga a quien llama
 * a revisar `ok` antes de usar el id. Las excepciones quedan para lo
 * inesperado (por ejemplo, que no haya conexión con la base).
 */
export type BookAppointmentResult =
  | { ok: true; appointmentId: string; service: Service }
  | {
      ok: false;
      reason: "service_unavailable" | "slot_unavailable" | "customer_not_found";
    };

export type BookAppointmentDeps = {
  services: ServiceRepository;
  availability: AvailabilityRepository;
  appointments: AppointmentWriter;
};

export async function bookAppointment(
  deps: BookAppointmentDeps,
  input: CreateAppointmentInput,
  { now, policy }: { now: Date; policy: BookingPolicy },
): Promise<BookAppointmentResult> {
  const services = await deps.services.listActive();
  const service = services.find(({ id }) => id === input.serviceId);
  if (!service) return { ok: false, reason: "service_unavailable" };

  const slot = {
    start: input.startsAt,
    end: addMinutes(input.startsAt, service.durationMinutes),
  };

  const [workingHours, appointments, blocks] = await Promise.all([
    deps.availability.listWorkingHours(),
    deps.availability.listAppointments(slot),
    deps.availability.listBlocks(slot),
  ]);
  if (
    !isSlotAvailable({ slot, workingHours, appointments, blocks, now, policy })
  ) {
    return { ok: false, reason: "slot_unavailable" };
  }

  // Entre la revisión de arriba y este guardado pasan unos milisegundos en los
  // que otra persona podría tomar el turno. Ese caso lo atrapa la restricción
  // `appointments_no_overlap` de la base, y `save` lo devuelve como resultado.
  const saved = await deps.appointments.save({
    serviceId: service.id,
    startsAt: slot.start,
    endsAt: slot.end,
    priceCrc: service.priceCrc,
    source: input.source,
    customer: {
      id: input.customerId,
      name: input.customerName,
      phone: input.customerPhone,
    },
  });
  return saved.ok ? { ...saved, service } : saved;
}
