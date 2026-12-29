/**
 * Íconos pixel en SVG.
 *
 * Cada ícono es un dibujo de texto (ver `pixel-bitmap.ts`). `shape-rendering=
 * "crispEdges"` evita que el navegador suavice los bordes: los pixeles se ven
 * nítidos a cualquier tamaño. Los íconos de un solo color usan `currentColor`,
 * así que toman el color del texto que los rodea (`text-white`, `text-ink`...).
 */
import type { CSSProperties } from "react";

import { bitmapToRects, rectsToPaths } from "./pixel-bitmap";
import { SCENERY_ICONS } from "./scenery/scenery-icons";

type IconDefinition = {
  rows: readonly string[];
  legend: Readonly<Record<string, string>>;
};

const MONO = { "#": "currentColor" } as const;
const COLOR = {
  "#": "var(--theme-ink)",
  o: "var(--theme-coin)",
  D: "var(--theme-coin-dark)",
} as const;

/**
 * Paleta de las escenas del header. Los colores de marca salen del tema
 * (`--theme-*`); los del paisaje (verdes, cielo, ladrillo) son variables
 * `--scene-*` definidas en `globals.css`, en un solo lugar.
 */
const SCENE = {
  "#": "var(--theme-ink)",
  w: "var(--theme-surface)",
  g: "var(--theme-background)",
  r: "var(--theme-primary)",
  v: "var(--scene-bush)",
  L: "var(--scene-bush-light)",
  h: "var(--scene-hill)",
  H: "var(--scene-hill-dark)",
} as const;

const EYE = [
  "..######..",
  ".#......#.",
  "#...##...#",
  "#..####..#",
  "#...##...#",
  ".#......#.",
  "..######..",
];

/** Un ojo tachado: el mismo ojo más una diagonal. */
const EYE_OFF = EYE.map((row, y) => {
  const slashX = 8 - y;
  return row.slice(0, slashX) + "#" + row.slice(slashX + 1);
});

