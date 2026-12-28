import { describe, expect, it, vi } from "vitest";

import type { AgendaRepository } from "./ports";
import { getDayAgenda } from "./get-day-agenda";

/**
 * Repositorio falso en memoria: el caso de uso no nota la diferencia con
 * Supabase. `vi.fn` además nos deja revisar con qué lo llamaron.
 */
function fakeRepo(): AgendaRepository {
  return {
    listWorkingHours: vi.fn(async () => [
      { weekday: 1 as const, startTime: "09:00", endTime: "10:00" },
    ]),
    listAppointments: vi.fn(async () => []),
    listBlocks: vi.fn(async () => []),
    markCompleted: vi.fn(async () => true),
  };
}

describe("getDayAgenda", () => {
  it("pide al repositorio el día completo en hora de Costa Rica", async () => {
    const repo = fakeRepo();
    await getDayAgenda(repo, {
      date: "2026-12-21",
      now: new Date("2026-12-20T12:00:00-06:00"),
    });
    expect(repo.listAppointments).toHaveBeenCalledWith({
      start: new Date("2026-12-21T06:00:00Z"),
      end: new Date("2026-12-22T06:00:00Z"),
    });
  });

  it("arma las filas con el dominio", async () => {
    const agenda = await getDayAgenda(fakeRepo(), {
      date: "2026-12-21",
      now: new Date("2026-12-20T12:00:00-06:00"),
    });
    expect(agenda?.rows.map((r) => r.kind)).toEqual(["free", "free"]);
  });

  it("no consulta nada si la fecha es inválida", async () => {
    const repo = fakeRepo();
    const agenda = await getDayAgenda(repo, {
      date: "nope",
      now: new Date(),
    });
    expect(agenda).toBeNull();
    expect(repo.listWorkingHours).not.toHaveBeenCalled();
  });
});
