import { describe, expect, it } from "vitest";

import { type Note, SOUND_EFFECTS } from "./sound-effects";

const effects = Object.entries(SOUND_EFFECTS);

const endsAt = (note: Note) => note.at + note.duration;

/** Volumen total de las notas que suenan a la vez cuando empieza `note`. */
function volumeAtStartOf(note: Note, notes: readonly Note[]): number {
  return notes
    .filter((other) => other.at <= note.at && endsAt(other) > note.at)
    .reduce((total, other) => total + other.volume, 0);
}

describe("SOUND_EFFECTS", () => {
  it.each(effects)("%s starts right away and stays short", (_name, notes) => {
    expect(Math.min(...notes.map((note) => note.at))).toBe(0);
    expect(Math.max(...notes.map(endsAt))).toBeLessThanOrEqual(0.6);
  });

  // Más de 1 satura el altavoz y se oye "roto".
  it.each(effects)("%s never exceeds the maximum volume", (_name, notes) => {
    for (const note of notes) {
      expect(volumeAtStartOf(note, notes)).toBeLessThanOrEqual(1);
    }
  });
});
