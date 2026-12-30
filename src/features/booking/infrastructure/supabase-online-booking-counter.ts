/** Implementación del puerto `OnlineBookingCounter` con Supabase. */
import type { SupabaseClient } from "@supabase/supabase-js";

import type { OnlineBookingCounter } from "../application/ports";
import { dbError } from "./supabase-availability-repository";

export class SupabaseOnlineBookingCounter implements OnlineBookingCounter {
  constructor(
    private readonly supabase: SupabaseClient,
    private readonly barberId: string,
  ) {}

  async countUpcomingByPhone(phone: string, now: Date): Promise<number> {
    // `head: true` pide solo el número, sin traer las filas. `!inner` descarta
    // las citas cuyo cliente no tiene ese teléfono.
    const { count, error } = await this.supabase
      .from("appointments")
      .select("id, customers!appointments_customer_same_barber!inner(phone)", {
        count: "exact",
        head: true,
      })
      .eq("barber_id", this.barberId)
      .eq("source", "online")
      .eq("status", "confirmed")
      .eq("customers.phone", phone)
      .gt("starts_at", now.toISOString());
    return readCount(count, error);
  }

  async countCreatedSince(since: Date): Promise<number> {
    const { count, error } = await this.supabase
      .from("appointments")
      .select("id", { count: "exact", head: true })
      .eq("barber_id", this.barberId)
      .eq("source", "online")
      .gte("created_at", since.toISOString());
    return readCount(count, error);
  }
}

function readCount(
  count: number | null,
  error: { message: string } | null,
): number {
  // Sin número no se puede aplicar el tope: mejor fallar que dejar pasar todo.
  if (error || count === null) {
    throw dbError(
      "las reservas en línea",
      error ?? { message: "la base no devolvió el total" },
      "contar",
    );
  }
  return count;
}
