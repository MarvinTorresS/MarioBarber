/**
 * Puertos de la capa de aplicación (inversión de dependencias).
 *
 * Un "puerto" es una interfaz que describe QUÉ necesita un caso de uso, sin
 * decir CÓMO se consigue. Los casos de uso dependen de estas interfaces, no de
 * Supabase. Así:
 * - En producción les pasamos un repositorio que habla con Supabase
 *   (capa infrastructure).
 * - En las pruebas les pasamos un repositorio falso en memoria: rápido, sin
 *   red y sin base de datos.
 * - Si algún día cambiamos de base de datos, solo se escribe otro repositorio;
 *   los casos de uso no se tocan.
 */
import type {
  Customer,
  ExistingAppointment,
  Service,
  TimeBlock,
  TimeRange,
  WorkingHours,
} from "../domain/types";

export interface ServiceRepository {
  /** Devuelve los servicios que la barbería ofrece actualmente. */
  listActive(): Promise<Service[]>;
}

/**
 * Lo que hace falta para saber qué turnos están libres.
 *
 * TypeScript usa "tipado estructural": cualquier objeto con estos tres métodos
 * sirve, aunque no diga `implements`. Por eso el repositorio de la agenda
 * (`SupabaseAgendaRepository`) cumple este puerto sin repetir sus consultas.
 */
export interface AvailabilityRepository {
  listWorkingHours(): Promise<WorkingHours[]>;
  listAppointments(range: TimeRange): Promise<ExistingAppointment[]>;
  listBlocks(range: TimeRange): Promise<TimeBlock[]>;
}

/** Una cita lista para guardar: todo calculado y validado. */
export type NewAppointment = {
  serviceId: string;
  startsAt: Date;
  endsAt: Date;
  priceCrc: number;
  source: "admin" | "online";
  customer: {
    /** Cliente ya registrado; si falta, se busca o se crea con los datos. */
    id?: string;
    name: string;
    phone?: string;
  };
};

export type SaveAppointmentResult =
  | { ok: true; appointmentId: string }
  | { ok: false; reason: "slot_unavailable" | "customer_not_found" };

export interface AppointmentWriter {
  /**
   * Guarda el cliente (si es nuevo) y la cita como UNA sola operación: o se
   * guardan los dos o ninguno.
   */
  save(appointment: NewAppointment): Promise<SaveAppointmentResult>;
}

export interface CustomerDirectory {
  /** Clientes cuyo nombre o teléfono coincide con el texto. */
  search(query: string, limit: number): Promise<Customer[]>;
}

/** Cuántas reservas en línea hay, para aplicar los topes de la página pública. */
export interface OnlineBookingCounter {
  /** Citas en línea confirmadas de ese teléfono que empiezan después de `now`. */
  countUpcomingByPhone(phone: string, now: Date): Promise<number>;
  /** Reservas en línea hechas desde ese momento, incluidas las canceladas. */
  countCreatedSince(since: Date): Promise<number>;
}
