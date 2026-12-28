/** Piezas que comparten varios niveles del header. */
import { cn } from "@/lib/cn";

import { PixelIcon } from "../pixel-icon";

/** Lo que "pisa" el suelo: 32 px de piso + 3 px de borde. */
export const ON_FLOOR = "bottom-[35px]";

/** Tres monedas que giran sobre sí mismas, cada una un poco desfasada. */
export function SpinningCoins({ className }: { className?: string }) {
  return (
    <div className={cn("flex gap-3", className)}>
      {[0, 1, 2].map((i) => (
        <PixelIcon
          key={i}
          name="coin"
          cell={2}
          className="level-coin-spin"
          // Desfase negativo: cada moneda empieza su giro en otro momento.
          style={{ animationDelay: `${-i * 0.2}s` }}
        />
      ))}
    </div>
  );
}

/** Bloque de poste que da un golpecito y suelta una moneda cada 3 s. */
export function CoinBlock({ className }: { className?: string }) {
  return (
    <div className={className}>
      <PixelIcon
        name="coin"
        cell={2}
        className="level-coin absolute -top-5 left-1.5"
      />
      <PixelIcon name="pole-block" cell={3} className="level-bump relative" />
    </div>
  );
}

/** Bloque suelto con el mismo patrón que el suelo del nivel. */
export function FloorBlock({ className }: { className: string }) {
  return (
    <div
      className={cn(
        "level-floor size-[30px] border-[3px] border-ink",
        className,
      )}
    />
  );
}

/**
 * Poste de barbería girando. El "giro" es una franja de rayas más alta que el
 * poste que sube en bucle dentro de una ventana con `overflow-hidden`.
 */
export function BarberPole({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col items-center", className)}>
      <div className="size-4 rounded-full border-[3px] border-ink bg-coin" />
      <div className="relative h-14 w-4 overflow-hidden border-x-[3px] border-ink bg-surface">
        <div className="barber-pole-stripes pole-stripes absolute inset-x-0 top-0 h-[200%]" />
      </div>
      <div className="h-2 w-6 border-[3px] border-ink bg-coin" />
    </div>
  );
}
