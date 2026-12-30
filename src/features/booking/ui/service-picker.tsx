import { PixelIcon } from "@/components/ui/pixel-icon";

import type { ServiceOption } from "./service-options";

type ServicePickerProps = {
  services: ServiceOption[];
  selected: string;
  onSelect: (serviceId: string) => void;
};

/** Los servicios como tarjetas tocables (radios, igual que los turnos). */
export function ServicePicker({
  services,
  selected,
  onSelect,
}: ServicePickerProps) {
  return (
    <div className="flex flex-col gap-3">
      {services.map((service) => (
        <label key={service.id} className="relative">
          <input
            type="radio"
            name="serviceId"
            value={service.id}
            checked={service.id === selected}
            onChange={() => onSelect(service.id)}
            className="peer sr-only"
          />
          <span className="group flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl border-[3px] border-ink bg-surface px-4 py-2 transition-transform duration-120 ease-out select-none peer-checked:bg-accent peer-checked:text-white peer-checked:shadow-pixel peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-ink active:scale-[0.98]">
            {/* La estrella marca lo elegido: no dependemos solo del color. El
                hueco existe siempre, para que el texto no se mueva. */}
            <span className="flex w-5 shrink-0 justify-center">
              {service.id === selected && <PixelIcon name="star" cell={2} />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-xl leading-tight font-bold">
                {service.name}
              </span>
              <span className="block text-lg leading-tight">
                {service.durationMinutes} min
              </span>
            </span>
            <span className="shrink-0 font-display text-xl font-bold">
              {service.priceLabel}
            </span>
          </span>
        </label>
      ))}
    </div>
  );
}
