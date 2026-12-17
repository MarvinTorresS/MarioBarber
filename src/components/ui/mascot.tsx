/**
 * Mascota del tema.
 *
 * Es un HUECO: el dibujo viene de `public/themes/<tema>/` (campo `mascot` del
 * manifiesto), no del código. Así cada tema pone su propia mascota.
 *
 * Hoy se anima como hoja de cuadros (sprite). Más adelante se podrá reemplazar
 * por una animación de Rive; el primer cuadro de esta hoja quedará como imagen
 * estática de respaldo (es también lo que se ve con "movimiento reducido").
 */
import type { CSSProperties } from "react";

import type { ThemeMascot } from "@/theme/types";

type MascotProps = {
  mascot: ThemeMascot;
  /** Lado del cuadro en pantalla, en px. */
  size?: number;
  className?: string;
};

export function Mascot({ mascot, size = 96, className }: MascotProps) {
  const { sprite, frameCount, fps, rendering = "pixelated" } = mascot;
  // Con un solo cuadro no hay hoja que recorrer: en su lugar la mascota
  // "flota" suavemente para que se sienta viva.
  const motionClass = frameCount > 1 ? "mascot--sprite" : "mascot--float";
  const renderClass =
    rendering === "smooth" ? "mascot--smooth" : "mascot--pixelated";
  const style = {
    width: size,
    height: size,
    backgroundImage: `url(${sprite})`,
    // La hoja entera mide `frameCount` cuadros de ancho.
    backgroundSize: `${size * frameCount}px ${size}px`,
    "--mascot-shift": `${-size * frameCount}px`,
    "--mascot-duration": `${frameCount / fps}s`,
    "--mascot-frames": frameCount,
  } as CSSProperties;

  // Decorativa: no aporta información, así que se oculta a lectores de pantalla.
  return (
    <div
      aria-hidden="true"
      className={`mascot ${motionClass} ${renderClass} ${className ?? ""}`}
      style={style}
    />
  );
}
