import { describe, expect, it, vi } from "vitest";

import {
  ADMIN_BOOKING_POLICY,
  ONLINE_BOOKING_POLICY,
} from "../domain/booking-rules";
import type { ExistingAppointment, TimeBlock } from "../domain/types";
import { bookAppointment } from "./book-appointment";
import type { SaveAppointmentResult } from "./ports";
import type { CreateAppointmentInput } from "./schemas";

const SERVICE_ID = "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f";

/** Un lunes (21 de diciembre de 2026) en hora de Costa Rica. */
function cr(time: string): Date {
  return new Date(`2026-12-21T${time}:00-06:00`);
}

const input: CreateAppointmentInput = {
  customerName: "Carlos Pérez",
  customerPhone: "88881111",
  customerId: undefined,
  serviceId: SERVICE_ID,
  startsAt: cr("10:00"),
  source: "admin",
};
const context = { now: cr("08:00"), policy: ADMIN_BOOKING_POLICY };

function fakeDeps({
  appointments = [],
  blocks = [],
  saveResult = { ok: true, appointmentId: "new-id" },
}: {
  appointments?: ExistingAppointment[];
  blocks?: TimeBlock[];
  saveResult?: SaveAppointmentResult;
} = {}) {
  return {
    services: {
      listActive: async () => [
        {
          id: SERVICE_ID,
          name: "Corte y barba",
          durationMinutes: 45,
          priceCrc: 5500,
          isActive: true,
        },
      ],
    },
    availability: {
      listWorkingHours: async () => [
        { weekday: 1 as const, startTime: "09:00", endTime: "19:30" },
      ],
      listAppointments: async () => appointments,
      listBlocks: async () => blocks,
    },
    appointments: { save: vi.fn(async () => saveResult) },
  };
}

describe("bookAppointment", () => {
  it("guarda la cita con la duración y el precio del servicio", async () => {
    const deps = fakeDeps();
    const result = await bookAppointment(deps, input, context);

    expect(result).toMatchObject({
      ok: true,
      appointmentId: "new-id",
      service: { name: "Corte y barba" },
    });
    expect(deps.appointments.save).toHaveBeenCalledWith({
      serviceId: SERVICE_ID,
      startsAt: cr("10:00"),
      endsAt: cr("10:45"),
      priceCrc: 5500,
      source: "admin",
      customer: { id: undefined, name: "Carlos Pérez", phone: "88881111" },
    });
  });

  it("rechaza un servicio que ya no se ofrece", async () => {
    const deps = fakeDeps();
    const result = await bookAppointment(
      deps,
      { ...input, serviceId: crypto.randomUUID() },
      context,
    );
    expect(result).toEqual({ ok: false, reason: "service_unavailable" });
    expect(deps.appointments.save).not.toHaveBeenCalled();
  });

  it.each([
    [
      "otra cita",
      {
        appointments: [
          {
            startsAt: cr("10:30"),
            endsAt: cr("11:00"),
            status: "confirmed" as const,
          },
        ],
      },
    ],
    [
      "un bloqueo",
      { blocks: [{ startsAt: cr("10:00"), endsAt: cr("11:00") }] },
    ],
  ])("no guarda si el turno choca con %s", async (_label, busy) => {
    const deps = fakeDeps(busy);
    const result = await bookAppointment(deps, input, context);
    expect(result).toEqual({ ok: false, reason: "slot_unavailable" });
    expect(deps.appointments.save).not.toHaveBeenCalled();
  });

  it("aplica la política: a las 10:05 Mario puede anotar las 10:00, un cliente no", async () => {
    const now = cr("10:05");
    const asMario = await bookAppointment(fakeDeps(), input, {
      now,
      policy: ADMIN_BOOKING_POLICY,
    });
    const asCustomer = await bookAppointment(fakeDeps(), input, {
      now,
      policy: ONLINE_BOOKING_POLICY,
    });
    expect(asMario.ok).toBe(true);
    expect(asCustomer.ok).toBe(false);
  });

  it("avisa si alguien ganó el turno justo al guardar", async () => {
    const deps = fakeDeps({
      saveResult: { ok: false, reason: "slot_unavailable" },
    });
    expect(await bookAppointment(deps, input, context)).toEqual({
      ok: false,
      reason: "slot_unavailable",
    });
  });
});
