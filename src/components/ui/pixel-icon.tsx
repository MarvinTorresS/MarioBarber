/**
 * Íconos pixel en SVG.
 *
 * Cada ícono es un dibujo de texto (ver `pixel-bitmap.ts`). `shape-rendering=
 * "crispEdges"` evita que el navegador suavice los bordes: los pixeles se ven
 * nítidos a cualquier tamaño. Los íconos de un solo color usan `currentColor`,
 * así que toman el color del texto que los rodea (`text-white`, `text-ink`...).
 */
import { bitmapToRects, rectsToPaths } from "./pixel-bitmap";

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
};

export function PixelIcon({
  name,
  cell = 3,
  direction = "right",
  label,
  className,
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
          ? undefined
          : { transform: `rotate(${ROTATION[direction]}deg)` }
      }
    >
      {paths.map(({ color, d }) => (
        <path key={color} d={d} fill={color} />
      ))}
    </svg>
  );
}
