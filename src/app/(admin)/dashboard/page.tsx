import { Suspense } from "react";

import { requireBarber } from "@/features/auth/infrastructure/current-barber";
import {
  isValidBusinessDate,
  toBusinessDate,
} from "@/features/booking/domain/business-time";
import { getDayAgenda } from "@/features/schedule/application/get-day-agenda";
import { SupabaseAgendaRepository } from "@/features/schedule/infrastructure/supabase-agenda-repository";
import { AgendaView } from "@/features/schedule/ui/agenda-view";
import { NotificationSettings } from "@/features/notifications/ui/notification-settings";
import { getRequestTime } from "@/lib/request-time";
import { getVapidEnv } from "@/lib/server-env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getThemeManifest } from "@/theme";

/**
 * Agenda del día (pantalla principal del panel de Mario).
 *
 * Esta página es la "raíz de composición": el único lugar donde se juntan
 * las piezas concretas (Supabase, la sesión, la hora, el tema) y se las pasa
 * al caso de uso y a la vista. Ni el caso de uso ni la vista saben de dónde
 * vienen los datos; por eso se pueden probar y cambiar por separado.
 */
export default function DashboardPage({
  searchParams,
}: PageProps<"/dashboard">) {
  return (
    <Suspense fallback={<AgendaSkeleton />}>
      <AgendaLoader searchParams={searchParams} />
    </Suspense>
  );
}

async function AgendaLoader({
  searchParams,
}: Pick<PageProps<"/dashboard">, "searchParams">) {
  // Siempre primero la sesión: sin barbero no se lee nada (ver current-barber.ts).
  const barber = await requireBarber();
  const now = await getRequestTime();

  // `?date=2026-12-18` muestra otro día; si falta o es inválido, hoy.
  // `&booked=<id>` llega al terminar de agendar, para confirmar esa cita.
  const { date: requested, booked } = await searchParams;
  const date =
    typeof requested === "string" && isValidBusinessDate(requested)
      ? requested
      : toBusinessDate(now);

  const repo = new SupabaseAgendaRepository(
    await createSupabaseServerClient(),
    barber.id,
  );
  const agenda = await getDayAgenda(repo, { date, now });
  // `date` ya se validó, así que esto no debería pasar; si pasa, se dice claro.
  if (!agenda) throw new Error(`Fecha de agenda inválida: ${date}`);

  // La clave PÚBLICA sí puede ir al navegador: con ella el teléfono sabe que los
  // avisos vienen de esta app. Sin claves configuradas, la tarjeta no sale.
  const vapidPublicKey = getVapidEnv()?.publicKey;

  return (
    <AgendaView
      agenda={agenda}
      barberName={barber.name}
      mascot={getThemeManifest().mascot}
      now={now}
      bookedId={typeof booked === "string" ? booked : null}
      notifications={
        vapidPublicKey && (
          <NotificationSettings vapidPublicKey={vapidPublicKey} />
        )
      }
    />
  );
}

/**
 * Lo que se ve mientras llegan los datos: la "forma" de la pantalla con
 * bloques grises. Ocupa lo mismo que la agenda real, así nada salta cuando
 * aparece (skill fix-layout-shift).
 */
function AgendaSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Cargando agenda"
      className="flex flex-col"
    >
      <div className="h-[116px] bg-accent" />
      <div className="mx-auto flex w-full max-w-md flex-col gap-3 px-5 pt-4">
        {Array.from({ length: 6 }, (_, i) => (
          <div
            key={i}
            className="h-16 animate-pulse rounded-2xl border-[3px] border-dashed border-muted/40"
          />
        ))}
      </div>
    </div>
  );
}
