/**
 * Los efectos de sonido, escritos como DATOS (una "partitura").
 *
 * No hay archivos de audio: cada efecto es una lista de notas que el navegador
 * genera al momento (ver `synth.ts`). Pesa casi nada, funciona sin conexión y
 * cambiar un sonido es cambiar un número. Para agregar uno basta con sumar su
 * nombre y sus notas aquí.
 *
 * Melodías ORIGINALES: suenan a consola de 8 bits por el tipo de onda, pero no
 * copian las de ningún juego.
 */

/**
 * - `booked`: una cita quedó agendada.
 * - `coin`: Mario tocó "Llegó" y se guardó (gana una moneda).
 * - `jump`: la brochita del header salta.
 * - `error`: algo no se pudo guardar.
 */
export type SoundName = "booked" | "coin" | "jump" | "error";

export type Note = {
  /** Forma de la onda: `square` suena a consola vieja; `triangle`, más suave. */
  wave: "square" | "triangle";
  /** Frecuencia en hercios: más alta = más aguda. */
  frequency: number;
  /** Si está, la nota "resbala" hasta esta frecuencia mientras suena. */
  slideTo?: number;
  /** Segundos desde que empieza el efecto. */
  at: number;
  /** Cuántos segundos tarda en apagarse. */
  duration: number;
  /** De 0 a 1. */
  volume: number;
};

// Notas musicales con su frecuencia, para que las melodías se puedan leer.
const B3 = 246.94;
const E4 = 329.63;
const F4 = 349.23;
const A4 = 440;
const C5 = 523.25;
const F5 = 698.46;
const C6 = 1046.5;
const A6 = 1760;

export const SOUND_EFFECTS: Readonly<Record<SoundName, readonly Note[]>> = {
  // Sube y se queda arriba: el oído lo entiende como "¡logrado!".
  booked: [
    { wave: "square", frequency: F4, at: 0, duration: 0.1, volume: 0.35 },
    { wave: "square", frequency: C5, at: 0.09, duration: 0.1, volume: 0.35 },
    { wave: "square", frequency: A4, at: 0.18, duration: 0.1, volume: 0.35 },
    { wave: "square", frequency: F5, at: 0.27, duration: 0.32, volume: 0.35 },
    // Una segunda voz más grave le da cuerpo al final.
    { wave: "triangle", frequency: A4, at: 0.27, duration: 0.32, volume: 0.28 },
  ],
  // Dos notas agudas: la segunda se queda vibrando como metal.
  coin: [
    { wave: "square", frequency: C6, at: 0, duration: 0.07, volume: 0.3 },
    { wave: "square", frequency: A6, at: 0.06, duration: 0.28, volume: 0.3 },
  ],
  // Sigue al dibujo: sube mientras la brochita sube y baja cuando cae.
  jump: [
    {
      wave: "triangle",
      frequency: 260,
      slideTo: 640,
      at: 0,
      duration: 0.22,
      volume: 0.6,
    },
    {
      wave: "triangle",
      frequency: 600,
      slideTo: 300,
      at: 0.2,
      duration: 0.2,
      volume: 0.35,
    },
  ],
  // Baja y es más grave: avisa sin sonar a alarma frente a un cliente.
  error: [
    { wave: "square", frequency: E4, at: 0, duration: 0.14, volume: 0.3 },
    { wave: "square", frequency: B3, at: 0.13, duration: 0.24, volume: 0.3 },
  ],
};
