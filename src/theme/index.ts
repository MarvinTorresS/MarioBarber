/**
 * Carga del tema visual activo.
 *
 * Patrón: principio abierto/cerrado (OCP).
 * - El código de la app depende solo del contrato `ThemeManifest`, nunca de un
 *   tema concreto. Está CERRADO a modificaciones: cambiar de apariencia no toca
 *   ningún componente.
 * - Los temas están ABIERTOS a extensión: para crear uno nuevo basta con añadir
 *   `public/themes/<nombre>/manifest.json` y elegirlo con la variable de entorno
 *   `NEXT_PUBLIC_THEME=<nombre>`.
 * - El tema 'default' (versionado en git) es la base. Un tema adicional solo
 *   declara lo que quiere cambiar; todo lo que no defina se hereda de 'default'.
 *   Así el tema 'local' (ignorado por git, pensado para recursos privados del
 *   negocio) puede ser tan pequeño como un logo y un color.
 *
 * Este módulo usa `fs`, por lo que solo debe ejecutarse en el servidor
 * (Server Components, route handlers o scripts de build).
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import defaultManifestJson from "../../public/themes/default/manifest.json";
import type { ThemeManifest, ThemeManifestOverride } from "./types";

export type { ThemeManifest, ThemeManifestOverride } from "./types";

export const DEFAULT_THEME = "default";

/** Carpeta pública donde viven los temas (servida por Next.js en `/themes`). */
const THEMES_DIR = path.join(process.cwd(), "public", "themes");

/** Solo se aceptan nombres simples para evitar rutas como `../../secreto`. */
const THEME_NAME_PATTERN = /^[a-z0-9_-]+$/i;

/** Una ruta ya es absoluta si empieza con `/` o tiene esquema (`https:`, `data:`). */
function isAbsoluteUrl(value: string): boolean {
  return value.startsWith("/") || /^[a-z][a-z0-9+.-]*:/i.test(value);
}

function toPublicUrl(themeName: string, file: string): string {
  return isAbsoluteUrl(file) ? file : `/themes/${themeName}/${file}`;
}

/**
 * Convierte las rutas relativas de un manifiesto (parcial o completo) en URLs
 * públicas de su propia carpeta. Se hace ANTES de fusionar para que cada
 * recurso apunte al tema que realmente lo aporta.
 */
export function resolveAssetUrls<T extends ThemeManifestOverride>(
  manifest: T,
  themeName: string,
): T {
  const resolved: T = { ...manifest };

  if (manifest.logo) {
    resolved.logo = toPublicUrl(themeName, manifest.logo);
  }
  if (manifest.mascot?.sprite) {
    resolved.mascot = {
      ...manifest.mascot,
      sprite: toPublicUrl(themeName, manifest.mascot.sprite),
    };
  }
  if (manifest.sounds) {
    resolved.sounds = Object.fromEntries(
      Object.entries(manifest.sounds)
        .filter((entry): entry is [string, string] => Boolean(entry[1]))
        .map(([sound, file]) => [sound, toPublicUrl(themeName, file)]),
    );
  }

  return resolved;
}

/**
 * Fusiona un tema parcial sobre uno completo. Los objetos anidados se fusionan
 * campo por campo, de modo que sobrescribir `colors.primary` conserva
 * `colors.accent` y `colors.background` del tema base.
 */
export function mergeThemeManifest(
  base: ThemeManifest,
  override: ThemeManifestOverride,
): ThemeManifest {
  return {
    name: override.name ?? base.name,
    logo: override.logo ?? base.logo,
    mascot: { ...base.mascot, ...override.mascot },
    sounds: { ...base.sounds, ...override.sounds },
    colors: { ...base.colors, ...override.colors },
  };
}

/** Lee el manifiesto de un tema desde disco; devuelve `null` si no existe. */
function readThemeOverride(themeName: string): ThemeManifestOverride | null {
  const file = path.join(THEMES_DIR, themeName, "manifest.json");
  if (!existsSync(file)) {
    return null;
  }
  return JSON.parse(readFileSync(file, "utf8")) as ThemeManifestOverride;
}

/**
 * Cambia la mascota por una imagen alojada fuera del repositorio (por ejemplo,
 * en Supabase Storage). Sirve para mostrar en la app publicada un dibujo
 * privado que no se sube a git.
 *
 * Solo acepta direcciones `https:`. Si falta o es inválida, el tema queda como
 * estaba: por un dibujo mal configurado no vale la pena tumbar la app.
 */
export function withHostedMascot(
  manifest: ThemeManifest,
  mascotUrl: string | undefined,
): ThemeManifest {
  const url = mascotUrl?.trim();
  if (!url) return manifest;

  if (!URL.canParse(url) || new URL(url).protocol !== "https:") {
    console.warn(
      "NEXT_PUBLIC_THEME_MASCOT_URL no es una dirección https válida; se usa la mascota del tema.",
    );
    return manifest;
  }

  return {
    ...manifest,
    mascot: {
      // `href` ya viene codificada (sin espacios), lista para usarse en CSS.
      sprite: new URL(url).href,
      // Una ilustración suelta, no una hoja de cuadros: un solo cuadro.
      frameWidth: 512,
      frameCount: 1,
      fps: 1,
      rendering: "smooth",
    },
  };
}

/**
 * Manifiesto que usa la app: el tema elegido con `NEXT_PUBLIC_THEME` y, si
 * existe, la mascota de `NEXT_PUBLIC_THEME_MASCOT_URL`.
 */
export function getThemeManifest(themeName?: string): ThemeManifest {
  return withHostedMascot(
    loadThemeManifest(themeName),
    // Escrita literal para que Next.js la reemplace al compilar (ver lib/env.ts).
    process.env.NEXT_PUBLIC_THEME_MASCOT_URL,
  );
}

/**
 * Devuelve el manifiesto del tema activo, completado con los valores de
 * 'default'. Si el tema pedido no existe o su nombre no es válido, se usa
 * 'default' tal cual.
 */
function loadThemeManifest(
  themeName: string = process.env.NEXT_PUBLIC_THEME || DEFAULT_THEME,
): ThemeManifest {
  const base = resolveAssetUrls(
    defaultManifestJson as ThemeManifest,
    DEFAULT_THEME,
  );

  if (themeName === DEFAULT_THEME || !THEME_NAME_PATTERN.test(themeName)) {
    return base;
  }

  const override = readThemeOverride(themeName);
  if (!override) {
    return base;
  }

  return mergeThemeManifest(base, resolveAssetUrls(override, themeName));
}
