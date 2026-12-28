import { describe, expect, it } from "vitest";

import {
  addBusinessDays,
  businessDayRange,
  isValidBusinessDate,
  toBusinessDate,
} from "./business-time";

describe("toBusinessDate", () => {
  it("usa el calendario de Costa Rica, no el de UTC", () => {
    // 03:00Z del 17 = 21:00 del 16 en Costa Rica (UTC-6).
    expect(toBusinessDate(new Date("2026-12-17T03:00:00Z"))).toBe("2026-12-16");
    expect(toBusinessDate(new Date("2026-12-17T06:00:00Z"))).toBe("2026-12-17");
  });
});

describe("addBusinessDays", () => {
  it("avanza y retrocede días cruzando meses y años", () => {
    expect(addBusinessDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addBusinessDays("2026-12-01", -1)).toBe("2026-11-30");
  });

  it("devuelve null con una fecha inválida", () => {
    expect(addBusinessDays("2026-02-30", 1)).toBeNull();
  });
});

describe("businessDayRange", () => {
  it("va de medianoche a medianoche en hora de Costa Rica", () => {
    const range = businessDayRange("2026-12-17");
    expect(range?.start.toISOString()).toBe("2026-12-17T06:00:00.000Z");
    expect(range?.end.toISOString()).toBe("2026-12-18T06:00:00.000Z");
  });
});

describe("isValidBusinessDate", () => {
  it("acepta solo fechas reales en formato YYYY-MM-DD", () => {
    expect(isValidBusinessDate("2026-12-17")).toBe(true);
    expect(isValidBusinessDate("2026-13-01")).toBe(false);
    expect(isValidBusinessDate("17/12/2026")).toBe(false);
  });
});
