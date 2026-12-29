/**
 * Tipos del dominio de reservas.
 *
 * Esta capa no sabe nada de la base de datos, de Next.js ni de React: solo
 * describe los conceptos del negocio. Así las reglas (por ejemplo, el cálculo
 * de turnos libres) se pueden probar con datos en memoria, sin servidor.
 */

/**
 * Intervalo de tiempo semiabierto [start, end): incluye `start` pero NO `end`.
 * Por eso una cita de 10:00-10:30 y otra de 10:30-11:00 no chocan.
 */
export type TimeRange = {
  start: Date;
  end: Date;
};

/** Servicio que ofrece la barbería (por ejemplo, "Corte"). */
export type Service = {
  id: string;
  name: string;
  durationMinutes: number;
  /**
   * Precio en colones, como número entero. Se usan enteros (no decimales)
   * para evitar errores de redondeo de los números de punto flotante.
   */
  priceCrc: number;
  /** Un servicio inactivo deja de ofrecerse sin borrarlo (se conserva el historial). */
  isActive: boolean;
};

/** Cliente de la barbería. */
export type Customer = {
  id: string;
  name: string;
  /** 8 dígitos, o `null` si Mario no lo anotó. */
  phone: string | null;
};

/** Día de la semana como lo usa JavaScript: 0 = domingo ... 6 = sábado. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/**
 * Horario de atención de un día de la semana, en hora LOCAL de la barbería.
 * Se guarda como texto "HH:mm" (no como Date) porque "las 09:00 de cada lunes"
 * no es un instante concreto, sino una regla que se repite.
 */
export type WorkingHours = {
  weekday: Weekday;
  startTime: string;
  endTime: string;
};

/** Bloqueo puntual de la agenda (almuerzo, vacaciones, una diligencia...). */
export type TimeBlock = {
  startsAt: Date;
  endsAt: Date;
  reason?: string;
};

/**
 * Estados posibles de una cita:
 * - confirmed: reservada y pendiente de atender.
 * - completed: ya se atendió.
 * - cancelled: se canceló; libera el espacio.
 * - no_show: el cliente no llegó; tampoco ocupa espacio a futuro.
 */
export type AppointmentStatus =
  "confirmed" | "completed" | "cancelled" | "no_show";

/** Lo mínimo que necesitamos de una cita para saber si ocupa la agenda. */
export type ExistingAppointment = {
  startsAt: Date;
  endsAt: Date;
  status: AppointmentStatus;
};
