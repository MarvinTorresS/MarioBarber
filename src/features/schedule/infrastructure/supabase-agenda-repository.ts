/**
 * Implementación del puerto `AgendaRepository` con Supabase.
 *
 * Igual que `SupabaseServiceRepository`: es la ÚNICA pieza de la agenda que
 * conoce las tablas y los nombres de columnas (snake_case). Hacia afuera solo
 * entrega tipos del dominio (camelCase).
 */
import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  AppointmentStatus,
  TimeBlock,
  TimeRange,
  Weekday,
  WorkingHours,
} from "@/features/booking/domain/types";

import type { AgendaRepository } from "../application/ports";
import type { AgendaAppointment } from "../domain/types";

type WorkingHoursRow = {
  weekday: number;
  start_time: string;
  end_time: string;
};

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

type TimeBlockRow = {
  starts_at: string;
  ends_at: string;
  reason: string | null;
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

export class SupabaseAgendaRepository implements AgendaRepository {
  /**
   * Recibe el `barberId` además del cliente. RLS ya limita los datos a Mario,
   * pero filtrar también por barbero es "defensa en profundidad" y deja el
   * código listo para cuando haya más de un barbero.
   */
  constructor(
    private readonly supabase: SupabaseClient,
    private readonly barberId: string,
  ) {}

  async listWorkingHours(): Promise<WorkingHours[]> {
    const { data, error } = await this.supabase
      .from("working_hours")
      .select("weekday, start_time, end_time")
      .eq("barber_id", this.barberId)
      .overrideTypes<WorkingHoursRow[], { merge: false }>();
    if (error) throw dbError("el horario", error);

    return data.map((row) => ({
      weekday: row.weekday as Weekday,
      startTime: row.start_time,
      endTime: row.end_time,
    }));
  }

  async listAppointments(range: TimeRange): Promise<AgendaAppointment[]> {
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

  async listBlocks(range: TimeRange): Promise<TimeBlock[]> {
    const { data, error } = await this.supabase
      .from("time_blocks")
      .select("starts_at, ends_at, reason")
      .eq("barber_id", this.barberId)
      .lt("starts_at", range.end.toISOString())
      .gt("ends_at", range.start.toISOString())
      .overrideTypes<TimeBlockRow[], { merge: false }>();
    if (error) throw dbError("los bloqueos", error);

    return data.map((row) => ({
      startsAt: new Date(row.starts_at),
      endsAt: new Date(row.ends_at),
      reason: row.reason ?? undefined,
    }));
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

function dbError(
  what: string,
  error: { message: string },
  verb = "cargar",
): Error {
  return new Error(`No se pudo ${verb} ${what}: ${error.message}`, {
    cause: error,
  });
}
