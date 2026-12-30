import { describe, expect, it } from "vitest";

import { ADMIN_BOOKING_POLICY } from "./booking-rules";
import {
  generateAvailableSlots,
  isSlotAvailable,
  rangesOverlap,
} from "./slots";
import type { ExistingAppointment, TimeBlock, WorkingHours } from "./types";

/**
 * Crea un instante a partir de una hora de Costa Rica (UTC-6).
 * Escribir las horas en hora local hace que los tests se lean como los
 * pensaría Mario: "una cita a las 10:00", no "a las 16:00Z".
 */
function cr(date: string, time: string): Date {
  return new Date(`${date}T${time}:00-06:00`);
}

/** Pasa una lista de instantes a "HH:mm" de Costa Rica para comparar fácilmente. */
function toCrTimes(dates: Date[]): string[] {
  return dates.map((d) =>
    new Intl.DateTimeFormat("es-CR", {
      timeZone: "America/Costa_Rica",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(d),
  );
}

// El 16 de diciembre de 2026 es miércoles (weekday 3).
const DAY = "2026-12-16";
// `now` fijo: el día anterior a las 08:00, para que el aviso mínimo no estorbe.
const NOW = cr("2026-12-15", "08:00");
const WEDNESDAY_9_TO_12: WorkingHours[] = [
  { weekday: 3, startTime: "09:00", endTime: "12:00" },
];

/** Datos base de cada caso; cada test cambia solo lo que le interesa. */
function baseInput() {
  return {
    date: DAY,
    serviceDurationMinutes: 30,
    workingHours: WEDNESDAY_9_TO_12,
    blocks: [] as TimeBlock[],
    appointments: [] as ExistingAppointment[],
    now: NOW,
  };
}

describe("rangesOverlap", () => {
  it("no considera choque dos intervalos que solo se tocan en el borde", () => {
    const a = { start: cr(DAY, "10:00"), end: cr(DAY, "10:30") };
    const b = { start: cr(DAY, "10:30"), end: cr(DAY, "11:00") };
    expect(rangesOverlap(a, b)).toBe(false);
    expect(rangesOverlap(b, a)).toBe(false);
  });

  it("detecta un solapamiento parcial", () => {
    const a = { start: cr(DAY, "10:00"), end: cr(DAY, "10:30") };
    const b = { start: cr(DAY, "10:15"), end: cr(DAY, "10:45") };
    expect(rangesOverlap(a, b)).toBe(true);
  });
});

describe("generateAvailableSlots", () => {
  it("devuelve [] si ese día no hay horario", () => {
    // El 20 de diciembre de 2026 es domingo y solo hay horario el miércoles.
    expect(
      generateAvailableSlots({ ...baseInput(), date: "2026-12-20" }),
    ).toEqual([]);
  });

  it("con horario 09:00-12:00 y servicio de 30 min, va de 09:00 a 11:30 cada 30 min", () => {
    const times = toCrTimes(generateAvailableSlots(baseInput()));
    expect(times[0]).toBe("09:00");
    expect(times.at(-1)).toBe("11:30");
    expect(times).toHaveLength(6); // 09:00, 09:30, ..., 11:30
  });

  it("devuelve instantes en UTC (09:00 en CR = 15:00Z)", () => {
    const [first] = generateAvailableSlots(baseInput());
    expect(first.toISOString()).toBe("2026-12-16T15:00:00.000Z");
  });

  it("una cita confirmada de 10:00 a 10:30 quita los turnos que chocan, pero 10:30 sigue libre", () => {
    const times = toCrTimes(
      generateAvailableSlots({
        ...baseInput(),
        appointments: [
          {
            startsAt: cr(DAY, "10:00"),
            endsAt: cr(DAY, "10:30"),
            status: "confirmed",
          },
        ],
      }),
    );
    // 10:00-10:30 coincide con la cita; 09:30-10:00 y 10:30-11:00 solo tocan el borde.
    expect(times).toContain("09:30");
    expect(times).not.toContain("10:00");
    expect(times).toContain("10:30");
  });

  it("una cita cancelada NO bloquea el espacio", () => {
    const times = toCrTimes(
      generateAvailableSlots({
        ...baseInput(),
        appointments: [
          {
            startsAt: cr(DAY, "10:00"),
            endsAt: cr(DAY, "10:30"),
            status: "cancelled",
          },
        ],
      }),
    );
    expect(times).toContain("10:00");
  });

  it("un bloqueo de almuerzo bloquea los turnos que lo tocan por dentro", () => {
    const times = toCrTimes(
      generateAvailableSlots({
        ...baseInput(),
        blocks: [
          {
            startsAt: cr(DAY, "11:00"),
            endsAt: cr(DAY, "12:00"),
            reason: "Almuerzo",
          },
        ],
      }),
    );
    expect(times.at(-1)).toBe("10:30"); // 10:30-11:00 termina justo cuando empieza el bloqueo
    expect(times).not.toContain("11:00");
  });

  it("respeta el aviso mínimo: con now = 09:20 el primer turno es 10:30", () => {
    const times = toCrTimes(
      generateAvailableSlots({ ...baseInput(), now: cr(DAY, "09:20") }),
    );
    // 09:20 + 60 min = 10:20; el siguiente inicio de la grilla de 30 min es 10:30.
    expect(times[0]).toBe("10:30");
  });

  it("devuelve [] para una fecha a más de 30 días", () => {
    // 2027-01-20 es miércoles, pero está a 36 días de `now`.
    expect(
      generateAvailableSlots({ ...baseInput(), date: "2027-01-20" }),
    ).toEqual([]);
  });

  it("un servicio de 45 min no se ofrece si terminaría después del cierre", () => {
    const times = toCrTimes(
      generateAvailableSlots({ ...baseInput(), serviceDurationMinutes: 45 }),
    );
    expect(times.at(-1)).toBe("11:00"); // 11:00 + 45 = 11:45; 11:30 + 45 se pasaría
    expect(times).not.toContain("11:30");
  });

  it("devuelve [] para una fecha inválida", () => {
    expect(
      generateAvailableSlots({ ...baseInput(), date: "2026-02-30" }),
    ).toEqual([]);
    expect(
      generateAvailableSlots({ ...baseInput(), date: "16/12/2026" }),
    ).toEqual([]);
  });
});

describe("generateAvailableSlots con la política de Mario", () => {
  function adminInput() {
    return { ...baseInput(), policy: ADMIN_BOOKING_POLICY };
  }

  it("ofrece el turno en curso, para quien llega sin cita", () => {
    const times = toCrTimes(
      generateAvailableSlots({ ...adminInput(), now: cr(DAY, "10:05") }),
    );
    // A las 10:05 todavía se puede anotar el de 10:00, pero ya no el de 09:30.
    expect(times[0]).toBe("10:00");
  });

  it("no limita a 30 días hacia adelante", () => {
    const slots = generateAvailableSlots({
      ...adminInput(),
      date: "2027-01-20",
    });
    expect(slots).toHaveLength(6);
  });

  it("igual respeta los choques con otras citas", () => {
    const times = toCrTimes(
      generateAvailableSlots({
        ...adminInput(),
        appointments: [
          {
            startsAt: cr(DAY, "10:00"),
            endsAt: cr(DAY, "10:30"),
            status: "confirmed",
          },
        ],
      }),
    );
    expect(times).not.toContain("10:00");
  });
});

describe("generateAvailableSlots con el horario real de Mario", () => {
  // Lunes (1) a sábado (6) de 09:00 a 19:30, domingo cerrado (igual que db/seed.sql).
  const MARIO_HOURS: WorkingHours[] = ([1, 2, 3, 4, 5, 6] as const).map(
    (weekday) => ({
      weekday,
      startTime: "09:00",
      endTime: "19:30",
    }),
  );
  // El 21 de diciembre de 2026 es lunes y el 20 es domingo.
  const MONDAY = "2026-12-21";

  function realInput() {
    return { ...baseInput(), date: MONDAY, workingHours: MARIO_HOURS };
  }

  it("un lunes con servicio de 30 min da 21 turnos, de 09:00 a 19:00", () => {
    const times = toCrTimes(generateAvailableSlots(realInput()));
    expect(times).toHaveLength(21);
    expect(times[0]).toBe("09:00");
    expect(times.at(-1)).toBe("19:00");
  });

  it("el domingo devuelve []", () => {
    expect(
      generateAvailableSlots({ ...realInput(), date: "2026-12-20" }),
    ).toEqual([]);
  });

  it("una cita de 60 min a las 10:00 bloquea los turnos de 10:00 y 10:30", () => {
    const times = toCrTimes(
      generateAvailableSlots({
        ...realInput(),
        appointments: [
          {
            startsAt: cr(MONDAY, "10:00"),
            endsAt: cr(MONDAY, "11:00"),
            status: "confirmed",
          },
        ],
      }),
    );
    expect(times).toContain("09:30");
    expect(times).not.toContain("10:00");
    expect(times).not.toContain("10:30");
    expect(times).toContain("11:00");
  });
});

describe("isSlotAvailable", () => {
  it("acepta un turno que empieza justo cuando termina otra cita", () => {
    expect(
      isSlotAvailable({
        slot: { start: cr(DAY, "10:30"), end: cr(DAY, "11:00") },
        workingHours: WEDNESDAY_9_TO_12,
        blocks: [],
        appointments: [
          {
            startsAt: cr(DAY, "10:00"),
            endsAt: cr(DAY, "10:30"),
            status: "confirmed",
          },
        ],
        now: NOW,
      }),
    ).toBe(true);
  });

  it("rechaza un turno fuera del horario", () => {
    expect(
      isSlotAvailable({
        slot: { start: cr(DAY, "08:30"), end: cr(DAY, "09:00") },
        workingHours: WEDNESDAY_9_TO_12,
        blocks: [],
        appointments: [],
        now: NOW,
      }),
    ).toBe(false);
  });

  it("acepta horas con segundos como las devuelve PostgreSQL (HH:mm:ss)", () => {
    expect(
      isSlotAvailable({
        slot: { start: cr(DAY, "09:00"), end: cr(DAY, "09:30") },
        workingHours: [
          { weekday: 3, startTime: "09:00:00", endTime: "12:00:00" },
        ],
        blocks: [],
        appointments: [],
        now: NOW,
      }),
    ).toBe(true);
  });

  it("rechaza una hora fuera de la grilla de 30 minutos", () => {
    expect(
      isSlotAvailable({
        slot: { start: cr(DAY, "10:07"), end: cr(DAY, "10:37") },
        workingHours: WEDNESDAY_9_TO_12,
        blocks: [],
        appointments: [],
        now: NOW,
      }),
    ).toBe(false);
  });
});
