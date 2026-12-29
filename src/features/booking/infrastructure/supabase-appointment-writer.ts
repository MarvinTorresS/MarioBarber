/**
 * Implementación del puerto `AppointmentWriter` con Supabase.
 *
 * Llama a la función SQL `book_appointment` (db/migrations/0003) en vez de
 * hacer dos `insert` desde aquí. Cada llamada a Supabase es una petición HTTP
 * independiente: si se guardara el cliente y la cita fallara, quedaría un
 * cliente suelto. Dentro de una función de Postgres todo ocurre en UNA
 * transacción, y si algo falla se deshace completo.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  AppointmentWriter,
  NewAppointment,
  SaveAppointmentResult,
} from "../application/ports";

// Códigos de error de PostgreSQL (son un estándar, no cambian con el idioma).
const EXCLUSION_VIOLATION = "23P01";
const FOREIGN_KEY_VIOLATION = "23503";

export class SupabaseAppointmentWriter implements AppointmentWriter {
  constructor(
    private readonly supabase: SupabaseClient,
    private readonly barberId: string,
  ) {}

  async save(appointment: NewAppointment): Promise<SaveAppointmentResult> {
    const { customer } = appointment;
    const { data, error } = await this.supabase.rpc("book_appointment", {
      p_barber_id: this.barberId,
      p_service_id: appointment.serviceId,
      p_starts_at: appointment.startsAt.toISOString(),
      p_ends_at: appointment.endsAt.toISOString(),
      p_price_crc: appointment.priceCrc,
      p_source: appointment.source,
      p_customer_id: customer.id ?? null,
      p_customer_name: customer.name,
      p_customer_phone: customer.phone ?? null,
    });

    if (error) {
      // Traducimos los errores esperables a palabras del negocio; así el caso
      // de uso no tiene que saber qué significa "23P01".
      if (error.code === EXCLUSION_VIOLATION) {
        return { ok: false, reason: "slot_unavailable" };
      }
      if (
        error.code === FOREIGN_KEY_VIOLATION &&
        error.message.includes("appointments_customer_same_barber")
      ) {
        return { ok: false, reason: "customer_not_found" };
      }
      throw new Error(`No se pudo guardar la cita: ${error.message}`, {
        cause: error,
      });
    }

    return { ok: true, appointmentId: data as string };
  }
}
