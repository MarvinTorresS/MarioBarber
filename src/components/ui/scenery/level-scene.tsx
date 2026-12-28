/**
 * Molde común de todos los niveles.
 *
 * Un nivel solo dice QUÉ se ve (cielo, fondo, tres pantallas y piso); aquí se
 * decide CÓMO se mueve cada capa. Por eso agregar un nivel nuevo no obliga a
 * tocar ninguna animación.
 *
 * Capas, de atrás hacia adelante:
 * 1. `sky`: lo más lejano. El propio nivel decide si se mueve.
 * 2. `far`: avanza a la MITAD de velocidad que el piso (parallax). Lo que
 *    está lejos se mueve menos, y eso le da profundidad a la escena.
 * 3. `flyer`: algo que cruza el aire de lado a lado (opcional).
 * 4. `screens`: la pista de 3 pantallas. Avanza 2 y frena en la última.
 */
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

type LevelSceneProps = {
  /** Color de fondo del nivel, por ejemplo `bg-(--scene-sky)`. */
  className: string;
  /** Clase del patrón del suelo (ver `.level-floor` en `globals.css`). */
  floorClassName: string;
  sky?: ReactNode;
  far?: ReactNode;
  flyer?: ReactNode;
  /** Exactamente 3: es lo que mide la pista (`w-[300%]`). */
  screens: readonly [ReactNode, ReactNode, ReactNode];
};

export function LevelScene({
  className,
  floorClassName,
  sky,
  far,
  flyer,
  screens,
}: LevelSceneProps) {
  return (
    <div className={cn("absolute inset-0", className)}>
      {sky}
      <div className="level-far absolute inset-0 w-[200%]">{far}</div>
      {flyer && (
        <div className="level-flyer absolute inset-x-0 top-[38%]">
          <div className="level-flyer-bob relative w-fit">{flyer}</div>
        </div>
      )}
      <div className="level-track absolute inset-0 flex w-[300%]">
        {screens.map((screen, i) => (
          // La posición es la identidad: las pantallas nunca se reordenan.
          <div key={i} className="relative h-full w-1/3">
            {screen}
          </div>
        ))}
        <div
          className={cn(
            "level-floor absolute inset-x-0 bottom-0 h-[35px] border-t-[3px] border-ink",
            floorClassName,
          )}
        />
      </div>
    </div>
  );
}
