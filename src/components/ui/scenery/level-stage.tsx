"use client";

/**
 * El "director" del header: decide qué nivel se ve y cuándo pasar al siguiente.
 *
 * No hay `setInterval`: el reloj es el propio CSS. El telón (`.level-curtain`)
 * dura lo mismo que un nivel y, cuando termina de cerrarse, el navegador
 * dispara `animationend`; ahí se cambia de nivel. Con un temporizador aparte
 * habría dos relojes que podrían desfasarse.
 *
 * `key={index}` hace que React desmonte el nivel viejo y monte uno nuevo, y
 * por eso sus animaciones empiezan desde cero.
 *
 * Con "reducir movimiento" el telón no se anima, `animationend` nunca llega y
 * el header se queda quieto en el nivel 1.
 */
import { type AnimationEvent, type ReactNode, useState } from "react";
import { flushSync } from "react-dom";

import { PixelIcon } from "../pixel-icon";
import { TappableWalker } from "../tappable-walker";

export type Level = {
  name: string;
  /** Ya dibujado en el servidor; este componente solo lo muestra. */
  scene: ReactNode;
};

export function LevelStage({ levels }: { levels: readonly Level[] }) {
  const [index, setIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const level = levels[index];

  function goToNextLevel(event: AnimationEvent) {
    // `animationend` "burbujea": aquí también llegan los de los hijos.
    if (event.animationName !== "level-curtain") return;
    // `flushSync` aplica el cambio ANTES de que el navegador pinte el próximo
    // cuadro; sin él podría verse un parpadeo del nivel viejo sin telón.
    // `%` hace que después del último nivel se vuelva al primero.
    flushSync(() => setIndex((current) => (current + 1) % levels.length));
  }

  if (!level) return null;

  return (
    <>
      <div key={index} className="level-stage" data-paused={isPaused}>
        <div aria-hidden="true">{level.scene}</div>
        {/* Fuera de la pista, así no se va con el recorrido. */}
        <div className="level-walker absolute inset-x-0 bottom-[35px]">
          {/* `w-fit`: sin esto el botón mediría todo el ancho del header. */}
          <div className="w-fit">
            <TappableWalker />
          </div>
        </div>
        <div
          aria-hidden="true"
          className="level-curtain absolute inset-0 bg-ink"
          onAnimationEnd={goToNextLevel}
        >
          <p className="level-title absolute inset-x-0 bottom-7 text-center font-pixel text-xl leading-tight text-white uppercase">
            <span className="block text-coin">Nivel {index + 1}</span>
            {level.name}
          </p>
          {/* Orilla del telón con las rayas de un poste de barbería. */}
          <div className="pole-stripes absolute inset-y-0 left-full w-8 border-x-[3px] border-ink" />
        </div>
      </div>
      {/* Lo que se mueve solo por más de 5 s debe poder detenerse (WCAG 2.2.2).
          `z-20` lo pone encima de la capa del HUD, que si no taparía el toque. */}
      <button
        type="button"
        onClick={() => setIsPaused((paused) => !paused)}
        aria-label={isPaused ? "Reanudar animación" : "Pausar animación"}
        className="pointer-events-auto absolute top-[env(safe-area-inset-top)] right-0 z-20 grid size-12 place-items-center text-white focus-visible:-outline-offset-4 motion-reduce:hidden"
      >
        {/* Fondo oscuro propio: el ícono blanco se perdería sobre una nube. */}
        <span className="rounded-lg bg-ink/70 p-1.5">
          <PixelIcon name={isPaused ? "play" : "pause"} cell={2} />
        </span>
      </button>
    </>
  );
}
