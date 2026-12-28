/**
 * Tipos de la agenda del día (lo que Mario ve en su panel).
 *
 * Reutilizamos los conceptos del dominio de reservas (`booking`) en vez de
 * redefinirlos: una cita de la agenda ES una `ExistingAppointment` con más
 * datos para mostrar (cliente, servicio, precio).
 */
import type {
  ExistingAppointment,
  TimeBlock,
} from "@/features/booking/domain/types";

/** Una cita con todo lo que la agenda necesita mostrar. */
export type AgendaAppointment = ExistingAppointment & {
  id: string;
  customerName: string;
  /** 8 dígitos o `null` si Mario no lo anotó. */
  customerPhone: string | null;
  serviceName: string;
  priceCrc: number;
};

/** ¿La cita ya pasó, está ocurriendo ahora o viene después? */
export type AppointmentTiming = "past" | "current" | "upcoming";

/**
 * Una fila de la lista del día. Es una "unión discriminada": el campo `kind`
 * dice qué tipo de fila es, y TypeScript sabe qué otros campos existen según
 * ese valor. Así la interfaz hace un `switch (row.kind)` y nunca olvida un caso.
 */
export type AgendaRow =
  | {
      kind: "appointment";
      start: Date;
      end: Date;
      appointment: AgendaAppointment;
      timing: AppointmentTiming;
    }
  | { kind: "block"; start: Date; end: Date; reason: string | null }
  | { kind: "free"; start: Date; end: Date; isPast: boolean };

export type DayAgenda = {
  /** Día mostrado, "YYYY-MM-DD" en Costa Rica. */
  date: string;
  /** ¿`date` es hoy? Solo hoy tiene sentido la tarjeta "Siguiente cliente". */
  isToday: boolean;
  /** `false` si ese día no hay horario (el domingo, por ejemplo). */
  isOpen: boolean;
  rows: AgendaRow[];
  /** Cita en curso o la próxima de hoy; `null` si no hay (o no es hoy). */
  next: AgendaAppointment | null;
  summary: {
    /** Citas que ocupan la agenda (confirmadas + atendidas). */
    booked: number;
    /** Clientes ya atendidos (las "monedas" del día). */
    completed: number;
    /** Turnos libres que todavía no han pasado. */
    freeSlots: number;
  };
};

export type { TimeBlock };
