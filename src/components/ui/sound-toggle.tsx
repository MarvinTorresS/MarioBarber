"use client";

/**
 * Botón para silenciar los sonidos. Recuerda la elección en el teléfono.
 *
 * `useSyncExternalStore` conecta React con un dato que vive FUERA de React
 * (aquí, `localStorage`). Su tercer argumento es el valor que usa el servidor,
 * donde no hay `localStorage`: se supone "encendido" y, al cargar en el
 * navegador, React lo corrige sin errores de "hydration mismatch".
 */
import { useSyncExternalStore } from "react";

import { cn } from "@/lib/cn";
import { playSound, soundPreference, unlockSound } from "@/lib/sound";

import { PixelIcon } from "./pixel-icon";

const isEnabledOnServer = () => true;

export function SoundToggle({ className }: { className?: string }) {
  const isEnabled = useSyncExternalStore(
    soundPreference.subscribe,
    soundPreference.isEnabled,
    isEnabledOnServer,
  );

  function toggle() {
    soundPreference.setEnabled(!isEnabled);
    if (isEnabled) return;
    // Al encenderlos suena la moneda: así Mario sabe a qué volumen están.
    unlockSound();
    playSound("coin");
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isEnabled ? "Silenciar sonidos" : "Activar sonidos"}
      className={cn(
        "grid size-12 shrink-0 place-items-center text-white focus-visible:-outline-offset-4",
        className,
      )}
    >
      {/* Mismo fondo que el botón de pausa: se lee sobre cualquier paisaje. */}
      <span className="rounded-lg bg-ink/70 p-1.5">
        <PixelIcon name={isEnabled ? "sound-on" : "sound-off"} cell={2} />
      </span>
    </button>
  );
}
