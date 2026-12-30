import { describe, expect, it } from "vitest";

import { toServiceOptions } from "./service-options";

describe("toServiceOptions", () => {
  it("escribe la hora de Costa Rica y separa mañana y tarde", () => {
    const [option] = toServiceOptions({
      date: "2026-12-21",
      isOpen: true,
      services: [
        {
          service: {
            id: "s1",
            name: "Corte",
            durationMinutes: 30,
            priceCrc: 5000,
            isActive: true,
          },
          slots: [
            new Date("2026-12-21T17:30:00Z"),
            new Date("2026-12-21T18:00:00Z"),
          ],
        },
      ],
    });

    expect(option.slots).toEqual([
      {
        startsAt: "2026-12-21T17:30:00.000Z",
        label: "11:30",
        period: "morning",
      },
      {
        startsAt: "2026-12-21T18:00:00.000Z",
        label: "12:00",
        period: "afternoon",
      },
    ]);
  });
});
