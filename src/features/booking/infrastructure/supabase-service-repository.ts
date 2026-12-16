/**
 * Implementación del puerto `ServiceRepository` usando Supabase.
 *
 * Esta es la única pieza de la funcionalidad que sabe que existe Supabase.
 * Recibe el cliente por el constructor (no lo crea), así sirve tanto con el
 * cliente del servidor como con el del navegador.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

import type { ServiceRepository } from "../application/ports";
import type { Service } from "../domain/types";

/** Forma de una fila de la tabla `services` tal como la devuelve Postgres. */
type ServiceRow = {
  id: string;
  name: string;
  duration_minutes: number;
  price_crc: number;
  is_active: boolean;
};

/**
 * Convierte una fila de la base de datos (snake_case, la convención de SQL)
 * al tipo del dominio (camelCase, la convención de TypeScript). Así el resto
 * de la app nunca ve los nombres de las columnas.
 */
function toService(row: ServiceRow): Service {
  return {
    id: row.id,
    name: row.name,
    durationMinutes: row.duration_minutes,
    priceCrc: row.price_crc,
    isActive: row.is_active,
  };
}

export class SupabaseServiceRepository implements ServiceRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async listActive(): Promise<Service[]> {
    // Filtramos is_active = true aunque RLS ya oculte los inactivos a los
    // visitantes: si quien consulta es el barbero (que por RLS ve todos), este
    // método debe seguir devolviendo solo los activos, como promete su nombre.
    const { data, error } = await this.supabase
      .from("services")
      .select("id, name, duration_minutes, price_crc, is_active")
      .eq("is_active", true)
      .overrideTypes<ServiceRow[], { merge: false }>();

    if (error) {
      // Se agrega contexto para que en los logs se sepa qué falló y dónde.
      throw new Error(
        `No se pudieron cargar los servicios activos: ${error.message}`,
        { cause: error },
      );
    }

    return data.map(toService);
  }
}
