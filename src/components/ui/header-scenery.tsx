/**
 * Paisaje animado del header: tres "niveles" ORIGINALES con temática de
 * barbería que cuentan un recorrido. La brochita camina por la calle, entra a
 * la barbería, sale de noche y llega al castillo; después vuelve a empezar.
 *
 * Reparto de responsabilidades (carpeta `scenery/`):
 * - `*-level.tsx`: qué dibujos tiene cada nivel.
 * - `level-scene.tsx`: el molde de capas que comparten todos.
 * - `level-stage.tsx`: cuál se ve ahora y cuándo se cambia (cliente).
 * - `globals.css`, sección "Nivel": los movimientos y sus tiempos.
 *
 * Para agregar un cuarto nivel basta con crear su archivo y sumarlo a
 * `LEVELS`: nada de lo demás cambia.
 *
 * Este archivo es un Server Component. Los niveles se dibujan en el servidor
 * y viajan ya hechos como `scene`; el componente de cliente solo elige uno.
 *
 * Arte 100 % propio, dibujado como texto: se usan la IDEA y los colores de un
 * juego de plataformas, pero ningún personaje, bloque, tubo ni escenario de un
 * juego existente.
 */
import { type Level, LevelStage } from "./scenery/level-stage";
import { NightLevel } from "./scenery/night-level";
import { ShopLevel } from "./scenery/shop-level";
import { StreetLevel } from "./scenery/street-level";

const LEVELS: readonly Level[] = [
  { name: "La calle", scene: <StreetLevel /> },
  { name: "La barbería", scene: <ShopLevel /> },
  { name: "La ciudad", scene: <NightLevel /> },
];

export function HeaderScenery() {
  return <LevelStage levels={LEVELS} />;
}
