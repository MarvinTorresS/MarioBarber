/**
 * Contrato de un tema visual.
 *
 * Cada tema vive en `public/themes/<nombre>/` con un `manifest.json` que cumple
 * esta interfaz. Las rutas de archivos (logo, sprite, sonidos) son relativas a
 * la carpeta del tema; `getThemeManifest()` las convierte en URLs públicas.
 */

import type { SoundName } from "@/lib/sound/sound-effects";

/**
 * Sonidos que un tema puede reemplazar con un archivo. Los que no defina usan
 * las notas generadas de `lib/sound/sound-effects.ts`.
 */
export type ThemeSoundName = SoundName;

export interface ThemeMascot {
  /** Imagen con todos los cuadros de la animación en una sola fila. */
  sprite: string;
  /** Ancho en píxeles de cada cuadro dentro del sprite. */
  frameWidth: number;
  /** Cantidad de cuadros de la animación. */
  frameCount: number;
  /** Cuadros por segundo. */
  fps: number;
  /**
   * Cómo se escala la imagen. "pixelated" (por defecto) mantiene los bordes
   * duros del pixel art; "smooth" suaviza, para ilustraciones como un logo.
   */
  rendering?: "pixelated" | "smooth";
}

/**
 * Paleta del tema. Cada color se convierte en una variable CSS
 * (`primary` -> `--theme-primary`) que Tailwind expone como clase
 * (`bg-primary`, `text-ink`...). Los componentes usan SOLO esas clases,
 * nunca un color escrito a mano; por eso cambiar de tema cambia todo.
 */
export interface ThemeColors {
  /** Acción principal (botón ENTRAR, GUARDAR). */
  primary: string;
  /** Color de marca: header y detalles. */
  accent: string;
  /** Azul más oscuro: foco, bordes de énfasis. */
  accentDark: string;
  /** Confirmar o "¡Llegó!". */
  success: string;
  /** Monedas y destacados. */
  coin: string;
  /** Sombra o detalle de la moneda. */
  coinDark: string;
  /** Texto y bordes. */
  ink: string;
  /** Texto secundario. */
  muted: string;
  /** Fondo de pantalla. */
  background: string;
  /** Fondo de tarjetas. */
  surface: string;
}

export interface ThemeManifest {
  name: string;
  logo: string;
  mascot: ThemeMascot;
  sounds: Partial<Record<ThemeSoundName, string>>;
  colors: ThemeColors;
}

/**
 * Lo que un tema puede sobrescribir: cualquier campo, y dentro de los objetos
 * anidados cualquier subcampo. Lo que falte se toma del tema 'default'.
 */
export type ThemeManifestOverride = Partial<
  Omit<ThemeManifest, "mascot" | "colors">
> & {
  mascot?: Partial<ThemeMascot>;
  colors?: Partial<ThemeColors>;
};
