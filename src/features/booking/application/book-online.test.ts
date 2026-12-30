import { describe, expect, it, vi } from "vitest";

import { ONLINE_BOOKING_LIMITS } from "../domain/booking-rules";
import { bookOnline } from "./book-online";
import type { NewAppointment, SaveAppointmentResult } from "./ports";

const SERVICE_ID = "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f";

/** Un lunes (21 de diciembre de 2026) en hora de Costa Rica. */
function cr(time: string): Date {
  return new Date(`2026-12-21T${time}:00-06:00`);
}

const input = {
  customerName: "Carlos Pérez",
  customerPhone: "88881111",
  serviceId: SERVICE_ID,
  startsAt: cr("10:00"),
};
const now = cr("08:00");

function fakeDeps({ upcoming = 0, recent = 0 } = {}) {
  const save = vi.fn(
    async (appointment: NewAppointment): Promise<SaveAppointmentResult> => ({
      ok: true,
      appointmentId: `id-${appointment.source}`,
    }),
  );
  return {
    services: {
      listActive: async () => [
        {
          id: SERVICE_ID,
          name: "Corte",
          durationMinutes: 30,
          priceCrc: 5000,
          isActive: true,
        },
      ],
    },
    availability: {
      listWorkingHours: async () => [
        { weekday: 1 as const, startTime: "09:00", endTime: "19:30" },
      ],
      listAppointments: async () => [],
      listBlocks: async () => [],
    },
    appointments: { save },
    counter: {
      countUpcomingByPhone: vi.fn(async () => upcoming),
      countCreatedSince: vi.fn(async () => recent),
    },
  };
}

describe("bookOnline", () => {
  it("guarda la cita marcada como online", async () => {
    const deps = fakeDeps();
    const result = await bookOnline(deps, input, { now });

    expect(result).toMatchObject({ ok: true, appointmentId: "id-online" });
    expect(deps.counter.countCreatedSince).toHaveBeenCalledWith(cr("07:00"));
  });

  it("ignora un customerId o un source colados en los datos", async () => {
    const deps = fakeDeps();
    const tampered = { ...input, source: "admin", customerId: "otro-cliente" };
    await bookOnline(deps, tampered, { now });

    expect(deps.appointments.save).toHaveBeenCalledWith(
      expect.objectContaining({
        source: "online",
        customer: { id: undefined, name: "Carlos Pérez", phone: "88881111" },
      }),
    );
  });

  it("exige una hora de aviso, como a cualquier cliente en línea", async () => {
    const result = await bookOnline(fakeDeps(), input, { now: cr("09:30") });
    expect(result).toEqual({ ok: false, reason: "slot_unavailable" });
  });

  it.each([
    [
      "phone_limit_reached",
      { upcoming: ONLINE_BOOKING_LIMITS.maxUpcomingPerPhone },
    ],
    ["too_many_bookings", { recent: ONLINE_BOOKING_LIMITS.maxPerHour }],
  ])("no guarda si se pasa el tope: %s", async (reason, counts) => {
    const deps = fakeDeps(counts);
    expect(await bookOnline(deps, input, { now })).toEqual({
      ok: false,
      reason,
    });
    expect(deps.appointments.save).not.toHaveBeenCalled();
  });
});
