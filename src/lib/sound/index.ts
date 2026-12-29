/**
 * Punto de entrada de los sonidos: aquí se juntan las piezas con las del
 * navegador de verdad. El resto de la app solo usa lo que se exporta aquí.
 *
 *   sound-effects     qué notas tiene cada sonido (datos)
 *   synth             cómo se convierten en audio
 *   samples           archivos del tema que reemplazan a esas notas
 *   sound-player      cuándo se puede sonar
 *   sound-preference  si Mario los quiere oír
 */
import { loadSample } from "./samples";
import { createSoundPlayer } from "./sound-player";
import { createSoundPreference } from "./sound-preference";

export type { SoundFiles } from "./samples";

export const soundPreference = createSoundPreference(() => window.localStorage);

const player = createSoundPlayer({
  createContext: createAmbientContext,
  loadSample,
  isEnabled: soundPreference.isEnabled,
  now: () => performance.now(),
});

/** Llamar DENTRO de un toque (`onClick`, `onSubmit`): habilita el audio. */
export const unlockSound = player.unlock;

/** Hace sonar un efecto. Si no se puede (silencio, sin toque), no hace nada. */
export const playSound = player.play;

/** Prepara los archivos de sonido del tema activo. */
export const loadSounds = player.load;

function createAmbientContext(): AudioContext {
  // En iPhone, "ambient" significa: respeta el interruptor de silencio y no
  // corta la música que Mario tenga puesta. TypeScript aún no conoce esta API
  // y otros navegadores no la tienen, por eso se comprueba antes de usarla.
  const { audioSession } = navigator as Navigator & {
    audioSession?: { type: string };
  };
  if (audioSession) audioSession.type = "ambient";

  return new AudioContext();
}
