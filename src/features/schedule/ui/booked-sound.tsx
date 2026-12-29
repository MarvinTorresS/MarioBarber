"use client";

/**
 * Suena al llegar a la agenda con una cita recién guardada. No dibuja nada.
 *
 * ¿Por qué aquí y no en el formulario? Si todo sale bien, el servidor redirige
 * y el formulario desaparece sin recibir respuesta. Esta pantalla es la
 * primera que sabe que la cita quedó, y suena junto con el aviso "¡Listo!".
 */
import { useEffect } from "react";

import { playSound } from "@/lib/sound";

/**
 * Citas ya anunciadas. Vive fuera del componente porque Next conserva las
 * páginas visitadas (`cacheComponents`) y repite los efectos al volver a ellas:
 * sin esta lista, el botón "atrás" haría sonar otra vez la misma cita.
 */
const announcedIds = new Set<string>();

export function BookedSound({ appointmentId }: { appointmentId: string }) {
  useEffect(() => {
    if (announcedIds.has(appointmentId)) return;
    announcedIds.add(appointmentId);
    playSound("booked");
  }, [appointmentId]);

  return null;
}
