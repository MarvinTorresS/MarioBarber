/**
 * Implementación del puerto `AgendaRepository` con Supabase.
 *
 * Igual que `SupabaseServiceRepository`: es la ÚNICA pieza de la agenda que
 * conoce las tablas y los nombres de columnas (snake_case). Hacia afuera solo
 * entrega tipos del dominio (camelCase).
 */
import type {
  AppointmentStatus,
  TimeRange,
} from "@/features/booking/domain/types";
import {
  dbError,
  SupabaseAvailabilityRepository,
} from "@/features/booking/infrastructure/supabase-availability-repository";

import type { AgendaRepository } from "../application/ports";
import type { AgendaAppointment } from "../domain/types";

type AppointmentRow = {
  id: string;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  price_crc: number;
  // Relaciones "muchos a uno": PostgREST devuelve un objeto (o null).
  customer: { name: string; phone: string | null } | null;
  service: { name: string } | null;
};

/**
 * Columnas de la cita + los datos del cliente y del servicio en UNA consulta.
 * `customer:customers!appointments_customer_same_barber(...)` significa:
 * "trae la fila de `customers` usando la llave foránea con ese nombre y
 * llámala `customer`". Nombrar la llave evita ambigüedades si un día hay más
 * de una relación entre las dos tablas.
 */
const APPOINTMENT_COLUMNS =
  "id, starts_at, ends_at, status, price_crc, " +
  "customer:customers!appointments_customer_same_barber(name, phone), " +
  "service:services!appointments_service_same_barber(name)";

function toAppointment(row: AppointmentRow): AgendaAppointment {
  return {
    id: row.id,
    startsAt: new Date(row.starts_at),
    endsAt: new Date(row.ends_at),
    status: row.status,
    priceCrc: row.price_crc,
    // Con las llaves foráneas nunca deberían faltar, pero si RLS ocultara la
    // fila relacionada, preferimos mostrar algo a romper toda la agenda.
    customerName: row.customer?.name ?? "Cliente",
    customerPhone: row.customer?.phone ?? null,
    serviceName: row.service?.name ?? "Servicio",
  };
}

/**
 * El horario y los bloqueos se leen igual que en la reserva en línea, así que se
 * heredan. Lo que cambia es la cita: Mario ve también cliente, servicio y precio.
 */
export class SupabaseAgendaRepository
  extends SupabaseAvailabilityRepository
  implements AgendaRepository
{
  override async listAppointments(
    range: TimeRange,
  ): Promise<AgendaAppointment[]> {
    // "Se cruza con el día" = empieza antes de que el día termine Y termina
    // después de que el día empieza (la misma idea de `rangesOverlap`).
    const { data, error } = await this.supabase
      .from("appointments")
      .select(APPOINTMENT_COLUMNS)
      .eq("barber_id", this.barberId)
      .lt("starts_at", range.end.toISOString())
      .gt("ends_at", range.start.toISOString())
      .order("starts_at")
      .overrideTypes<AppointmentRow[], { merge: false }>();
    if (error) throw dbError("las citas", error);

    return data.map(toAppointment);
  }

  async markCompleted(appointmentId: string): Promise<boolean> {
    // El filtro `status = confirmed` hace que la transición sea segura aunque
    // Mario toque dos veces: la segunda vez no encuentra fila y no hace nada.
    const { data, error } = await this.supabase
      .from("appointments")
      .update({ status: "completed" })
      .eq("id", appointmentId)
      .eq("barber_id", this.barberId)
      .eq("status", "confirmed")
      .select("id");
    if (error) throw dbError("la cita", error, "actualizar");

    return data.length > 0;
  }
}
