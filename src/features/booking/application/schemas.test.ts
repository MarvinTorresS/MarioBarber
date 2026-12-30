import { describe, expect, it } from "vitest";

import {
  createAppointmentInputSchema,
  onlineBookingInputSchema,
} from "./schemas";

/** Entrada válida de referencia; cada test cambia un solo campo. */
const valid = {
  customerName: "  Juan Pérez  ",
  customerPhone: "8888 8888",
  serviceId: "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f",
  startsAt: "2026-12-16T15:00:00Z",
  source: "online",
};

describe("createAppointmentInputSchema", () => {
  it("acepta una cita válida y limpia los datos", () => {
    const result = createAppointmentInputSchema.parse(valid);
    expect(result.customerName).toBe("Juan Pérez");
    expect(result.customerPhone).toBe("88888888");
    expect(result.startsAt).toBeInstanceOf(Date);
    expect(result.startsAt.toISOString()).toBe("2026-12-16T15:00:00.000Z");
  });

  it.each(["+506 8888 8888", "506 88888888", "8888-8888", "88888888"])(
    "normaliza el teléfono %s a 8 dígitos",
    (phone) => {
      const result = createAppointmentInputSchema.parse({
        ...valid,
        customerPhone: phone,
      });
      expect(result.customerPhone).toBe("88888888");
    },
  );

  it("acepta una fecha con desfase de Costa Rica (-06:00)", () => {
    const result = createAppointmentInputSchema.parse({
      ...valid,
      startsAt: "2026-12-16T09:00:00-06:00",
    });
    expect(result.startsAt.toISOString()).toBe("2026-12-16T15:00:00.000Z");
  });

  it("permite una cita de admin sin teléfono", () => {
    const result = createAppointmentInputSchema.parse({
      ...valid,
      source: "admin",
      customerPhone: undefined,
    });
    expect(result.customerPhone).toBeUndefined();
  });

  it("trata un teléfono vacío como ausente", () => {
    const result = createAppointmentInputSchema.parse({
      ...valid,
      source: "admin",
      customerPhone: "   ",
    });
    expect(result.customerPhone).toBeUndefined();
  });

  it("trata un customerId vacío como cliente nuevo", () => {
    const result = createAppointmentInputSchema.parse({
      ...valid,
      customerId: "",
    });
    expect(result.customerId).toBeUndefined();
  });

  it("exige el teléfono si la reserva es online", () => {
    const result = createAppointmentInputSchema.safeParse({
      ...valid,
      customerPhone: undefined,
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(["customerPhone"]);
  });

  it.each([
    ["nombre muy corto", { customerName: " J " }],
    ["nombre muy largo", { customerName: "a".repeat(61) }],
    ["teléfono de 7 dígitos", { customerPhone: "8888888" }],
    ["teléfono con letras", { customerPhone: "8888-88a8" }],
    ["teléfono de otro país", { customerPhone: "+1 555 123 4567" }],
    ["serviceId que no es uuid", { serviceId: "corte" }],
    ["customerId que no es uuid", { customerId: "carlos" }],
    ["fecha sin zona horaria", { startsAt: "2026-12-16T09:00:00" }],
    ["fecha inválida", { startsAt: "mañana a las 9" }],
    ["source desconocido", { source: "whatsapp" }],
  ])("rechaza: %s", (_label, override) => {
    expect(
      createAppointmentInputSchema.safeParse({ ...valid, ...override }).success,
    ).toBe(false);
  });
});

describe("onlineBookingInputSchema", () => {
  it("descarta los campos que un visitante no puede decidir", () => {
    const result = onlineBookingInputSchema.parse({
      ...valid,
      source: "admin",
      customerId: "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f",
    });
    expect(Object.keys(result).toSorted()).toEqual([
      "customerName",
      "customerPhone",
      "serviceId",
      "startsAt",
    ]);
  });

  it("exige el teléfono", () => {
    expect(
      onlineBookingInputSchema.safeParse({ ...valid, customerPhone: "" })
        .success,
    ).toBe(false);
  });
});
