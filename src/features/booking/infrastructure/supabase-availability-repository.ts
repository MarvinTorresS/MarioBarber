/**
 * Implementación del puerto `AvailabilityRepository` con Supabase.
 *
 * Trae SOLO lo necesario para saber qué turnos están libres. La reserva en línea
 * usa esta clase: las citas llegan sin nombre ni teléfono, así que los datos de
 * otros clientes no pueden filtrarse ni por error.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

import type { AvailabilityRepository } from "../application/ports";
import type {
  AppointmentStatus,
  ExistingAppointment,
  TimeBlock,
  TimeRange,
  Weekday,
  WorkingHours,
} from "../domain/types";

type WorkingHoursRow = {
  weekday: number;
  start_time: string;
  end_time: string;
};

type AppointmentTimeRow = {
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
};

type TimeBlockRow = {
  starts_at: string;
  ends_at: string;
  reason: string | null;
};

export class SupabaseAvailabilityRepository implements AvailabilityRepository {
  /**
   * Recibe el `barberId` además del cliente. En el panel, RLS ya limita los
   * datos a Mario y filtrar otra vez es "defensa en profundidad"; en la reserva
   * en línea la clave secreta se salta RLS y este filtro es el que cuenta.
   */
  constructor(
    protected readonly supabase: SupabaseClient,
    protected readonly barberId: string,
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

  async listAppointments(range: TimeRange): Promise<ExistingAppointment[]> {
    // "Se cruza con el intervalo" = empieza antes de que termine Y termina
    // después de que empieza (la misma idea de `rangesOverlap`).
    const { data, error } = await this.supabase
      .from("appointments")
      .select("starts_at, ends_at, status")
      .eq("barber_id", this.barberId)
      .lt("starts_at", range.end.toISOString())
      .gt("ends_at", range.start.toISOString())
      .overrideTypes<AppointmentTimeRow[], { merge: false }>();
    if (error) throw dbError("las citas", error);

    return data.map((row) => ({
      startsAt: new Date(row.starts_at),
      endsAt: new Date(row.ends_at),
      status: row.status,
    }));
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
}

/** Error con contexto, para que en los logs se sepa qué falló. */
export function dbError(
  what: string,
  error: { message: string },
  verb = "cargar",
): Error {
  return new Error(`No se pudo ${verb} ${what}: ${error.message}`, {
    cause: error,
  });
}
