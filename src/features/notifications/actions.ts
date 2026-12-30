"use server";

/** Server Actions para activar y quitar los avisos en el teléfono de Mario. */
import { z } from "zod";

import { requireBarber } from "@/features/auth/infrastructure/current-barber";
import { getVapidEnv } from "@/lib/server-env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { pushSubscriptionSchema } from "./application/schemas";
import { SupabasePushSubscriptionStore } from "./infrastructure/supabase-push-subscription-store";
import { WebPushSender } from "./infrastructure/web-push-sender";

async function createStore() {
  const barber = await requireBarber();
  return new SupabasePushSubscriptionStore(
    await createSupabaseServerClient(),
    barber.id,
  );
}

/**
 * Guarda este teléfono. Con `welcome` manda un aviso de prueba: es la única
 * forma de que Mario compruebe que de verdad le llegan.
 */
export async function savePushSubscription(
  input: unknown,
  { welcome }: { welcome: boolean },
): Promise<{ ok: boolean }> {
  const store = await createStore();
  const subscription = pushSubscriptionSchema.safeParse(input);
  const vapid = getVapidEnv();
  if (!subscription.success || !vapid) return { ok: false };

  try {
    await store.save(subscription.data);
    if (!welcome) return { ok: true };

    const result = await new WebPushSender(vapid).send(subscription.data, {
      title: "¡Avisos activados!",
      body: "Aquí te llegará cada cita que reserven en línea.",
      url: "/dashboard",
    });
    return { ok: result === "sent" };
  } catch (error) {
    console.error(error);
    return { ok: false };
  }
}

export async function removePushSubscription(
  endpoint: unknown,
): Promise<{ ok: boolean }> {
  const store = await createStore();
  const parsed = z.string().max(2048).safeParse(endpoint);
  if (!parsed.success) return { ok: false };

  try {
    await store.remove(parsed.data);
    return { ok: true };
  } catch (error) {
    console.error(error);
    return { ok: false };
  }
}
