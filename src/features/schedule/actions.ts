"use server";

/**
 * Server Actions de la agenda. Igual que en `auth/actions.ts`, corren SOLO en
 * el servidor. Todo lo que llega del navegador se valida otra vez aquí:
 * aunque el botón "Llegó" solo exista en la pantalla de Mario, cualquiera
 * podría llamar a esta función con otros datos.
 */
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireBarber } from "@/features/auth/infrastructure/current-barber";
import {
  bookAppointment,
  type BookAppointmentResult,
} from "@/features/booking/application/book-appointment";
import { createAppointmentInputSchema } from "@/features/booking/application/schemas";
import { ADMIN_BOOKING_POLICY } from "@/features/booking/domain/booking-rules";
import { toBusinessDate } from "@/features/booking/domain/business-time";
import { SupabaseAppointmentWriter } from "@/features/booking/infrastructure/supabase-appointment-writer";
import { SupabaseServiceRepository } from "@/features/booking/infrastructure/supabase-service-repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { SupabaseAgendaRepository } from "./infrastructure/supabase-agenda-repository";

export type ActionResult = { ok: true } | { ok: false; message: string };

const appointmentIdSchema = z.uuid();

/** "¡Llegó!": marca la cita como atendida y refresca la agenda. */
export async function markArrived(
  appointmentId: unknown,
): Promise<ActionResult> {
  const parsed = appointmentIdSchema.safeParse(appointmentId);
  if (!parsed.success) {
    return { ok: false, message: "No encontramos esa cita." };
  }

  // Seguridad real: sin sesión de barbero, `requireBarber` manda a /login.
  const barber = await requireBarber();
  const repo = new SupabaseAgendaRepository(
    await createSupabaseServerClient(),
    barber.id,
  );

  try {
    const changed = await repo.markCompleted(parsed.data);
    // Vuelve a ejecutar la página actual en el servidor y le manda a la
    // pantalla la agenda nueva, sin recargar el navegador.
    refresh();
    if (!changed) {
      return {
        ok: false,
        message: "Esa cita ya estaba marcada o fue cancelada.",
      };
    }
    return { ok: true };
  } catch (error) {
    // El detalle técnico va al log del servidor; a Mario, un mensaje claro.
    console.error(error);
    return {
      ok: false,
      message: "No se pudo guardar. Revisa la conexión e inténtalo otra vez.",
    };
  }
}

/** Lo que el formulario de agendar muestra después de un intento fallido. */
export type NewAppointmentState = {
  /** Error general. */
  message?: string;
  /** Error de un campo concreto. */
  fieldErrors?: Partial<
    Record<"startsAt" | "serviceId" | "customerName" | "customerPhone", string>
  >;
};

type BookingFailure = Extract<BookAppointmentResult, { ok: false }>["reason"];

/**
 * Cada motivo de rechazo con su mensaje. `Record` obliga a escribirlos todos:
 * si mañana se agrega un motivo nuevo, TypeScript marca error aquí.
 */
const BOOKING_FAILURES: Record<BookingFailure, NewAppointmentState> = {
  slot_unavailable: {
    fieldErrors: { startsAt: "Esa hora ya no está libre. Elige otra." },
  },
  service_unavailable: {
    fieldErrors: { serviceId: "Ese servicio ya no se ofrece. Elige otro." },
  },
  customer_not_found: {
    message: "No encontramos a ese cliente. Toca “Cambiar” y escríbelo.",
  },
};

/** Guarda la cita y vuelve a la agenda de ese día. */
export async function createAppointment(
  _prev: NewAppointmentState,
  formData: FormData,
): Promise<NewAppointmentState> {
  const barber = await requireBarber();

  const parsed = createAppointmentInputSchema.safeParse({
    customerId: formData.get("customerId") ?? undefined,
    customerName: formData.get("customerName") ?? "",
    customerPhone: formData.get("customerPhone") ?? undefined,
    serviceId: formData.get("serviceId"),
    startsAt: formData.get("startsAt"),
    // Lo decide el servidor, nunca el formulario: esta acción es la de Mario.
    source: "admin",
  });
  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    if (fieldErrors.customerId) return BOOKING_FAILURES.customer_not_found;
    return {
      fieldErrors: {
        startsAt: fieldErrors.startsAt && "Elige una hora para la cita.",
        serviceId: fieldErrors.serviceId && "Elige un servicio.",
        customerName: fieldErrors.customerName?.[0],
        customerPhone: fieldErrors.customerPhone?.[0],
      },
    };
  }

  const supabase = await createSupabaseServerClient();
  let result: BookAppointmentResult;
  try {
    result = await bookAppointment(
      {
        services: new SupabaseServiceRepository(supabase),
        availability: new SupabaseAgendaRepository(supabase, barber.id),
        appointments: new SupabaseAppointmentWriter(supabase, barber.id),
      },
      parsed.data,
      { now: new Date(), policy: ADMIN_BOOKING_POLICY },
    );
  } catch (error) {
    console.error(error);
    return {
      message: "No se pudo guardar. Revisa la conexión e inténtalo otra vez.",
    };
  }

  if (!result.ok) {
    // Trae los turnos y servicios actualizados sin borrar lo que Mario escribió.
    refresh();
    return BOOKING_FAILURES[result.reason];
  }

  // `redirect` funciona lanzando una excepción especial: por eso va FUERA del
  // `try`, o el `catch` la atraparía. Con "replace", el botón "atrás" no
  // regresa a un formulario que ya se envió.
  const date = toBusinessDate(parsed.data.startsAt);
  redirect(`/dashboard?date=${date}&booked=${result.appointmentId}`, "replace");
}
