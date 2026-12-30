/**
 * Lista del día. Server Component: no tiene interacción propia (los turnos
 * libres son enlaces normales), así que no manda JavaScript al navegador.
 *
 * Cada tipo de fila tiene su propio componente pequeño. El `switch` sobre
 * `row.kind` es "exhaustivo": si mañana agregamos un tipo nuevo de fila,
 * TypeScript marca error aquí hasta que lo dibujemos.
 */
import Link from "next/link";

import { PixelIcon } from "@/components/ui/pixel-icon";
import { cn } from "@/lib/cn";

import type { AgendaRow } from "../domain/types";
import { formatTime, minutesBetween } from "@/features/booking/ui/format";

export function AgendaList({ rows }: { rows: AgendaRow[] }) {
  return (
    <ol className="flex flex-col gap-3" aria-label="Turnos del día">
      {rows.map((row) => (
        <li key={`${row.kind}-${row.start.getTime()}`}>
          <AgendaRowView row={row} />
        </li>
      ))}
    </ol>
  );
}

function AgendaRowView({ row }: { row: AgendaRow }) {
  switch (row.kind) {
    case "appointment":
      return <AppointmentRow row={row} />;
    case "block":
      return <BlockRow row={row} />;
    case "free":
      return <FreeRow row={row} />;
    default: {
      // Si falta un caso, `row` no sería `never` y TypeScript daría error.
      const unreachable: never = row;
      return unreachable;
    }
  }
}

/** Columna de la hora, igual en todas las filas para que se alineen. */
function TimeLabel({ start, muted }: { start: Date; muted?: boolean }) {
  return (
    <span
      className={cn(
        "w-16 shrink-0 font-pixel text-xl",
        muted ? "text-muted" : "text-ink",
      )}
    >
      {formatTime(start)}
    </span>
  );
}

function AppointmentRow({
  row,
}: {
  row: Extract<AgendaRow, { kind: "appointment" }>;
}) {
  const { appointment, timing } = row;
  const done = appointment.status === "completed";

  return (
    <div
      className={cn(
        "flex min-h-16 items-center gap-3 rounded-2xl border-[3px] bg-surface px-4 py-3",
        // La cita en curso resalta con el azul de marca y sombra dura.
        timing === "current" ? "border-accent shadow-pixel" : "border-ink",
        // Las que ya pasaron se apagan un poco, pero siguen legibles.
        timing === "past" && "opacity-70",
      )}
    >
      <TimeLabel start={row.start} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-xl font-bold">
          {appointment.customerName}
        </p>
        <p className="text-lg text-muted">
          {appointment.serviceName} · {minutesBetween(row.start, row.end)} min
        </p>
      </div>
      {done && (
        <span className="flex items-center gap-1 text-lg font-bold text-success">
          <PixelIcon name="coin" cell={2} />
          Atendido
        </span>
      )}
    </div>
  );
}

function BlockRow({ row }: { row: Extract<AgendaRow, { kind: "block" }> }) {
  return (
    <div
      className={cn(
        "flex min-h-16 items-center gap-3 rounded-2xl border-[3px] border-ink px-4 py-3",
        // Rayas diagonales: se entiende "no disponible" sin leer.
        "bg-[repeating-linear-gradient(135deg,var(--theme-background)_0_10px,var(--theme-surface)_10px_20px)]",
      )}
    >
      <TimeLabel start={row.start} />
      <PixelIcon name="lock" cell={3} className="text-muted" />
      <p className="flex-1 font-display text-xl font-semibold">
        {row.reason ?? "Bloqueado"}
        <span className="block text-lg font-semibold text-muted">
          hasta las {formatTime(row.end)}
        </span>
      </p>
    </div>
  );
}

function FreeRow({ row }: { row: Extract<AgendaRow, { kind: "free" }> }) {
  const base =
    "flex min-h-14 items-center gap-3 rounded-2xl border-[3px] border-dashed px-4 py-2";

  // Un turno libre que ya pasó no se puede agendar: se ve, pero no se toca.
  if (row.isPast) {
    return (
      <div className={cn(base, "border-muted/50 text-muted")}>
        <TimeLabel start={row.start} muted />
        <span className="text-lg">Libre</span>
      </div>
    );
  }

  const href = `/appointments/new?startsAt=${encodeURIComponent(row.start.toISOString())}`;
  return (
    <Link
      href={href}
      className={cn(
        base,
        "border-muted bg-surface/40 transition-[transform] duration-120 ease-out active:scale-[0.98]",
      )}
    >
      <TimeLabel start={row.start} />
      <span className="flex-1 text-lg text-muted">
        Libre · toca para agendar
      </span>
      <span aria-hidden="true" className="font-pixel text-2xl text-accent">
        +
      </span>
    </Link>
  );
}
