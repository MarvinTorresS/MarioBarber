import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";

import { Card } from "@/components/ui/card";
import { GameHeader } from "@/components/ui/game-header";
import { PixelIcon } from "@/components/ui/pixel-icon";
import { SoundToggle } from "@/components/ui/sound-toggle";
import { requireBarber } from "@/features/auth/infrastructure/current-barber";
import { getDayAvailability } from "@/features/booking/application/get-day-availability";
import { ADMIN_BOOKING_POLICY } from "@/features/booking/domain/booking-rules";
import {
  isValidBusinessDate,
  toBusinessDate,
} from "@/features/booking/domain/business-time";
import { SupabaseServiceRepository } from "@/features/booking/infrastructure/supabase-service-repository";
import { SupabaseAgendaRepository } from "@/features/schedule/infrastructure/supabase-agenda-repository";
import { toServiceOptions } from "@/features/schedule/ui/new-appointment/form-model";
import { NewAppointmentForm } from "@/features/schedule/ui/new-appointment/new-appointment-form";
import { getRequestTime } from "@/lib/request-time";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type Props = Pick<PageProps<"/appointments/new">, "searchParams">;

/**
 * Agendar una cita. Se llega de dos formas desde la agenda:
 * - tocando un turno libre: `?startsAt=<ISO>` (la hora ya viene elegida);
 * - con el botón "+ Agendar cita": `?date=YYYY-MM-DD`.
 *
 * Igual que `dashboard/page.tsx`, esta página es la "raíz de composición":
 * junta las piezas concretas y se las pasa al caso de uso y al formulario.
 */
export default function NewAppointmentPage({ searchParams }: Props) {
  return (
    <div className="flex min-h-dvh flex-col">
      <GameHeader>
        <div className="mx-auto flex w-full max-w-md items-center gap-3">
          <Suspense fallback={<BackLink href="/dashboard" />}>
            <BackToDay searchParams={searchParams} />
          </Suspense>
          <h1 className="font-display text-2xl font-bold">Agendar cita</h1>
          <SoundToggle className="ml-auto" />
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

/** Lee la URL. Lo que no sea válido se ignora: nunca se confía en ella. */
async function readRequest(searchParams: Props["searchParams"]) {
  const { startsAt, date } = await searchParams;
  // Lo que sigue usa `TZDate`, que por dentro crea un `new Date()` vacío (lee el
  // reloj) aunque le pasemos una fecha exacta. Next no permite leer el reloj al
  // prerenderizar, y `io()` le avisa que esto va en cada petición. Está aquí, y
  // no en cada componente, para cubrir a todos los que llaman a esta función.
  await io();

  if (typeof startsAt === "string") {
    const instant = new Date(startsAt);
    if (!Number.isNaN(instant.getTime())) {
      return {
        date: toBusinessDate(instant),
        startsAt: instant.toISOString(),
      };
    }
  }
  return {
    date: typeof date === "string" && isValidBusinessDate(date) ? date : null,
    startsAt: null,
  };
}

async function FormLoader({ searchParams }: Props) {
  // Siempre primero la sesión: sin barbero no se lee nada (ver current-barber.ts).
  const barber = await requireBarber();
  const now = await getRequestTime();
  const today = toBusinessDate(now);

  const requested = await readRequest(searchParams);
  // Un día que ya pasó no se puede agendar. "YYYY-MM-DD" se ordena bien como texto.
  const isUpcoming = requested.date !== null && requested.date >= today;
  const date = isUpcoming && requested.date ? requested.date : today;

  const supabase = await createSupabaseServerClient();
  const day = await getDayAvailability(
    {
      services: new SupabaseServiceRepository(supabase),
      availability: new SupabaseAgendaRepository(supabase, barber.id),
    },
    { date, now, policy: ADMIN_BOOKING_POLICY },
  );
  // `date` ya se validó, así que esto no debería pasar; si pasa, se dice claro.
  if (!day) throw new Error(`Fecha inválida para agendar: ${date}`);

  const services = toServiceOptions(day);
  if (services.length === 0) {
    return (
      <Card className="p-5">
        <h2 className="font-display text-2xl font-bold">No hay servicios</h2>
        <p className="text-lg text-muted">
          Para agendar hace falta al menos un servicio activo, por ejemplo
          “Corte”.
        </p>
      </Card>
    );
  }

  return (
    <NewAppointmentForm
      date={date}
      today={today}
      isOpen={day.isOpen}
      services={services}
      initialStartsAt={isUpcoming ? requested.startsAt : null}
    />
  );
}

/** Vuelve al mismo día que Mario estaba viendo, no siempre a hoy. */
async function BackToDay({ searchParams }: Props) {
  const { date } = await readRequest(searchParams);
  return <BackLink href={date ? `/dashboard?date=${date}` : "/dashboard"} />;
}

function BackLink({ href }: { href: string }) {
  return (
    <Link
      href={href}
      aria-label="Volver a la agenda"
      className="flex size-12 shrink-0 items-center justify-center rounded-2xl active:bg-white/20"
    >
      <PixelIcon name="arrow" direction="left" />
    </Link>
  );
}

/** La forma del formulario en gris mientras llegan los turnos. */
function FormSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Cargando formulario"
      className="flex flex-col gap-4"
    >
      {["h-8 w-32", "h-20", "h-8 w-40", "h-16", "h-16", "h-8 w-40", "h-14"].map(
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
