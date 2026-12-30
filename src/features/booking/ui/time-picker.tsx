"use client";

/**
 * Elegir día y hora. Lo comparten el formulario de Mario y el de los clientes:
 * recibe los turnos ya calculados y avisa lo que se tocó; no guarda nada.
 */
import { cn } from "@/lib/cn";

import { DayPicker } from "./day-picker";
import type { SlotOption } from "./service-options";
import { TimeSlotPicker } from "./time-slot-picker";

type TimePickerProps = {
  date: string;
  today: string;
  /** Último día que se puede elegir; sin él, no hay límite. */
  lastDate?: string;
  /** `false` si ese día la barbería no abre. */
  isOpen: boolean;
  slots: SlotOption[];
  selected: string | null;
  /** La hora elegida dejó de estar en la lista (otro servicio, otro día). */
  lostSlot: boolean;
  isChangingDay: boolean;
  onChangeDay: (date: string) => void;
  onSelect: (startsAt: string) => void;
};

export function TimePicker({
  date,
  today,
  lastDate,
  isOpen,
  slots,
  selected,
  lostSlot,
  isChangingDay,
  onChangeDay,
  onSelect,
}: TimePickerProps) {
  return (
    <div className="flex flex-col gap-4">
      <DayPicker
        date={date}
        today={today}
        lastDate={lastDate}
        onChange={onChangeDay}
      />
      {/* Mientras llegan los turnos del otro día, los viejos se apagan y no se
          pueden tocar. */}
      <div
        aria-busy={isChangingDay}
        inert={isChangingDay}
        className={cn(
          "transition-opacity duration-150",
          isChangingDay && "opacity-40",
        )}
      >
        {lostSlot && (
          <p role="status" className="mb-3 text-lg font-bold">
            Esa hora ya no está disponible para este servicio. Elige otra.
          </p>
        )}
        {slots.length > 0 ? (
          <TimeSlotPicker
            slots={slots}
            selected={selected}
            onSelect={onSelect}
          />
        ) : (
          <p className="rounded-2xl border-[3px] border-dashed border-muted px-4 py-5 text-lg">
            {isOpen
              ? "No quedan turnos libres este día. Prueba con otro."
              : "Este día no se trabaja. Prueba con otro."}
          </p>
        )}
      </div>
    </div>
  );
}
