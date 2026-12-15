/**
 * Contrato de un tema visual.
 *
 * Cada tema vive en `public/themes/<nombre>/` con un `manifest.json` que cumple
 * esta interfaz. Las rutas de archivos (logo, sprite, sonidos) son relativas a
 * la carpeta del tema; `getThemeManifest()` las convierte en URLs públicas.
 */

/** Sonidos que la interfaz sabe reproducir. Un tema puede definir solo algunos. */
export type ThemeSoundName = "coin" | "confirm" | "click";

export interface ThemeMascot {
  /** Imagen con todos los cuadros de la animación en una sola fila. */
  sprite: string;
  /** Ancho en píxeles de cada cuadro dentro del sprite. */
  frameWidth: number;
  /** Cantidad de cuadros de la animación. */
  frameCount: number;
  /** Cuadros por segundo. */
  fps: number;
}

export interface ThemeColors {
  primary: string;
  accent: string;
  background: string;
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
