import { afterEach, describe, expect, it, vi } from "vitest";

import { getOnlineBookingEnv, getVapidEnv } from "./server-env";

const vapid = {
  VAPID_PUBLIC_KEY: "public",
  VAPID_PRIVATE_KEY: "private-secret",
  VAPID_SUBJECT: "mailto:hola@example.com",
};

afterEach(() => vi.restoreAllMocks());

describe("getOnlineBookingEnv", () => {
  it("usa el barbero del seed si no se indica otro", () => {
    expect(
      getOnlineBookingEnv({ SUPABASE_SECRET_KEY: "s", BOOKING_BARBER_ID: "" }),
    ).toEqual({
      supabaseSecretKey: "s",
      barberId: "00000000-0000-4000-8000-000000000001",
    });
  });

  it("dice qué variable falta", () => {
    expect(() => getOnlineBookingEnv({})).toThrow(/SUPABASE_SECRET_KEY/);
  });

  it("rechaza la clave pública puesta en el lugar de la secreta", () => {
    expect(() =>
      getOnlineBookingEnv({ SUPABASE_SECRET_KEY: "sb_publishable_abc" }),
    ).toThrow(/SUPABASE_SECRET_KEY/);
  });
});

describe("getVapidEnv", () => {
  it("devuelve null sin quejarse si no hay notificaciones", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(getVapidEnv({})).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });

  it("lee las tres claves", () => {
    expect(getVapidEnv(vapid)).toEqual({
      publicKey: "public",
      privateKey: "private-secret",
      subject: "mailto:hola@example.com",
    });
  });

  it("avisa si están a medias, sin mostrar los valores", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(getVapidEnv({ ...vapid, VAPID_SUBJECT: "hola" })).toBeNull();
    const [message] = warn.mock.calls[0];
    expect(message).toContain("VAPID_SUBJECT");
    expect(message).not.toContain("private-secret");
  });
});
