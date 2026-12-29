/**
 * Decide CUÁNDO se puede sonar; `synth.ts` sabe CÓMO.
 *
 * Los navegadores no dejan hacer ruido hasta que la persona toca la página.
 * Pero "Llegó" y "Agendar" suenan DESPUÉS de que el servidor contesta, y para
 * entonces el toque ya pasó. Por eso hay dos pasos:
 *
 * 1. `unlock()` DENTRO del toque: enciende el audio, sin sonar todavía.
 * 2. `play()` cuando hay algo que contar, aunque sea un segundo después.
 */
import { playSample, type SoundFiles } from "./samples";
import { SOUND_EFFECTS, type SoundName } from "./sound-effects";
import { playNotes } from "./synth";

/** Un sonido que llega más tarde que esto ya no se relaciona con nada. */
const MAX_DELAY_MS = 400;

export type SoundPlayer = {
  unlock: () => void;
  play: (name: SoundName) => void;
  /** Prepara los archivos del tema; reemplazan a las notas generadas. */
  load: (files: SoundFiles) => void;
};

type SoundPlayerDeps = {
  createContext: () => AudioContext;
  loadSample: (url: string) => Promise<AudioBuffer>;
  isEnabled: () => boolean;
  now: () => number;
};

export function createSoundPlayer({
  createContext,
  loadSample,
  isEnabled,
  now,
}: SoundPlayerDeps): SoundPlayer {
  // Uno solo para toda la app: los navegadores limitan cuántos puede haber.
  let context: AudioContext | null = null;
  let stopCurrent: (() => void) | null = null;
  const samples = new Map<SoundName, AudioBuffer>();
  const requestedUrls = new Map<SoundName, string>();

  return {
    unlock() {
      if (!isEnabled()) return;
      try {
        context ??= createContext();
        // El teléfono lo vuelve a pausar al bloquear la pantalla o recibir una
        // llamada; por eso se intenta en cada toque y no solo en el primero.
        if (context.state !== "running") context.resume().catch(() => {});
      } catch {
        // Sin audio la app funciona igual: un sonido nunca debe romper nada.
      }
    },

    play(name) {
      // Sin `context` nadie ha tocado la página todavía (por ejemplo, al
      // recargar la agenda): no hay nada que sonar.
      if (!context || !isEnabled()) return;
      const activeContext = context;

      const start = () => {
        // Un efecto a la vez: si Mario toca rápido, el nuevo corta al anterior
        // y los volúmenes no se suman.
        stopCurrent?.();
        const sample = samples.get(name);
        stopCurrent = sample
          ? playSample(activeContext, sample)
          : playNotes(activeContext, SOUND_EFFECTS[name]);
      };

      if (activeContext.state === "running") {
        start();
        return;
      }
      // `resume()` puede quedarse esperando hasta el PRÓXIMO toque. Sin este
      // límite, la moneda de hace un minuto sonaría de la nada.
      const requestedAt = now();
      activeContext.resume().then(
        () => {
          if (now() - requestedAt <= MAX_DELAY_MS) start();
        },
        () => {},
      );
    },

    load(files) {
      for (const [key, url] of Object.entries(files)) {
        const name = key as SoundName;
        // React puede llamar a esto más de una vez; no se descarga dos veces.
        if (requestedUrls.get(name) === url) continue;
        requestedUrls.set(name, url);
        loadSample(url).then(
          (sample) => samples.set(name, sample),
          // Archivo perdido o dañado: queda la nota generada, que siempre está.
          (error: unknown) =>
            console.warn(`No se pudo cargar el sonido "${name}".`, error),
        );
      }
    },
  };
}
