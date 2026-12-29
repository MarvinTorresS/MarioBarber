/**
 * Preferencia "sonidos encendidos o apagados", guardada en el teléfono.
 *
 * Va en `localStorage` y no en la base de datos porque es del APARATO, no de
 * la cuenta: Mario puede querer silencio en el teléfono y sonido en la tablet.
 *
 * Tiene la forma que pide `useSyncExternalStore` de React (`subscribe` + leer
 * el valor), así cualquier botón en pantalla se entera cuando cambia.
 */
export type SoundPreference = {
  isEnabled: () => boolean;
  setEnabled: (enabled: boolean) => void;
  subscribe: (listener: () => void) => () => void;
};

const STORAGE_KEY = "mario-barber:sounds";

/**
 * Recibe el almacenamiento como función en vez de usar `localStorage` directo:
 * en las pruebas se pasa uno falso, y en el servidor (donde no existe) nadie
 * lo toca al importar el archivo.
 */
export function createSoundPreference(
  getStorage: () => Pick<Storage, "getItem" | "setItem">,
): SoundPreference {
  const listeners = new Set<() => void>();
  // Respaldo por si el navegador bloquea el almacenamiento: el botón sigue
  // funcionando, aunque la elección se pierda al cerrar la página.
  let fallback = true;

  return {
    isEnabled() {
      try {
        const saved = getStorage().getItem(STORAGE_KEY);
        return saved === null ? fallback : saved === "on";
      } catch {
        return fallback;
      }
    },
    setEnabled(enabled) {
      fallback = enabled;
      try {
        getStorage().setItem(STORAGE_KEY, enabled ? "on" : "off");
      } catch {
        // Sin almacenamiento queda `fallback`.
      }
      listeners.forEach((listener) => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
