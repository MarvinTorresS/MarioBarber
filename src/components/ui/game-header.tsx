import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

/**
 * Header azul con borde inferior "dentado", como un bloque de juego.
 *
 * El dentado es una franja de 12 px con un degradado repetido: 24 px de bloque
 * azul y 12 px de hueco (se ve el fondo de la pantalla).
 */
export function GameHeader({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <header>
      <div
        className={cn(
          "bg-accent px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-4 text-white",
          className,
        )}
      >
        {children}
      </div>
      <div
        aria-hidden="true"
        className="h-3 bg-[repeating-linear-gradient(90deg,var(--theme-accent)_0_24px,transparent_24px_36px)]"
      />
    </header>
  );
}
