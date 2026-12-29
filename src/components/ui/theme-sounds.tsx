"use client";

/**
 * Lleva los archivos de sonido del tema (que solo el servidor puede leer) al
 * reproductor, que vive en el navegador. No dibuja nada.
 */
import { useEffect } from "react";

import { loadSounds, type SoundFiles } from "@/lib/sound";

export function ThemeSounds({ files }: { files: SoundFiles }) {
  useEffect(() => {
    loadSounds(files);
  }, [files]);

  return null;
}
