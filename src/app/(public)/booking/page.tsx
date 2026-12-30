import type { Metadata } from "next";
import { Suspense } from "react";

import { Card } from "@/components/ui/card";
import { GameHeader } from "@/components/ui/game-header";
import { Mascot } from "@/components/ui/mascot";
import {
  findFirstAvailableDay,
  getDayAvailability,
} from "@/features/booking/application/get-day-availability";
import {
  BOOKING_WINDOW_DAYS,
  ONLINE_BOOKING_POLICY,
} from "@/features/booking/domain/booking-rules";
import {
  addBusinessDays,
  isValidBusinessDate,
  toBusinessDate,
} from "@/features/booking/domain/business-time";
import { SupabaseAvailabilityRepository } from "@/features/booking/infrastructure/supabase-availability-repository";
import { SupabaseServiceRepository } from "@/features/booking/infrastructure/supabase-service-repository";
import { OnlineBookingForm } from "@/features/booking/ui/online-booking-form";
import { toServiceOptions } from "@/features/booking/ui/service-options";
import { getRequestTime } from "@/lib/request-time";
import { createSupabaseServiceContext } from "@/lib/supabase/service";
import { getThemeManifest } from "@/theme";

import { createOnlineBooking } from "./actions";

export const metadata: Metadata = {
  title: "Reserva tu cita · Mario Barber",
  description: "Elige el servicio, el día y la hora. Listo en un minuto.",
};

type Props = Pick<PageProps<"/booking">, "searchParams">;

/**
 * Página pública de reservas: el enlace que Mario comparte con sus clientes.
 *
 * El encabezado no depende de datos, así que Next lo sirve al instante; los
 * turnos llegan después, dentro de <Suspense>.
 */
export default function BookingPage({ searchParams }: Props) {
  const { mascot, name } = getThemeManifest();

  return (
    <div className="flex min-h-dvh flex-col">
      <GameHeader>
        <div className="mx-auto flex w-full max-w-md items-center gap-4">
          <Mascot mascot={mascot} size={72} className="shrink-0" />
          <div>
            <p className="text-lg leading-tight">{name}</p>
            <h1 className="font-display text-3xl leading-tight font-bold">
              Reserva tu cita
            </h1>
          </div>
        </div>
      </GameHeader>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-5">
        <Suspense fallback={<FormSkeleton />}>
          <FormLoader searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}

async function FormLoader({ searchParams }: Props) {
  const { date: requested } = await searchParams;
  // Va antes de cualquier función de fechas: `TZDate` lee el reloj por dentro y
  // Next no lo permite al prerenderizar (`getRequestTime` llama a `io()`).
  const now = await getRequestTime();
  const today = toBusinessDate(now);
  const lastDate = addBusinessDays(today, BOOKING_WINDOW_DAYS) ?? today;

  const { supabase, barberId } = await createSupabaseServiceContext();
  const deps = {
    services: new SupabaseServiceRepository(supabase, barberId),
    availability: new SupabaseAvailabilityRepository(supabase, barberId),
  };

  // Si la persona eligió un día, se respeta aunque esté lleno. Si no, se le
  // muestra de una vez el primero con turnos.
  const chosenDate =
    typeof requested === "string" &&
    isValidBusinessDate(requested) &&
    requested >= today &&
    requested <= lastDate
      ? requested
      : null;
  const context = { now, policy: ONLINE_BOOKING_POLICY };
  const day = chosenDate
    ? await getDayAvailability(deps, { ...context, date: chosenDate })
    : await findFirstAvailableDay(deps, { ...context, from: today });
  // Las fechas ya se validaron, así que no debería pasar; si pasa, se dice claro.
  if (!day) throw new Error(`Fecha inválida para reservar: ${chosenDate}`);

  const services = toServiceOptions(day);
  if (services.length === 0) {
    return (
      <Card className="p-5">
        <h2 className="font-display text-2xl font-bold">
          Por ahora no hay reservas en línea
        </h2>
        <p className="text-lg text-muted">
          Habla con la barbería para apartar tu cita.
        </p>
      </Card>
    );
  }

  return (
    <OnlineBookingForm
      action={createOnlineBooking}
      date={day.date}
      today={today}
      lastDate={lastDate}
      isOpen={day.isOpen}
      services={services}
    />
  );
}

/** La forma del formulario en gris mientras llegan los turnos. */
function FormSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Cargando turnos"
      className="flex flex-col gap-4"
    >
      {["h-8 w-48", "h-16", "h-16", "h-8 w-44", "h-14", "h-40"].map(
        (size, index) => (
          <div
            key={index}
            className={`animate-pulse rounded-2xl bg-muted/20 ${size}`}
          />
        ),
      )}
    </div>
  );
}
