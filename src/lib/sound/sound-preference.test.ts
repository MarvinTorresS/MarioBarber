import { describe, expect, it, vi } from "vitest";

import { createSoundPreference } from "./sound-preference";

function createFakeStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
}

describe("createSoundPreference", () => {
  it("starts enabled when nothing was saved", () => {
    const storage = createFakeStorage();

    expect(createSoundPreference(() => storage).isEnabled()).toBe(true);
  });

  it("remembers the choice after reopening the app", () => {
    const storage = createFakeStorage();
    createSoundPreference(() => storage).setEnabled(false);

    // Otra instancia con el mismo almacenamiento = volver a abrir la página.
    expect(createSoundPreference(() => storage).isEnabled()).toBe(false);
  });

  it("notifies subscribers until they unsubscribe", () => {
    const storage = createFakeStorage();
    const preference = createSoundPreference(() => storage);
    const listener = vi.fn();
    const unsubscribe = preference.subscribe(listener);

    preference.setEnabled(false);
    unsubscribe();
    preference.setEnabled(true);

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("still works when the browser blocks storage", () => {
    const preference = createSoundPreference(() => {
      throw new Error("SecurityError");
    });

    preference.setEnabled(false);

    expect(preference.isEnabled()).toBe(false);
  });
});
