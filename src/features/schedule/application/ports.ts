/**
 * Puerto de la agenda (inversión de dependencias, igual que
 * `booking/application/ports.ts`).
 *
 * El caso de uso dice QUÉ datos necesita; la capa `infrastructure` decide
 * CÓMO conseguirlos (hoy, Supabase). Por eso aquí solo hay tipos del dominio.
 */
import type {
  TimeBlock,
  TimeRange,
  WorkingHours,
} from "@/features/booking/domain/types";

import type { AgendaAppointment } from "../domain/types";

export interface AgendaRepository {
  /** Horario semanal del barbero. */
  listWorkingHours(): Promise<WorkingHours[]>;
  /** Citas (de cualquier estado) que se cruzan con el intervalo. */
  listAppointments(range: TimeRange): Promise<AgendaAppointment[]>;
  /** Bloqueos que se cruzan con el intervalo. */
  listBlocks(range: TimeRange): Promise<TimeBlock[]>;
  /**
   * Marca una cita confirmada como atendida. Devuelve `false` si no había
   * ninguna cita confirmada con ese id (ya estaba atendida, cancelada...).
   */
  markCompleted(appointmentId: string): Promise<boolean>;
}
