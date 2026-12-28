import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

/**
 * Header azul de la app.
 *
 * - Sin `scenery`: termina en un borde "dentado" (franja de 12 px con un
 *   degradado repetido: 24 px de bloque azul y 12 px de hueco).
 * - Con `scenery`: el paisaje trae su propio piso, así que no hay dentado.
 *   El paisaje va en una capa absoluta de borde a borde, DETRÁS del contenido
 *   (`relative z-10`), así nunca tapa un botón. `isolate` crea un contexto de
 *   apilamiento propio para que esos z-index no compitan con el resto.
 */
export function GameHeader({
  children,
  className,
  scenery,
}: {
  children: ReactNode;
  className?: string;
  scenery?: ReactNode;
}) {
  return (
    <header className="relative isolate">
      <div
        className={cn(
          "bg-accent px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-4 text-white",
          className,
        )}
      >
        {/* Solo con paisaje hace falta la capa extra; sin él, `className`
            (por ejemplo `flex justify-center` del login) sigue aplicando
            directo a los hijos como antes. */}
        {/* Con paisaje: la capa del contenido deja pasar los toques
            (`pointer-events-none`) para que se pueda tocar a la brochita,
            pero cada hijo directo los vuelve a recibir. Un hijo que solo
            reserva espacio debe ponerse `pointer-events-none!`. */}
        {scenery ? (
          <div className="pointer-events-none relative z-10 *:pointer-events-auto">
            {children}
          </div>
        ) : (
          children
        )}
      </div>
      {scenery ? (
        // Sin `aria-hidden` aquí: el paisaje trae botones (brochita y pausa), y
        // un botón dentro de algo oculto recibe el foco sin que el lector de
        // pantalla lo anuncie. Cada paisaje oculta solo sus dibujos.
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {scenery}
        </div>
      ) : (
        <div
          aria-hidden="true"
          className="h-3 bg-[repeating-linear-gradient(90deg,var(--theme-accent)_0_24px,transparent_24px_36px)]"
        />
      )}
    </header>
  );
}
