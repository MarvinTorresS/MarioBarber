/**
 * Cliente de Supabase con la clave SECRETA, para atender a quien no tiene cuenta.
 *
 * ¡Cuidado! Esta clave se salta la RLS. Por eso:
 * - `server-only` hace fallar la compilación si alguien importa este archivo
 *   desde un componente del navegador.
 * - Se usa solo en la reserva en línea y en el envío de avisos. El panel de
 *   Mario sigue con su propia sesión (server.ts), donde RLS protege los datos.
 * - Toda consulta debe filtrar por barbero: aquí nadie más lo hace.
 */
import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { io } from "next/cache";

import { publicEnv } from "@/lib/env";
import { getOnlineBookingEnv } from "@/lib/server-env";

export type ServiceContext = { supabase: SupabaseClient; barberId: string };

export async function createSupabaseServiceContext(): Promise<ServiceContext> {
  // Igual que en server.ts: lo que sigue se ejecuta en cada petición.
  await io();

  const { supabaseSecretKey, barberId } = getOnlineBookingEnv();
  const supabase = createClient(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    supabaseSecretKey,
    // No hay usuario ni sesión que recordar entre peticiones.
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  return { supabase, barberId };
}
