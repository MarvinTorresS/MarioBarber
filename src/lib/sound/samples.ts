/**
 * Sonidos que vienen de un ARCHIVO del tema, en vez de las notas generadas.
 *
 * Se descargan y se convierten a audio al abrir el panel, no al tocar: si se
 * hiciera en el toque, el primer sonido llegaría tarde.
 */
import type { SoundName } from "./sound-effects";

/** Volumen al que se lleva todo archivo, parecido al de las notas generadas. */
const TARGET_PEAK = 0.35;

/** Qué archivo usa cada sonido. Los que falten usan sus notas. */
export type SoundFiles = Partial<Record<SoundName, string>>;

export async function loadSample(url: string): Promise<AudioBuffer> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  // Un contexto "offline" sirve para decodificar sin que nadie haya tocado la
  // página: no está conectado al altavoz, así que el navegador lo permite.
  const decoder = new OfflineAudioContext(1, 1, 44_100);
  return decoder.decodeAudioData(await response.arrayBuffer());
}

/**
 * Cuánto subir o bajar un archivo para que su punto más fuerte quede en
 * `TARGET_PEAK`. Cada archivo viene grabado a un volumen distinto; sin esto,
 * uno casi no se oiría y otro asustaría.
 */
export function gainFor(channels: readonly Float32Array[]): number {
  let peak = 0;
  for (const channel of channels) {
    for (const value of channel) peak = Math.max(peak, Math.abs(value));
  }
  return peak === 0 ? 0 : TARGET_PEAK / peak;
}

/** Suena el archivo y devuelve una función para cortarlo antes. */
export function playSample(
  context: BaseAudioContext,
  buffer: AudioBuffer,
): () => void {
  const source = context.createBufferSource();
  source.buffer = buffer;

  const volume = context.createGain();
  volume.gain.value = gainFor(
    Array.from({ length: buffer.numberOfChannels }, (_, index) =>
      buffer.getChannelData(index),
    ),
  );

  source.connect(volume).connect(context.destination);
  source.start();
  return () => volume.disconnect();
}
