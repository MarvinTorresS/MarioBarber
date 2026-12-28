"use server";

/**
 * Server Actions de la agenda. Igual que en `auth/actions.ts`, corren SOLO en
 * el servidor. Todo lo que llega del navegador se valida otra vez aquí:
 * aunque el botón "Llegó" solo exista en la pantalla de Mario, cualquiera
 * podría llamar a esta función con otros datos.
 */
import { refresh } from "next/cache";
import { z } from "zod";

import { requireBarber } from "@/features/auth/infrastructure/current-barber";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { SupabaseAgendaRepository } from "./infrastructure/supabase-agenda-repository";

export type ActionResult = { ok: true } | { ok: false; message: string };

const appointmentIdSchema = z.uuid();

/** "¡Llegó!": marca la cita como atendida y refresca la agenda. */
export async function markArrived(
  appointmentId: unknown,
): Promise<ActionResult> {
  const parsed = appointmentIdSchema.safeParse(appointmentId);
  if (!parsed.success) {
    return { ok: false, message: "No encontramos esa cita." };
  }

  // Seguridad real: sin sesión de barbero, `requireBarber` manda a /login.
  const barber = await requireBarber();
  const repo = new SupabaseAgendaRepository(
    await createSupabaseServerClient(),
    barber.id,
  );

  try {
    const changed = await repo.markCompleted(parsed.data);
    // Vuelve a ejecutar la página actual en el servidor y le manda a la
    // pantalla la agenda nueva, sin recargar el navegador.
    refresh();
    if (!changed) {
      return {
        ok: false,
        message: "Esa cita ya estaba marcada o fue cancelada.",
      };
    }
    return { ok: true };
  } catch (error) {
    // El detalle técnico va al log del servidor; a Mario, un mensaje claro.
    console.error(error);
    return {
      ok: false,
      message: "No se pudo guardar. Revisa la conexión e inténtalo otra vez.",
    };
  }
}
