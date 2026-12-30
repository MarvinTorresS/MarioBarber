"use client";

/**
 * Elegir el día: flechas para mañana o pasado, y un toque en la fecha para
 * abrir el calendario del propio teléfono, que todos ya saben usar.
 */
import { useRef } from "react";

import { PixelButton } from "@/components/ui/pixel-button";
import { PixelIcon } from "@/components/ui/pixel-icon";
import { addBusinessDays } from "@/features/booking/domain/business-time";

import { formatDayLabel } from "./format";

type DayPickerProps = {
  date: string;
  /** Hoy en Costa Rica: no se puede agendar antes. */
  today: string;
  /** Último día que se puede elegir; sin él, no hay límite. */
  lastDate?: string;
  onChange: (date: string) => void;
};

export function DayPicker({ date, today, lastDate, onChange }: DayPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  function goTo(next: string | null) {
    // "YYYY-MM-DD" se ordena bien como texto, así que se puede comparar directo.
    if (!next || next < today || (lastDate && next > lastDate)) return;
    onChange(next);
  }

  function openCalendar() {
    // En computadora, tocar el campo no abre el calendario; `showPicker` sí.
    // Navegadores viejos no lo tienen: ahí queda el comportamiento normal.
    try {
      inputRef.current?.showPicker();
    } catch {
      // Ya estaba abierto o el navegador no lo permite: no hay nada que hacer.
    }
  }

  return (
    <div className="flex items-center gap-3">
      <PixelButton
        size="icon"
        aria-label="Día anterior"
        disabled={date <= today}
        onClick={() => goTo(addBusinessDays(date, -1))}
      >
        <PixelIcon name="arrow" direction="left" />
      </PixelButton>

      {/* El campo real es transparente y cubre el texto: se ve nuestra fecha
          en español, pero se toca un <input type="date"> de verdad. */}
      <div className="relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center rounded-2xl border-[3px] border-ink bg-surface px-2 text-center has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink">
        <span
          aria-hidden="true"
          className="font-display text-lg leading-tight font-bold"
        >
          {formatDayLabel(date)}
        </span>
        <span aria-hidden="true" className="text-lg leading-tight text-accent">
          {date === today ? "Hoy · cambiar" : "Cambiar día"}
        </span>
        <input
          ref={inputRef}
          type="date"
          aria-label="Día de la cita"
          value={date}
          min={today}
          max={lastDate}
          onClick={openCalendar}
          onChange={(event) => goTo(event.target.value)}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </div>

      <PixelButton
        size="icon"
        aria-label="Día siguiente"
        disabled={lastDate !== undefined && date >= lastDate}
        onClick={() => goTo(addBusinessDays(date, 1))}
      >
        <PixelIcon name="arrow" />
      </PixelButton>
    </div>
  );
}
