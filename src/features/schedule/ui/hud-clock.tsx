"use client";

/**
 * Reloj del HUD. Es el único dato del header que cambia solo, por eso es el
 * único Client Component ahí.
 *
 * Empieza con la hora que calculó el servidor (`initial`): así el HTML del
 * servidor y el primer render del navegador coinciden (sin "hydration
 * mismatch"). Después se actualiza cada 15 s; la hora muestra minutos, así
 * que nunca se atrasa más de 15 s.
 */
import { useEffect, useState } from "react";

import { formatTime } from "@/features/booking/ui/format";

const TICK_MS = 15_000;

export function HudClock({ initial }: { initial: string }) {
  const [time, setTime] = useState(initial);

  useEffect(() => {
    const id = setInterval(() => setTime(formatTime(new Date())), TICK_MS);
    // Limpieza: al salir de la pantalla se detiene el intervalo.
    return () => clearInterval(id);
  }, []);

  return <time>{time}</time>;
}
