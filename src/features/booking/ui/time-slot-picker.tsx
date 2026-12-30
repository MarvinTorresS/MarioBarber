/**
 * Los turnos libres como botones grandes.
 *
 * Por dentro son <input type="radio">: el navegador ya garantiza que solo haya
 * uno elegido, se maneja con las flechas del teclado y viaja en el formulario
 * con su `name`. El input se oculta a la vista (`sr-only`) y `peer-checked`
 * pinta el botón según su estado, sin JavaScript extra.
 *
 * Aquí NO se usa la fuente pixel: en ella el 2, el 5 y el 8 se parecen, y
 * confundir las 12:00 con las 18:00 sería una cita mal puesta.
 */
import type { SlotOption } from "./service-options";

const PERIODS = [
  { id: "morning", label: "Mañana" },
  { id: "afternoon", label: "Tarde" },
] as const;

type TimeSlotPickerProps = {
  slots: SlotOption[];
  selected: string | null;
  onSelect: (startsAt: string) => void;
};

export function TimeSlotPicker({
  slots,
  selected,
  onSelect,
}: TimeSlotPickerProps) {
  return (
    <div className="flex flex-col gap-4">
      {PERIODS.map((period) => {
        const options = slots.filter((slot) => slot.period === period.id);
        if (options.length === 0) return null;
        return (
          <div key={period.id}>
            <p className="mb-2 text-lg text-muted">{period.label}</p>
            <div className="grid grid-cols-4 gap-2">
              {options.map((slot) => (
                <label key={slot.startsAt} className="relative">
                  <input
                    type="radio"
                    name="startsAt"
                    value={slot.startsAt}
                    checked={slot.startsAt === selected}
                    onChange={() => onSelect(slot.startsAt)}
                    className="peer sr-only"
                  />
                  <span className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl border-[3px] border-ink bg-surface font-display text-xl font-bold transition-transform duration-120 ease-out select-none peer-checked:bg-accent peer-checked:text-white peer-checked:shadow-pixel-pressed peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-ink active:scale-[0.96]">
                    {slot.label}
                  </span>
                </label>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
