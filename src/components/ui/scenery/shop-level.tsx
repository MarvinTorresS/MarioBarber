/** Nivel 2: la barbería por dentro. Termina en la puerta de salida. */
import { cn } from "@/lib/cn";

import { PixelIcon } from "../pixel-icon";
import { LevelScene } from "./level-scene";
import { CoinBlock, FloorBlock, ON_FLOOR, SpinningCoins } from "./scene-parts";

/** Lo que cuelga de la pared del fondo. */
const WALL_ITEMS = [
  { name: "mirror", position: "left-[6%]" },
  { name: "shelf", position: "left-[24%]" },
  { name: "mirror", position: "left-[44%]" },
  { name: "shelf", position: "left-[60%]" },
  { name: "mirror", position: "left-[74%]" },
] as const;

export function ShopLevel() {
  return (
    <LevelScene
      className="bg-(--scene-wall)"
      floorClassName="level-floor--tile"
      sky={
        // Zócalo de madera: la pared no se mueve, solo lo que cuelga de ella.
        <div className="absolute inset-x-0 bottom-[35px] h-5 border-t-[3px] border-ink bg-(--scene-wood)" />
      }
      far={WALL_ITEMS.map((item) => (
        <PixelIcon
          key={item.position}
          name={item.name}
          cell={3}
          className={cn("absolute bottom-[62px]", item.position)}
        />
      ))}
      screens={[
        <>
          <PixelIcon
            name="barber-chair"
            cell={3}
            className={cn("absolute left-[34%]", ON_FLOOR)}
          />
          <PixelIcon
            name="pole-block"
            cell={3}
            className="level-bob absolute bottom-[80px] left-[70%]"
          />
        </>,
        <>
          <SpinningCoins className="absolute bottom-[96px] left-[14%]" />
          <PixelIcon
            name="barber-chair"
            cell={3}
            className={cn("absolute left-[40%]", ON_FLOOR)}
          />
          <div className="level-bob absolute bottom-[84px] left-[66%] flex [animation-delay:-0.6s]">
            <FloorBlock className="level-floor--tile" />
            <PixelIcon name="pole-block" cell={3} />
          </div>
        </>,
        <>
          <CoinBlock className="absolute bottom-[78px] left-[10%]" />
          <PixelIcon
            name="barber-chair"
            cell={3}
            className={cn("absolute left-[42%]", ON_FLOOR)}
          />
          <PixelIcon
            name="exit-door"
            cell={3}
            className={cn("absolute right-[4%]", ON_FLOOR)}
          />
        </>,
      ]}
    />
  );
}
