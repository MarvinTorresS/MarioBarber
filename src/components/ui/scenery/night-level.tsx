/** Nivel 3: la ciudad de noche. Termina en el castillo. */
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

/** Posiciones fijas (no al azar): servidor y navegador dibujan lo mismo. */
const STARS = [
  { position: "top-[8%] left-[7%]", delay: "0s" },
  { position: "top-[34%] left-[16%]", delay: "-1.2s" },
  { position: "top-[5%] left-[33%]", delay: "-2.1s" },
  { position: "top-[44%] left-[44%]", delay: "-0.5s" },
  { position: "top-[12%] left-[55%]", delay: "-1.7s" },
  { position: "top-[30%] left-[72%]", delay: "-2.6s" },
  { position: "top-[48%] left-[90%]", delay: "-0.9s" },
] as const;

const BUILDINGS = [
  { cell: 4, position: "left-[2%]" },
  { cell: 3, position: "left-[20%]" },
  { cell: 4, position: "left-[36%]" },
  { cell: 3, position: "left-[52%]" },
  { cell: 4, position: "left-[66%]" },
  { cell: 3, position: "left-[84%]" },
] as const;

export function NightLevel() {
  return (
    <LevelScene
      className="bg-(--scene-night)"
      floorClassName="level-floor--cobble"
      sky={
        <>
          {STARS.map((star) => (
            <div
              key={star.position}
              className={cn(
                "level-twinkle absolute size-[3px] bg-surface",
                star.position,
              )}
              style={{ animationDelay: star.delay }}
            />
          ))}
          <PixelIcon
            name="moon"
            cell={3}
            className="absolute top-[24%] right-[4%]"
          />
        </>
      }
      far={BUILDINGS.map((building) => (
        <PixelIcon
          key={building.position}
          name="building"
          cell={building.cell}
          className={cn("absolute", building.position, ON_FLOOR)}
        />
      ))}
      flyer={
        <>
          <PixelIcon name="comb-up" cell={2} className="frame-a" />
          <PixelIcon
            name="comb-down"
            cell={2}
            className="frame-b absolute inset-0"
          />
        </>
      }
      screens={[
        <>
          <PixelIcon
            name="street-lamp"
            cell={3}
            className={cn("absolute left-[30%]", ON_FLOOR)}
          />
          <PixelIcon
            name="pole-block"
            cell={3}
            className="level-bob absolute bottom-[80px] left-[60%]"
          />
        </>,
        <>
          <SpinningCoins className="absolute bottom-[96px] left-[8%]" />
          <PixelIcon
            name="street-lamp"
            cell={3}
            className={cn("absolute left-[36%]", ON_FLOOR)}
          />
          <div className="level-bob absolute bottom-[80px] left-[58%] flex [animation-delay:-0.6s]">
            <FloorBlock className="level-floor--cobble" />
            <PixelIcon name="pole-block" cell={3} />
            <FloorBlock className="level-floor--cobble" />
          </div>
        </>,
        <>
          <CoinBlock className="absolute bottom-[72px] left-[20%]" />
          <PixelIcon
            name="street-lamp"
            cell={3}
            className={cn("absolute left-[38%]", ON_FLOOR)}
          />
          <BarberPole className={cn("absolute left-[56%]", ON_FLOOR)} />
          <PixelIcon
            name="castle"
            cell={3}
            className={cn("absolute right-[4%]", ON_FLOOR)}
          />
        </>,
      ]}
    />
  );
}
