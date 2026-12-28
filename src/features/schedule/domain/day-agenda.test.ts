import { describe, expect, it } from "vitest";

import type { WorkingHours } from "@/features/booking/domain/types";

import { buildDayAgenda, findNextAppointment } from "./day-agenda";
import type { AgendaAppointment, AgendaRow } from "./types";

/** Instante a partir de una hora de Costa Rica (UTC-6), como en slots.test.ts. */
function cr(date: string, time: string): Date {
  return new Date(`${date}T${time}:00-06:00`);
}

/** "HH:mm" en hora de Costa Rica, para leer los resultados como Mario. */
function hhmm(date: Date): string {
  return new Intl.DateTimeFormat("es-CR", {
    timeZone: "America/Costa_Rica",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

/** Resume cada fila como "09:00 libre", "10:00 cita Ana"... */
function describeRows(rows: AgendaRow[]): string[] {
  return rows.map((row) => {
    if (row.kind === "appointment")
      return `${hhmm(row.start)} cita ${row.appointment.customerName}`;
    if (row.kind === "block") return `${hhmm(row.start)} bloqueo`;
    return `${hhmm(row.start)} libre`;
  });
}

// Lunes a sábado de 09:00 a 19:30 (igual que db/seed.sql).
const MARIO_HOURS: WorkingHours[] = ([1, 2, 3, 4, 5, 6] as const).map(
  (weekday) => ({ weekday, startTime: "09:00:00", endTime: "19:30:00" }),
);
// El 21 de diciembre de 2026 es lunes; el 20, domingo.
const MONDAY = "2026-12-21";

let nextId = 0;
function appointment(
  start: string,
  end: string,
  overrides: Partial<AgendaAppointment> = {},
): AgendaAppointment {
  nextId += 1;
  return {
    id: `appt-${nextId}`,
    startsAt: cr(MONDAY, start),
    endsAt: cr(MONDAY, end),
    status: "confirmed",
    customerName: "Ana",
    customerPhone: "88888888",
    serviceName: "Corte",
    priceCrc: 5000,
    ...overrides,
  };
}

function baseInput() {
  return {
    date: MONDAY,
    workingHours: MARIO_HOURS,
    appointments: [] as AgendaAppointment[],
    blocks: [],
    // El domingo anterior: así nada del lunes "ya pasó".
    now: cr("2026-12-20", "12:00"),
  };
}

describe("buildDayAgenda", () => {
  it("un lunes vacío tiene 21 turnos libres, de 09:00 a 19:00", () => {
    const agenda = buildDayAgenda(baseInput());
    const rows = describeRows(agenda!.rows);
    expect(rows).toHaveLength(21);
    expect(rows[0]).toBe("09:00 libre");
    expect(rows.at(-1)).toBe("19:00 libre");
    expect(agenda!.isOpen).toBe(true);
    expect(agenda!.summary.freeSlots).toBe(21);
  });

  it("una cita de 1 hora ocupa UNA sola fila (no dos)", () => {
    const agenda = buildDayAgenda({
      ...baseInput(),
      appointments: [appointment("10:00", "11:00", { customerName: "Luis" })],
    });
    const rows = describeRows(agenda!.rows);
    expect(rows).toContain("10:00 cita Luis");
    expect(rows).not.toContain("10:30 libre");
    expect(rows).toContain("11:00 libre");
    expect(rows).toHaveLength(20); // 21 pasos - 2 ocupados + 1 fila de la cita
  });

  it("una cita cancelada no aparece y su turno se ve libre", () => {
    const agenda = buildDayAgenda({
      ...baseInput(),
      appointments: [appointment("10:00", "10:30", { status: "cancelled" })],
    });
    expect(describeRows(agenda!.rows)).toContain("10:00 libre");
    expect(agenda!.summary.booked).toBe(0);
  });

  it("un bloqueo de almuerzo es una fila con su motivo", () => {
    const agenda = buildDayAgenda({
      ...baseInput(),
      blocks: [
        {
          startsAt: cr(MONDAY, "12:00"),
          endsAt: cr(MONDAY, "13:00"),
          reason: "Almuerzo",
        },
      ],
    });
    const block = agenda!.rows.find((r) => r.kind === "block");
    expect(block).toMatchObject({ kind: "block", reason: "Almuerzo" });
    expect(describeRows(agenda!.rows)).not.toContain("12:30 libre");
  });

  it("muestra una cita anotada fuera del horario, en su lugar", () => {
    const agenda = buildDayAgenda({
      ...baseInput(),
      appointments: [appointment("19:30", "20:00", { customerName: "Tarde" })],
    });
    expect(describeRows(agenda!.rows).at(-1)).toBe("19:30 cita Tarde");
  });

  it("el domingo está cerrado: sin turnos libres", () => {
    const agenda = buildDayAgenda({ ...baseInput(), date: "2026-12-20" });
    expect(agenda!.isOpen).toBe(false);
    expect(agenda!.rows).toEqual([]);
  });

  it("marca los turnos libres que ya pasaron y no los cuenta", () => {
    const agenda = buildDayAgenda({
      ...baseInput(),
      now: cr(MONDAY, "10:10"),
    });
    const first = agenda!.rows[0];
    expect(first).toMatchObject({ kind: "free", isPast: true });
    // 09:00, 09:30 y 10:00 ya empezaron: quedan 18 libres.
    expect(agenda!.summary.freeSlots).toBe(18);
    expect(agenda!.isToday).toBe(true);
  });

  it("calcula si una cita ya pasó, está en curso o viene", () => {
    const agenda = buildDayAgenda({
      ...baseInput(),
      now: cr(MONDAY, "10:10"),
      appointments: [
        appointment("09:00", "09:30"),
        appointment("10:00", "10:30"),
        appointment("11:00", "11:30"),
      ],
    });
    const timings = agenda!.rows
      .filter((r) => r.kind === "appointment")
      .map((r) => r.timing);
    expect(timings).toEqual(["past", "current", "upcoming"]);
  });

  it("cuenta los atendidos como monedas", () => {
    const agenda = buildDayAgenda({
      ...baseInput(),
      appointments: [
        appointment("09:00", "09:30", { status: "completed" }),
        appointment("09:30", "10:00"),
      ],
    });
    expect(agenda!.summary).toMatchObject({ booked: 2, completed: 1 });
  });

  it("solo hoy tiene tarjeta de siguiente cliente", () => {
    const appts = [appointment("15:00", "15:30")];
    const otherDay = buildDayAgenda({ ...baseInput(), appointments: appts });
    expect(otherDay!.next).toBeNull();
    const today = buildDayAgenda({
      ...baseInput(),
      appointments: appts,
      now: cr(MONDAY, "14:00"),
    });
    expect(today!.next?.id).toBe(appts[0].id);
  });

  it("devuelve null con una fecha inválida", () => {
    expect(buildDayAgenda({ ...baseInput(), date: "2026-02-30" })).toBeNull();
  });
});

describe("findNextAppointment", () => {
  it("prefiere la cita en curso y salta las atendidas y las ya terminadas", () => {
    const now = cr(MONDAY, "10:10");
    const done = appointment("09:30", "10:00", { status: "completed" });
    const missed = appointment("09:00", "09:30");
    const current = appointment("10:00", "10:30");
    const later = appointment("11:00", "11:30");
    expect(findNextAppointment([later, done, missed, current], now)?.id).toBe(
      current.id,
    );
  });

  it("devuelve null si ya no queda nadie", () => {
    const now = cr(MONDAY, "18:00");
    expect(findNextAppointment([appointment("09:00", "09:30")], now)).toBe(
      null,
    );
  });
});
