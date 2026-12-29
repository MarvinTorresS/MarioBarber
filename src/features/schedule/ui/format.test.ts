import { describe, expect, it } from "vitest";

import {
  formatDayLabel,
  formatHudDay,
  formatPhone,
  formatStartsIn,
  formatTime,
  minutesBetween,
} from "./format";

describe("formatTime", () => {
  it("muestra la hora de Costa Rica en 24 h", () => {
    expect(formatTime(new Date("2026-12-21T21:30:00Z"))).toBe("15:30");
  });
});

describe("formatDayLabel", () => {
  it("escribe el día en español con mayúscula inicial", () => {
    expect(formatDayLabel("2026-12-21")).toBe("Lunes 21 de diciembre");
  });
});

describe("formatHudDay", () => {
  it("da el día corto en mayúsculas", () => {
    expect(formatHudDay("2026-12-17")).toBe("JUE 17");
  });
});

describe("formatStartsIn", () => {
  const now = new Date("2026-12-21T16:00:00Z");
  const at = (minutes: number) => new Date(now.getTime() + minutes * 60_000);

  it.each([
    [-5, "ahora"],
    [0, "ahora"],
    [25, "en 25 min"],
    [60, "en 1 h"],
    [130, "en 2 h 10 min"],
  ])("a %i minutos dice %s", (minutes, expected) => {
    expect(formatStartsIn(at(minutes), now)).toBe(expected);
  });
});

describe("minutesBetween", () => {
  it("cuenta los minutos de una cita", () => {
    expect(
      minutesBetween(
        new Date("2026-12-21T16:00:00Z"),
        new Date("2026-12-21T17:00:00Z"),
      ),
    ).toBe(60);
  });
});

describe("formatPhone", () => {
  it("separa los 8 dígitos en dos grupos", () => {
    expect(formatPhone("88881111")).toBe("8888 1111");
  });
});
