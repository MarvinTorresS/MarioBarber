"use client";

/**
 * La brochita del header. Sola camina y da saltitos (CSS); si Mario la toca,
 * da un salto con impulso y aterrizaje, y suelta una estrella (Motion).
 *
 * Tres elementos anidados, cada uno con UN movimiento, para que los
 * `transform` no se pisen entre sí:
 *   botón (Motion: salto al tocar)
 *     └ .walker-hop (CSS: saltito cada 4 s)
 *         └ cuadros A/B (CSS: patas)
 * La caminata hasta la puerta la hace el contenedor de afuera
 * (`.level-walker`, en scenery/level-stage.tsx).
 */
import { useAnimate, useReducedMotion } from "motion/react";

import { playSound, unlockSound } from "@/lib/sound";

import { PixelIcon } from "./pixel-icon";

// Curvas de la skill `animate`: ease-out fuerte para subir...
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
// ...y ease-in para caer: aquí imita la gravedad (acelera al bajar), que es
// justo lo que el ojo espera de algo que cae.
const GRAVITY = [0.55, 0, 1, 0.45] as const;

export function TappableWalker() {
  const [scope, animate] = useAnimate<HTMLButtonElement>();
  const reduceMotion = useReducedMotion();

  async function jump() {
    unlockSound();
    playSound("jump");
    // Estrella: aparece y sube. Con "reducir movimiento" solo aparece/desaparece.
    animate(
      ".walker-star",
      reduceMotion
        ? { opacity: [0, 1, 0] }
        : { opacity: [0, 1, 0], y: [0, -28], scale: [0.6, 1.2] },
      { duration: 0.6, ease: EASE_OUT },
    );
    if (reduceMotion) return;

    const body = ".walker-body";
    // Un salto "de dibujo animado" en 4 tiempos. Sin giros: se lee como un
    // salto real porque respeta lo que hace un cuerpo de verdad.
    // 1) Anticipación: se agacha un poco antes de saltar (toma impulso).
    await animate(
      body,
      { scaleY: 0.8, scaleX: 1.15, y: 0 },
      { duration: 0.08, ease: "easeOut" },
    );
    // 2) Subida: se estira mientras sube y frena arriba (ease-out).
    await animate(
      body,
      { y: -44, scaleY: 1.1, scaleX: 0.92 },
      { duration: 0.28, ease: EASE_OUT },
    );
    // 3) Caída: vuelve a su forma y acelera al bajar, como con gravedad.
    await animate(
      body,
      { y: 0, scaleY: 1, scaleX: 1 },
      { duration: 0.24, ease: GRAVITY },
    );
    // 4) Aterrizaje: un aplastón leve que rebota a su forma (squash).
    await animate(
      body,
      { scaleY: [0.85, 1], scaleX: [1.1, 1] },
      { duration: 0.16, ease: EASE_OUT },
    );
  }

  return (
    <button
      ref={scope}
      type="button"
      onClick={jump}
      aria-label="Hacer saltar a la brochita"
      // `pointer-events-auto`: el paisaje entero ignora los toques, salvo ella.
      // `p-2` agranda el área táctil a ~48 px sin agrandar el dibujo.
      className="pointer-events-auto relative -m-2 block p-2"
    >
      <PixelIcon
        name="star"
        cell={2}
        className="walker-star pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 opacity-0"
      />
      <span className="walker-body block origin-bottom">
        <span className="walker-hop relative block">
          <PixelIcon name="walker-a" cell={3} className="frame-a" />
          <PixelIcon
            name="walker-b"
            cell={3}
            className="frame-b absolute inset-0"
          />
        </span>
      </span>
    </button>
  );
}
