"use client";

/**
 * Lleva los archivos de sonido del tema (que solo el servidor puede leer) al
 * reproductor, que vive en el navegador. No dibuja nada.
 *
 * También habilita el audio con cualquier toque en el panel: el sonido de una
 * cita en línea no nace de un botón, llega solo, y sin un toque previo el
 * navegador lo bloquearía.
 */
import { useEffect } from "react";

import { loadSounds, unlockSound, type SoundFiles } from "@/lib/sound";

export function ThemeSounds({ files }: { files: SoundFiles }) {
  useEffect(() => {
    loadSounds(files);
  }, [files]);

  useEffect(() => {
    document.addEventListener("click", unlockSound);
    return () => document.removeEventListener("click", unlockSound);
  }, []);

  return null;
}
