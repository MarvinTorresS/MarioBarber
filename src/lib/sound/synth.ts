/**
 * Convierte una partitura (`sound-effects.ts`) en sonido con la Web Audio API.
 *
 * Web Audio funciona como los cables de un equipo de música: se conectan
 * piezas ("nodos") en cadena y el sonido viaja por ellas.
 *
 *   oscilador (la nota) ─> ganancia (su volumen) ─┐
 *   oscilador (la nota) ─> ganancia (su volumen) ─┴> volumen general ─> altavoz
 *
 * Todo se agenda por adelantado con el reloj del audio (`currentTime`), que es
 * mucho más preciso que `setTimeout`.
 */
import type { Note } from "./sound-effects";

/** Volumen general: los efectos acompañan, no compiten con la conversación. */
const MASTER_VOLUME = 0.6;
/** Subir de golpe el volumen produce un "clic"; 5 ms bastan para evitarlo. */
const ATTACK_SECONDS = 0.005;
/** Una curva exponencial nunca llega a 0; esto ya no se oye. */
const SILENCE = 0.001;

/** Agenda todas las notas y devuelve una función para cortarlas antes. */
export function playNotes(
  context: BaseAudioContext,
  notes: readonly Note[],
): () => void {
  const master = context.createGain();
  master.gain.value = MASTER_VOLUME;
  master.connect(context.destination);

  for (const note of notes) {
    playNote(context, note, master);
  }

  return () => master.disconnect();
}

function playNote(context: BaseAudioContext, note: Note, output: AudioNode) {
  const start = context.currentTime + note.at;
  const end = start + note.duration;

  const oscillator = context.createOscillator();
  oscillator.type = note.wave;
  oscillator.frequency.setValueAtTime(note.frequency, start);
  if (note.slideTo) {
    oscillator.frequency.exponentialRampToValueAtTime(note.slideTo, end);
  }

  // La "envolvente": sube rápido y se apaga poco a poco, como una campanita.
  const envelope = context.createGain();
  envelope.gain.setValueAtTime(0, start);
  envelope.gain.linearRampToValueAtTime(note.volume, start + ATTACK_SECONDS);
  envelope.gain.exponentialRampToValueAtTime(SILENCE, end);

  oscillator.connect(envelope).connect(output);
  oscillator.start(start);
  // Un oscilador detenido ya no se usa: el navegador lo libera solo.
  oscillator.stop(end);
}
