/**
 * Convierte la paleta de un tema en variables CSS.
 *
 * Ejemplo: `{ accentDark: "#1557B0" }` -> `{ "--theme-accent-dark": "#1557B0" }`.
 *
 * El layout raíz pone estas variables en <html>, y `globals.css` las enlaza con
 * las clases de Tailwind (`bg-accent-dark`). Así un tema nuevo en
 * `public/themes/<nombre>/manifest.json` cambia toda la app sin tocar un
 * componente. Es una función pura (sin `fs`), por eso se puede probar fácil.
 */
import type { ThemeColors } from "./types";

/** `accentDark` -> `accent-dark` */
function toKebabCase(name: string): string {
  return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

export function themeToCssVariables(
  colors: ThemeColors,
): Record<`--theme-${string}`, string> {
  return Object.fromEntries(
    Object.entries(colors).map(([name, value]) => [
      `--theme-${toKebabCase(name)}`,
      value,
    ]),
  );
}
