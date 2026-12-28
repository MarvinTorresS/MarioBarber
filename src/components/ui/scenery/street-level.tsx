/** Nivel 1: la calle, de día. Termina en la puerta de la barbería. */
import { cn } from "@/lib/cn";

import { PixelIcon } from "../pixel-icon";
import { LevelScene } from "./level-scene";
import {
  BarberPole,
  CoinBlock,
  FloorBlock,
  ON_FLOOR,
  SpinningCoins,
} from "./scene-parts";

const CLOUDS = [
  { cell: 3, position: "top-[6%] left-[4%]" },
  { cell: 2, position: "top-[30%] left-[30%]" },
  { cell: 3, position: "top-[10%] left-[58%]" },
  { cell: 2, position: "top-[40%] left-[82%]" },
] as const;

const HILLS = [
  { cell: 3, position: "left-[8%]" },
  { cell: 2, position: "left-[38%]" },
  { cell: 3, position: "left-[66%]" },
  { cell: 2, position: "left-[84%]" },
] as const;

export function StreetLevel() {
  return (
    <LevelScene
      className="bg-(--scene-sky)"
      floorClassName="level-floor--brick"
      sky={
        // Tira de 2 anchos con las mismas nubes: avanza la mitad y repite,
        // sin que se note el corte.
        <div className="level-sky absolute inset-0 flex w-[200%]">
          {[0, 1].map((half) => (
            <div key={half} className="relative h-full w-1/2">
              {CLOUDS.map((cloud) => (
                <PixelIcon
                  key={cloud.position}
                  name="cloud"
                  cell={cloud.cell}
                  className={cn("absolute", cloud.position)}
                />
              ))}
            </div>
          ))}
        </div>
      }
      far={HILLS.map((hill) => (
        <PixelIcon
          key={hill.position}
          name="hill"
          cell={hill.cell}
          className={cn("absolute", hill.position, ON_FLOOR)}
        />
      ))}
      flyer={
        <>
          <PixelIcon name="scissors-open" cell={2} className="frame-a" />
          <PixelIcon
            name="scissors-closed"
            cell={2}
            className="frame-b absolute inset-0"
          />
        </>
      }
      screens={[
        <>
          <PixelIcon
            name="bush"
            cell={2}
            className={cn("level-sway absolute left-[6%]", ON_FLOOR)}
          />
          <SpinningCoins className="absolute bottom-[96px] left-[26%]" />
          <PixelIcon
            name="pole-block"
            cell={3}
            className="level-bob absolute bottom-[80px] left-[62%]"
          />
        </>,
        <>
          <div className="level-bob absolute bottom-[80px] left-[24%] flex [animation-delay:-0.6s]">
            <FloorBlock className="level-floor--brick" />
            <PixelIcon name="pole-block" cell={3} />
            <FloorBlock className="level-floor--brick" />
          </div>
          <PixelIcon
            name="bush"
            cell={3}
            className={cn(
              "level-sway absolute left-[66%] [animation-delay:-1s]",
              ON_FLOOR,
            )}
          />
        </>,
        <>
          <CoinBlock className="absolute bottom-[72px] left-[16%]" />
          <PixelIcon
            name="bush"
            cell={2}
            className={cn(
              "level-sway absolute left-[30%] [animation-delay:-2s]",
              ON_FLOOR,
            )}
          />
          <BarberPole className={cn("absolute left-[56%]", ON_FLOOR)} />
          <PixelIcon
            name="shop"
            cell={3}
            className={cn("absolute right-[4%]", ON_FLOOR)}
          />
        </>,
      ]}
    />
  );
}
