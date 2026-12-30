import { z } from "zod";

import type { PushSubscriptionData } from "./ports";

/**
 * Lo que devuelve `PushSubscription.toJSON()` en el navegador, validado y
 * aplanado. Los límites son los mismos de la tabla `push_subscriptions`.
 */
export const pushSubscriptionSchema = z
  .object({
    endpoint: z.url({ protocol: /^https$/ }).max(2048),
    keys: z.object({
      p256dh: z.string().min(1).max(256),
      auth: z.string().min(1).max(256),
    }),
  })
  .transform(({ endpoint, keys }): PushSubscriptionData => ({
    endpoint,
    ...keys,
  }));
