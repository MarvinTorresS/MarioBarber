import { describe, expect, it, vi } from "vitest";

import { ADMIN_BOOKING_POLICY } from "../domain/booking-rules";
import type { ExistingAppointment } from "../domain/types";
import {
  findFirstAvailableDay,
  getDayAvailability,
} from "./get-day-availability";

// El 21 de diciembre de 2026 es lunes.
const MONDAY = "2026-12-21";
const NOW = new Date("2026-12-20T12:00:00-06:00");

function fakeDeps(appointments: ExistingAppointment[] = []) {
  return {
    services: {
      listActive: async () => [
        {
          id: "long",
          name: "Completo",
          durationMinutes: 60,
          priceCrc: 9000,
          isActive: true,
        },
        {
          id: "short",
          name: "Corte",
          durationMinutes: 30,
          priceCrc: 5000,
          isActive: true,
        },
      ],
    },
    availability: {
      listWorkingHours: vi.fn(async () => [
        { weekday: 1 as const, startTime: "09:00", endTime: "11:00" },
      ]),
      listAppointments: async () => appointments,
      listBlocks: async () => [],
    },
  };
}

const options = { date: MONDAY, now: NOW, policy: ADMIN_BOOKING_POLICY };

describe("getDayAvailability", () => {
  it("calcula los turnos según la duración de cada servicio", async () => {
    const deps = fakeDeps([
      {
        startsAt: new Date(`${MONDAY}T09:30:00-06:00`),
        endsAt: new Date(`${MONDAY}T10:00:00-06:00`),
        status: "confirmed",
      },
    ]);
    const day = await getDayAvailability(deps, options);

    // El de 30 min cabe a las 9:00, 10:00 y 10:30; el de 60, solo a las 10:00.
    expect(
      day?.services.map(({ service, slots }) => [service.id, slots.length]),
    ).toEqual([
      ["short", 3],
      ["long", 1],
    ]);
  });

  it("avisa si ese día no se trabaja", async () => {
    const day = await getDayAvailability(fakeDeps(), {
      ...options,
      date: "2026-12-27", // domingo
    });
    expect(day?.isOpen).toBe(false);
    expect(day?.services.every(({ slots }) => slots.length === 0)).toBe(true);
  });

  it("devuelve null y no consulta nada si la fecha es inválida", async () => {
    const deps = fakeDeps();
    expect(
      await getDayAvailability(deps, { ...options, date: "2026-02-30" }),
    ).toBeNull();
    expect(deps.availability.listWorkingHours).not.toHaveBeenCalled();
  });
});

describe("findFirstAvailableDay", () => {
  const search = { now: NOW, policy: ADMIN_BOOKING_POLICY };

  it("se queda en el día pedido si tiene turnos", async () => {
    const day = await findFirstAvailableDay(fakeDeps(), {
      ...search,
      from: MONDAY,
    });
    expect(day?.date).toBe(MONDAY);
  });

  it("salta al siguiente día con turnos, hasta una semana después", async () => {
    // En esta prueba solo se trabaja los lunes: desde el martes hay que buscar
    // hasta el lunes siguiente.
    const day = await findFirstAvailableDay(fakeDeps(), {
      ...search,
      from: "2026-12-22",
    });
    expect(day?.date).toBe("2026-12-28");
  });

  it("devuelve el día pedido si no hay nada en toda la semana", async () => {
    const deps = fakeDeps();
    deps.availability.listWorkingHours.mockResolvedValue([]);
    const day = await findFirstAvailableDay(deps, { ...search, from: MONDAY });
    expect(day?.date).toBe(MONDAY);
  });
});
