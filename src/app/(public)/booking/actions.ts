"use server";

/**
 * Server Action de la reserva en línea. Es PÚBLICA: cualquiera puede llamarla con
 * los datos que quiera, sin pasar por el formulario. Por eso todo se valida aquí
 * y el caso de uso vuelve a revisar que el turno esté libre.
 *
 * Vive junto a la página (y no en `features/booking`) porque es la que conecta
 * dos funcionalidades: reservar y avisar.
 */
import { refresh } from "next/cache";
import { after } from "next/server";
import { z } from "zod";

import {
  bookOnline,
  type BookOnlineResult,
} from "@/features/booking/application/book-online";
import { onlineBookingInputSchema } from "@/features/booking/application/schemas";
import { ONLINE_BOOKING_LIMITS } from "@/features/booking/domain/booking-rules";
import { toBusinessDate } from "@/features/booking/domain/business-time";
import { SupabaseAppointmentWriter } from "@/features/booking/infrastructure/supabase-appointment-writer";
import { SupabaseAvailabilityRepository } from "@/features/booking/infrastructure/supabase-availability-repository";
import { SupabaseOnlineBookingCounter } from "@/features/booking/infrastructure/supabase-online-booking-counter";
import { SupabaseServiceRepository } from "@/features/booking/infrastructure/supabase-service-repository";
import {
  formatCrc,
  formatDayLabel,
  formatTime,
} from "@/features/booking/ui/format";
import type { OnlineBookingState } from "@/features/booking/ui/online-booking-state";
import { notifyBarber } from "@/features/notifications/application/notify-barber";
import type { PushMessage } from "@/features/notifications/application/ports";
import { SupabasePushSubscriptionStore } from "@/features/notifications/infrastructure/supabase-push-subscription-store";
import { WebPushSender } from "@/features/notifications/infrastructure/web-push-sender";
import { getVapidEnv } from "@/lib/server-env";
import {
  createSupabaseServiceContext,
  type ServiceContext,
} from "@/lib/supabase/service";

type ErrorState = Extract<OnlineBookingState, { status: "error" }>;
type FailureReason = Extract<BookOnlineResult, { ok: false }>["reason"];

const UNEXPECTED_ERROR: ErrorState = {
  status: "error",
  message: "No se pudo reservar. Revisa tu conexión e inténtalo otra vez.",
};

/** Cada motivo con su mensaje; `Record` obliga a escribirlos todos. */
const FAILURES: Record<FailureReason, ErrorState> = {
  slot_unavailable: {
    status: "error",
    fieldErrors: { startsAt: "Esa hora ya no está libre. Elige otra." },
  },
  service_unavailable: {
    status: "error",
    fieldErrors: { serviceId: "Ese servicio ya no se ofrece. Elige otro." },
  },
  phone_limit_reached: {
    status: "error",
    message: `Ya hay ${ONLINE_BOOKING_LIMITS.maxUpcomingPerPhone} citas pendientes con ese teléfono. Para otra, habla con la barbería.`,
  },
  too_many_bookings: {
    status: "error",
    message:
      "Hay muchas reservas en este momento. Inténtalo más tarde o habla con la barbería.",
  },
  // En línea nunca se elige un cliente existente, así que no debería ocurrir.
  customer_not_found: UNEXPECTED_ERROR,
};

export async function createOnlineBooking(
  _previous: OnlineBookingState,
  formData: FormData,
): Promise<OnlineBookingState> {
  const parsed = onlineBookingInputSchema.safeParse({
    customerName: formData.get("customerName") ?? "",
    customerPhone: formData.get("customerPhone") ?? "",
    serviceId: formData.get("serviceId"),
    startsAt: formData.get("startsAt"),
  });
  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    return {
      status: "error",
      fieldErrors: {
        startsAt: fieldErrors.startsAt && "Elige una hora para tu cita.",
        serviceId: fieldErrors.serviceId && "Elige un servicio.",
        customerName: fieldErrors.customerName?.[0],
        customerPhone: fieldErrors.customerPhone?.[0],
      },
    };
  }

  let context: ServiceContext;
  let result: BookOnlineResult;
  try {
    context = await createSupabaseServiceContext();
    const { supabase, barberId } = context;
    result = await bookOnline(
      {
        services: new SupabaseServiceRepository(supabase, barberId),
        availability: new SupabaseAvailabilityRepository(supabase, barberId),
        appointments: new SupabaseAppointmentWriter(supabase, barberId),
        counter: new SupabaseOnlineBookingCounter(supabase, barberId),
      },
      parsed.data,
      { now: new Date() },
    );
  } catch (error) {
    // El detalle va al log del servidor; al cliente, un mensaje claro.
    console.error(error);
    return UNEXPECTED_ERROR;
  }

  if (!result.ok) {
    // Trae los turnos actualizados sin borrar lo que la persona escribió.
    refresh();
    return FAILURES[result.reason];
  }

  const { customerName, startsAt } = parsed.data;
  const date = toBusinessDate(startsAt);
  const dayLabel = formatDayLabel(date);
  const timeLabel = formatTime(startsAt);
  const serviceName = result.service.name;

  // `after` corre cuando la respuesta ya salió: el cliente no espera a que
  // Google o Apple contesten, y si el aviso falla su cita sigue en pie.
  after(() =>
    sendNotification(context, {
      title: "Nueva cita en línea",
      body: `${customerName} · ${dayLabel}, ${timeLabel} · ${serviceName}`,
      url: `/dashboard?date=${date}`,
    }),
  );

  return {
    status: "booked",
    customerName,
    serviceName,
    dayLabel,
    timeLabel,
    priceLabel: formatCrc(result.service.priceCrc),
  };
}

/** Avisa a Mario. Nunca lanza: la cita ya se guardó y no debe parecer fallida. */
async function sendNotification(
  { supabase, barberId }: ServiceContext,
  message: PushMessage,
): Promise<void> {
  const vapid = getVapidEnv();
  if (!vapid) return;
  try {
    await notifyBarber(
      {
        subscriptions: new SupabasePushSubscriptionStore(supabase, barberId),
        sender: new WebPushSender(vapid),
      },
      message,
    );
  } catch (error) {
    console.error("La cita se guardó, pero no se pudo avisar:", error);
  }
}
