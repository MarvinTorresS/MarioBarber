/**
 * Dibujo pixel-art a partir de texto.
 *
 * Cada ícono se escribe como una cuadrícula de caracteres: '.' es vacío y
 * cualquier otro carácter es un pixel con el color de su "leyenda". Así el
 * dibujo se ve en el propio código y es fácil de retocar.
 *
 *   "..#.."        # = tinta
 *   ".###."
 */
export type BitmapRect = { x: number; y: number; color: string };

export function bitmapToRects(
  rows: readonly string[],
  legend: Readonly<Record<string, string>>,
): BitmapRect[] {
  const rects: BitmapRect[] = [];
  rows.forEach((row, y) => {
    [...row].forEach((char, x) => {
      const color = legend[char];
      if (char !== "." && color) rects.push({ x, y, color });
    });
  });
  return rects;
}

/** Agrupa los pixeles por color y arma un solo `d` de SVG por color. */
export function rectsToPaths(rects: readonly BitmapRect[]): Array<{
  color: string;
  d: string;
}> {
  const byColor = new Map<string, string>();
  for (const { x, y, color } of rects) {
    byColor.set(color, `${byColor.get(color) ?? ""}M${x} ${y}h1v1h-1z`);
  }
  return [...byColor].map(([color, d]) => ({ color, d }));
}
