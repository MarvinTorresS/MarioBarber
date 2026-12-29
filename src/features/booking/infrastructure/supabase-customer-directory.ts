/** Implementación del puerto `CustomerDirectory` con Supabase. */
import type { SupabaseClient } from "@supabase/supabase-js";

import type { CustomerDirectory } from "../application/ports";
import type { Customer } from "../domain/types";

export class SupabaseCustomerDirectory implements CustomerDirectory {
  constructor(
    private readonly supabase: SupabaseClient,
    private readonly barberId: string,
  ) {}

  async search(query: string, limit: number): Promise<Customer[]> {
    // La búsqueda sin tildes ("andres" encuentra "Andrés") vive en SQL.
    const { data, error } = await this.supabase.rpc("search_customers", {
      p_barber_id: this.barberId,
      p_query: query,
      p_limit: limit,
    });
    if (error) {
      throw new Error(`No se pudo buscar clientes: ${error.message}`, {
        cause: error,
      });
    }
    // Las columnas ya se llaman igual que en el dominio: id, name y phone.
    return data as Customer[];
  }
}
