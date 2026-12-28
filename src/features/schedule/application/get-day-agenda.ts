/**
 * Caso de uso: armar la agenda de un día para el panel de Mario.
 *
 * Orquesta, pero no decide: pide los datos al repositorio y le delega toda la
 * lógica al dominio (`buildDayAgenda`). Así cada capa tiene UNA razón para
 * cambiar (principio de responsabilidad única).
 */
import { businessDayRange } from "@/features/booking/domain/business-time";

import { buildDayAgenda } from "../domain/day-agenda";
import type { DayAgenda } from "../domain/types";
import type { AgendaRepository } from "./ports";

export async function getDayAgenda(
  repo: AgendaRepository,
  { date, now }: { date: string; now: Date },
): Promise<DayAgenda | null> {
  const range = businessDayRange(date);
  if (!range) return null;

  // Las tres consultas no dependen entre sí: con `Promise.all` salen al mismo
  // tiempo y esperamos lo que tarde la más lenta, no la suma de las tres.
  const [workingHours, appointments, blocks] = await Promise.all([
    repo.listWorkingHours(),
    repo.listAppointments(range),
    repo.listBlocks(range),
  ]);

  return buildDayAgenda({ date, workingHours, appointments, blocks, now });
}
