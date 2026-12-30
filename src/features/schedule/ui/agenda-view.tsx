/**
 * La pantalla de la agenda del día, ya con los datos listos.
 *
 * Es "presentacional": recibe la agenda calculada y solo decide cómo se ve.
 * No sabe de Supabase ni de sesiones; eso lo resuelve la página
 * (`app/(admin)/dashboard/page.tsx`), que es la que "conecta" las piezas.
 *
 * Orden de la pantalla, pensado para Mario con el teléfono en la mano:
 * 1. Header animado con un HUD: barbero, monedas (atendidos), día y hora.
 * 2. Día que estoy viendo.
 * 3. A quién atiendo ahora (la acción más frecuente: "Llegó").
 * 4. La lista completa del día.
 * 5. Botón fijo abajo, al alcance del pulgar: "+ Agendar cita".
 */
import type { ReactNode } from "react";

import { GameHeader } from "@/components/ui/game-header";
import { HeaderScenery } from "@/components/ui/header-scenery";
import { PixelButton, PixelButtonLink } from "@/components/ui/pixel-button";
import { PixelIcon } from "@/components/ui/pixel-icon";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { SoundToggle } from "@/components/ui/sound-toggle";
import { logout } from "@/features/auth/actions";
import type { ThemeMascot } from "@/theme/types";

import type { DayAgenda } from "../domain/types";
import { AgendaList } from "./agenda-list";
import { BookedSound } from "./booked-sound";
import { DayNav } from "./day-nav";
import {
  formatHudDay,
  formatStartsIn,
  formatTime,
} from "@/features/booking/ui/format";
import { HudClock } from "./hud-clock";
import { NextCustomerCard, type NextCustomer } from "./next-customer-card";
import { WavingMascot } from "./waving-mascot";

type AgendaViewProps = {
  agenda: DayAgenda;
  barberName: string;
  mascot: ThemeMascot;
  now: Date;
  /** Cita recién agendada: se confirma con un aviso. */
  bookedId: string | null;
  /**
   * Tarjeta para activar los avisos. Llega ya armada desde la página: la agenda
   * le da un lugar sin depender de `features/notifications`.
   */
  notifications?: ReactNode;
};

export function AgendaView({
  agenda,
  barberName,
  mascot,
  now,
  bookedId,
  notifications,
}: AgendaViewProps) {
  const { summary } = agenda;
  // Los datos del aviso salen de la agenda, no de la URL: si alguien inventa un
  // id, no lo encuentra y no se muestra nada.
  const booked = agenda.rows.find(
    (row) => row.kind === "appointment" && row.appointment.id === bookedId,
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <GameHeader
        scenery={
          <>
            <HeaderScenery />
            {/* Justo debajo del botón de pausa, que mide 3rem (48 px). */}
            <SoundToggle className="pointer-events-auto absolute top-[calc(env(safe-area-inset-top)+3rem)] right-0 z-20" />
          </>
        }
      >
        {/* Título para lectores de pantalla; a la vista, el HUD lo dice todo. */}
        <h1 className="sr-only">Agenda de {barberName}</h1>
        <div className="mx-auto flex w-full max-w-md items-center gap-3">
          <WavingMascot mascot={mascot} size={64} />
          {/* HUD estilo arcade con datos REALES del día. `dl` (lista de
              definiciones) es la etiqueta semántica para pares "nombre: valor". */}
          <dl className="grid flex-1 grid-cols-2 gap-x-4 gap-y-1 [text-shadow:2px_2px_0_var(--theme-ink)]">
            <HudItem label="Barbero" value={barberName.toUpperCase()} />
            <HudItem
              label="Monedas"
              value={
                <span
                  className="flex items-center gap-1"
                  aria-label={`${summary.completed} ${summary.completed === 1 ? "cliente atendido" : "clientes atendidos"}`}
                >
                  <PixelIcon name="coin" cell={2} />x{summary.completed}
                </span>
              }
            />
            <HudItem label="Día" value={formatHudDay(agenda.date)} />
            <HudItem
              label="Hora"
              value={<HudClock initial={formatTime(now)} />}
            />
          </dl>
        </div>
        {/* Espacio para el nivel: bloques, meta y castillo se ven aquí, sin
            pasar por debajo del HUD. `pointer-events-none!` deja pasar el
            toque a la brochita que camina detrás. */}
        <div className="pointer-events-none! h-24" />
      </GameHeader>

      {/* pb-36: deja espacio para que el botón fijo no tape la última fila. */}
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-5 pt-4 pb-36">
        {booked?.kind === "appointment" && (
          <>
            <BookedSound appointmentId={booked.appointment.id} />
            <Notice tone="success">
              ¡Listo! {booked.appointment.customerName} quedó a las{" "}
              {formatTime(booked.start)}.
            </Notice>
          </>
        )}

        <DayNav date={agenda.date} isToday={agenda.isToday} />

        {agenda.isToday && agenda.isOpen && (
          <NextCustomerCard next={toNextCustomer(agenda, now)} />
        )}

        <p className="text-lg text-muted">
          {summary.booked} {summary.booked === 1 ? "cita" : "citas"} ·{" "}
          {summary.freeSlots}{" "}
          {summary.freeSlots === 1 ? "turno libre" : "turnos libres"}
        </p>

        {!agenda.isOpen && (
          <Card className="p-5">
            <h2 className="font-display text-2xl font-bold">Día libre</h2>
            <p className="text-lg text-muted">
              Este día no hay horario de trabajo. ¡A descansar!
            </p>
          </Card>
        )}

        <AgendaList rows={agenda.rows} />

        {notifications}

        <form action={logout} className="pt-4">
          <PixelButton type="submit" variant="secondary" size="lg">
            Salir
          </PixelButton>
        </form>
      </main>

      {/* Botón principal fijo abajo. El degradado evita que la lista se vea
          "cortada" de golpe detrás del botón. */}
      <div className="fixed inset-x-0 bottom-0 bg-linear-to-t from-background via-background to-transparent px-5 pt-6 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto w-full max-w-md">
          <PixelButtonLink
            href={`/appointments/new?date=${agenda.date}`}
            variant="primary"
            size="lg"
          >
            + Agendar cita
          </PixelButtonLink>
        </div>
      </div>
    </div>
  );
}

/** Un dato del HUD: etiqueta chica arriba y valor grande abajo. */
function HudItem({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="font-pixel text-lg leading-tight text-white/85 uppercase">
        {label}
      </dt>
      <dd className="truncate font-pixel text-xl leading-tight">{value}</dd>
    </div>
  );
}

/** Convierte la cita del dominio en los textos que la tarjeta necesita. */
function toNextCustomer(agenda: DayAgenda, now: Date): NextCustomer | null {
  const next = agenda.next;
  if (!next) return null;
  return {
    id: next.id,
    customerName: next.customerName,
    phone: next.customerPhone,
    serviceName: next.serviceName,
    timeLabel: formatTime(next.startsAt),
    startsInLabel: formatStartsIn(next.startsAt, now),
    isNow: next.startsAt.getTime() <= now.getTime(),
  };
}
