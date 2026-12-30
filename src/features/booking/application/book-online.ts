/**
 * Caso de uso: un cliente reserva por internet.
 *
 * Envuelve a `bookAppointment` (composición) y le agrega solo lo que es propio
 * de una página pública: los topes contra abusos, la política para clientes y
 * el origen "online". Las reglas de la agenda no se repiten aquí.
 */
import { subHours } from "date-fns";

import {
  ONLINE_BOOKING_LIMITS,
  ONLINE_BOOKING_POLICY,
} from "../domain/booking-rules";
import {
  bookAppointment,
  type BookAppointmentDeps,
  type BookAppointmentResult,
} from "./book-appointment";
import type { OnlineBookingCounter } from "./ports";
import type { OnlineBookingInput } from "./schemas";

export type BookOnlineResult =
  | BookAppointmentResult
  | { ok: false; reason: "phone_limit_reached" | "too_many_bookings" };

export async function bookOnline(
  deps: BookAppointmentDeps & { counter: OnlineBookingCounter },
  input: OnlineBookingInput,
  { now }: { now: Date },
): Promise<BookOnlineResult> {
  const [upcoming, recent] = await Promise.all([
    deps.counter.countUpcomingByPhone(input.customerPhone, now),
    deps.counter.countCreatedSince(subHours(now, 1)),
  ]);
  if (upcoming >= ONLINE_BOOKING_LIMITS.maxUpcomingPerPhone) {
    return { ok: false, reason: "phone_limit_reached" };
  }
  if (recent >= ONLINE_BOOKING_LIMITS.maxPerHour) {
    return { ok: false, reason: "too_many_bookings" };
  }

  return bookAppointment(
    deps,
    // `source` y `customerId` se fijan aquí y no vienen de la pantalla: un
    // visitante no puede hacerse pasar por Mario ni elegir un cliente existente.
    { ...input, source: "online", customerId: undefined },
    { now, policy: ONLINE_BOOKING_POLICY },
  );
}
