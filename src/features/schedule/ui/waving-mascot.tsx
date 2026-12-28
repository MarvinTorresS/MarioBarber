"use client";

/**
 * Mascota del header que saluda cuando Mario la toca.
 *
 * ¿Por qué Motion y no CSS? La animación se dispara al tocar y puede
 * repetirse en cualquier momento; `useAnimate` la lanza desde código sin
 * guardar estado en React (no provoca re-renders). La mascota sigue
 * "flotando" con su animación CSS: Motion mueve el CONTENEDOR y el CSS mueve
 * la imagen de adentro, así no se pisan los `transform`.
 *
 * Solo se anima cuando Mario toca (no al cargar): la pantalla se abre decenas
 * de veces al día y un saludo automático cansaría (skill `animate`, paso 1).
 */
import { useAnimate, useReducedMotion } from "motion/react";

import { Mascot } from "@/components/ui/mascot";
import type { ThemeMascot } from "@/theme/types";

// Curva "ease-out fuerte" recomendada por la skill `animate`.
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

export function WavingMascot({
  mascot,
  size,
}: {
  mascot: ThemeMascot;
  size: number;
}) {
  const [scope, animate] = useAnimate<HTMLSpanElement>();
  const reduceMotion = useReducedMotion();

  function wave() {
    // Con "reducir movimiento" activado en el teléfono, no hay saludo.
    if (reduceMotion || !scope.current) return;
    // Un saltito con un leve vaivén: 500 ms, dentro del "presupuesto de
    // alegría" para algo que pasa pocas veces.
    animate(
      scope.current,
      { y: [0, -12, 0], rotate: [0, -10, 8, -4, 0] },
      { duration: 0.5, ease: EASE_OUT },
    );
  }

  return (
    <button
      type="button"
      onClick={wave}
      aria-label="Saludar a la mascota"
      className="shrink-0 rounded-full"
    >
      <span ref={scope} className="block">
        <Mascot mascot={mascot} size={size} />
      </span>
    </button>
  );
}