const ICONS = {
  // Apunta a la derecha; con `direction` se gira.
  arrow: {
    rows: [
      "....#...",
      "....##..",
      "....###.",
      "########",
      "########",
      "....###.",
      "....##..",
      "....#...",
    ],
    legend: MONO,
  },
  lock: {
    rows: [
      "..####..",
      ".#....#.",
      ".#....#.",
      "########",
      "########",
      "###..###",
      "###..###",
      "########",
    ],
    legend: MONO,
  },
  pause: {
    rows: [
      "###..###",
      "###..###",
      "###..###",
      "###..###",
      "###..###",
      "###..###",
      "###..###",
      "###..###",
    ],
    legend: MONO,
  },
  play: {
    rows: [
      "##......",
      "####....",
      "######..",
      "########",
      "########",
      "######..",
      "####....",
      "##......",
    ],
    legend: MONO,
  },
  /** Altavoz con ondas (sonidos encendidos). */
  "sound-on": {
    rows: [
      "...#......",
      "..##...#..",
      "####.#..#.",
      "####..#.#.",
      "####..#.#.",
      "####.#..#.",
      "..##...#..",
      "...#......",
    ],
    legend: MONO,
  },
  /** El mismo altavoz con una equis (silencio). */
  "sound-off": {
    rows: [
      "...#......",
      "..##......",
      "####.#...#",
      "####..#.#.",
      "####...#..",
      "####..#.#.",
      "..##.#...#",
      "...#......",
    ],
    legend: MONO,
  },
  eye: { rows: EYE, legend: MONO },
  "eye-off": { rows: EYE_OFF, legend: MONO },
  coin: {
    rows: [
      "..#####..",
      ".#ooooo#.",
      "#oooDooo#",
      "#oooDooo#",
      "#oooDooo#",
      "#oooDooo#",
      "#ooooooo#",
      ".#ooooo#.",
      "..#####..",
    ],
    legend: COLOR,
  },
  star: {
    rows: [
      "....#....",
      "...#o#...",
      "...#o#...",
      "####o####",
      "#ooooooo#",
      ".#ooooo#.",
      ".#oo#oo#.",
      "#oo#.#oo#",
      "###...###",
    ],
    legend: COLOR,
  },
  /**
   * Castillo ORIGINAL del proyecto: tres torres con techo cónico rojo y, en
   * la torre central, una bandera a cuadros rojos y blancos.
   */
  castle: {
    rows: [
      "...........#rwrw.......",
      "...........#wrwr.......",
      "...........#rwrw.......",
      "...........#...........",
      "...........#...........",
      "..........#r#..........",
      ".........#rrr#.........",
      "...#....#rrrrr#....#...",
      "..#r#..#rrrrrrr#..#r#..",
      ".#rrr##rrrrrrrrr##rrr#.",
      "#rrrrr###########rrrrr#",
      "#######wwwwwwwww#######",
      "#wwwgw#wgww#gwww#wwwgw#",
      "#wwwww#wwww#wwww#wwwww#",
      "#ww#ww#wwwwwwwww#ww#ww#",
      "#wg#ww#wwwgwwwgw#wg#ww#",
      "#wwwww#wwwwwwwww#wwwww#",
      "#wwwwwwwwwwwwwwwwwwwww#",
      "#wwwgwwwgw###wwwgwwwgw#",
      "#wwwwwwww#####wwwwwwww#",
      "#wwwwwwww#####wwwwwwww#",
      "#wgwwwgww#####gwwwgwww#",
      "#wwwwwwww#####wwwwwwww#",
      "#######################",
    ],
    legend: SCENE,
  },
  /** Bloque flotante con las rayas en diagonal de un poste de barbería. */
  "pole-block": {
    rows: [
      "##########",
      "#wwrrwwrr#",
      "#wrrwwrrw#",
      "#rrwwrrww#",
      "#rwwrrwwr#",
      "#wwrrwwrr#",
      "#wrrwwrrw#",
      "#rrwwrrww#",
      "#rwwrrwwr#",
      "##########",
    ],
    legend: SCENE,
  },
  /**
   * Brochita de afeitar con ojos: el personaje que camina por el nivel.
   * Dos cuadros (`walker-a` y `walker-b`) que solo cambian las patas; al
   * alternarlos rápido parece que camina.
   */
  "walker-a": {
    rows: [
      "...####...",
      "..#wwww#..",
      ".#wwwwww#.",
      ".#w#ww#w#.",
      ".#wwwwww#.",
      "..#wwww#..",
      "...#rr#...",
      "...#rr#...",
      "..#rrrr#..",
      "..######..",
      "..#....#..",
      ".##....##.",
    ],
    legend: SCENE,
  },
  "walker-b": {
    rows: [
      "...####...",
      "..#wwww#..",
      ".#wwwwww#.",
      ".#w#ww#w#.",
      ".#wwwwww#.",
      "..#wwww#..",
      "...#rr#...",
      "...#rr#...",
      "..#rrrr#..",
      "..######..",
      "...#..#...",
      "...##.##..",
    ],
    legend: SCENE,
  },
  /** Colina lisa de fondo (luz desde la derecha). */
  hill: {
    rows: [
      "............########............",
      ".........###HHhhhhhh###.........",
      ".......##HHHHhhhhhhhhhh##.......",
      "......#HHHHHHhhhhhhhhhhhh#......",
      "....##HHHHHHHhhhhhhhhhhhhh##....",
      "...#HHHHHHHHhhhhhhhhhhhhhhhh#...",
      "...#HHHHHHHHhhhhhhhhhhhhhhhh#...",
      "..#HHHHHHHHHhhhhhhhhhhhhhhhhh#..",
      ".#HHHHHHHHHHhhhhhhhhhhhhhhhhhh#.",
      ".#HHHHHHHHHhhhhhhhhhhhhhhhhhhh#.",
      ".#HHHHHHHHHhhhhhhhhhhhhhhhhhhh#.",
      ".#HHHHHHHHHhhhhhhhhhhhhhhhhhhh#.",
      "#HHHHHHHHHhhhhhhhhhhhhhhhhhhhhh#",
    ],
    legend: SCENE,
  },
  /** Arbusto redondo con florcitas rojas. */
  bush: {
    rows: [
      "..........#####.........",
      ".........#vvvvv#........",
      "....#####vvvvvvv####....",
      "...#vvvvvvvLvvvvvvvv##..",
      "..#vvvvvvvvvLvvvvvvvvv#.",
      ".#vvvLvvvvvvvvvvvLvvvv#.",
      ".#vvvvvvvvvvvvvvvvrvvvv#",
      ".#vvvvvvvvvvvvvvvvvvvvv#",
      ".#vvvvvvrvvvvvvvvvvvvvv#",
      ".#vvvvvvvvvvvvrvvvvvvv#.",
      "..#vvvvvvvvvvvvvvvvvvv#.",
    ],
    legend: SCENE,
  },
  /** Tijeras voladoras: dos cuadros (abiertas / cerradas) que "aletean". */
  "scissors-open": {
    rows: [
      "##........##",
      "#w#......#w#",
      ".#w#....#w#.",
      "..#w#..#w#..",
      "...#w##w#...",
      "....#ww#....",
      "...#r##r#...",
      "..#rr##rr#..",
      "..###..###..",
    ],
    legend: SCENE,
  },
  "scissors-closed": {
    rows: [
      "....####....",
      "....#ww#....",
      "....#ww#....",
      "....#ww#....",
      "....#ww#....",
      "....#ww#....",
      "...#r##r#...",
      "..#rr##rr#..",
      "..###..###..",
    ],
    legend: SCENE,
  },
  cloud: {
    rows: [
      "......####.......",
      "....##wwww##.....",
      "..##wwwwwwww###..",
      ".#wwwwwwwwwwwww#.",
      "#wwwwwwwwwwwwwww#",
      "#wggwwwwwwwwwggw#",
      ".###############.",
    ],
    legend: SCENE,
  },
  ...SCENERY_ICONS,
} satisfies Record<string, IconDefinition>;

export type PixelIconName = keyof typeof ICONS;

const ROTATION = { right: 0, down: 90, left: 180, up: 270 } as const;

type PixelIconProps = {
  name: PixelIconName;
  /** Tamaño en px de cada "pixel" del dibujo (3 → un ícono de 8 pixeles mide 24 px). */
  cell?: number;
  /** Solo para `arrow`. */
  direction?: keyof typeof ROTATION;
  /** Si es decorativo (la mayoría), no se anuncia con lector de pantalla. */
  label?: string;
  className?: string;
  /** Estilos extra (por ejemplo, un `animationDelay` distinto por ícono). */
  style?: CSSProperties;
};

export function PixelIcon({
  name,
  cell = 3,
  direction = "right",
  label,
  className,
  style,
}: PixelIconProps) {
  const { rows, legend } = ICONS[name];
  const width = Math.max(...rows.map((row) => row.length));
  const paths = rectsToPaths(bitmapToRects(rows, legend));

  return (
    <svg
      viewBox={`0 0 ${width} ${rows.length}`}
      width={width * cell}
      height={rows.length * cell}
      shapeRendering="crispEdges"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={className}
      style={
        direction === "right"
          ? style
          : { ...style, transform: `rotate(${ROTATION[direction]}deg)` }
      }
    >
      {paths.map(({ color, d }) => (
        <path key={color} d={d} fill={color} />
      ))}
    </svg>
  );
}
