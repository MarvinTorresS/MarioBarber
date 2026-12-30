import { describe, expect, it, vi } from "vitest";

import { notifyBarber } from "./notify-barber";
import type { PushResult } from "./ports";

const message = { title: "Nueva cita", body: "Carlos", url: "/dashboard" };

function fakeDeps(results: Record<string, PushResult>) {
  return {
    subscriptions: {
      list: async () =>
        Object.keys(results).map((endpoint) => ({
          endpoint,
          p256dh: "key",
          auth: "auth",
        })),
      remove: vi.fn(async () => {}),
    },
    sender: {
      send: async ({ endpoint }: { endpoint: string }) => results[endpoint],
    },
  };
}

describe("notifyBarber", () => {
  it("avisa a todos y borra solo los teléfonos que ya no existen", async () => {
    const deps = fakeDeps({ phone: "sent", old: "gone", offline: "failed" });

    expect(await notifyBarber(deps, message)).toEqual({ sent: 1 });
    expect(deps.subscriptions.remove).toHaveBeenCalledTimes(1);
    expect(deps.subscriptions.remove).toHaveBeenCalledWith("old");
  });

  it("no hace nada si Mario no ha activado avisos", async () => {
    expect(await notifyBarber(fakeDeps({}), message)).toEqual({ sent: 0 });
  });
});
