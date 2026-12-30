/** Implementación del puerto `PushSubscriptionStore` con Supabase. */
import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  PushSubscriptionData,
  PushSubscriptionStore,
} from "../application/ports";

export class SupabasePushSubscriptionStore implements PushSubscriptionStore {
  constructor(
    private readonly supabase: SupabaseClient,
    private readonly barberId: string,
  ) {}

  async list(): Promise<PushSubscriptionData[]> {
    const { data, error } = await this.supabase
      .from("push_subscriptions")
      .select("endpoint, p256dh, auth")
      .eq("barber_id", this.barberId)
      .overrideTypes<PushSubscriptionData[], { merge: false }>();
    if (error) throw storeError("leer", error);
    return data;
  }

  async save(subscription: PushSubscriptionData): Promise<void> {
    // `upsert` = inserta o, si ese teléfono ya estaba, actualiza su fila.
    const { error } = await this.supabase
      .from("push_subscriptions")
      .upsert(
        { barber_id: this.barberId, ...subscription },
        { onConflict: "endpoint" },
      );
    if (error) throw storeError("guardar", error);
  }

  async remove(endpoint: string): Promise<void> {
    const { error } = await this.supabase
      .from("push_subscriptions")
      .delete()
      .eq("barber_id", this.barberId)
      .eq("endpoint", endpoint);
    if (error) throw storeError("borrar", error);
  }
}

function storeError(verb: string, error: { message: string }): Error {
  return new Error(
    `No se pudo ${verb} la suscripción de avisos: ${error.message}`,
    { cause: error },
  );
}
