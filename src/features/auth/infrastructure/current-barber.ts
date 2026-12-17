/**
 * Capa de acceso a datos (DAL) de la sesión de Mario.
 *
 * Cualquier página o acción del panel llama a `requireBarber()` ANTES de leer
 * datos. Es la verificación que de verdad cuenta: el proxy solo hace una
 * revisión rápida (optimista) para no mostrar pantallas a quien no inició
 * sesión, pero no es seguridad por sí solo.
 *
 * "Tener sesión" no basta: la cuenta también debe estar enlazada a una fila de
 * `barbers` (columna `auth_user_id`). Si no lo está, RLS le ocultaría todos los
 * datos y Mario vería pantallas vacías sin saber por qué.
 */
import { cache } from "react";
import { redirect } from "next/navigation";

import { LOGIN_PATH } from "@/lib/auth-routes";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type CurrentBarber = {
  id: string;
  name: string;
  timezone: string;
};

type BarberRow = { id: string; name: string; timezone: string };

/**
 * `cache()` de React: si varios componentes la llaman en la MISMA petición,
 * se consulta Supabase una sola vez.
 */
export const getCurrentBarber = cache(
  async (): Promise<CurrentBarber | null> => {
    const supabase = await createSupabaseServerClient();

    // `getClaims()` valida la firma del token de sesión.
    const { data: auth } = await supabase.auth.getClaims();
    const userId = auth?.claims.sub;
    if (!userId) return null;

    const { data, error } = await supabase
      .from("barbers")
      .select("id, name, timezone")
      .eq("auth_user_id", userId)
      .maybeSingle()
      .overrideTypes<BarberRow, { merge: false }>();

    if (error) {
      throw new Error(
        `No se pudo cargar el perfil del barbero: ${error.message}`,
        {
          cause: error,
        },
      );
    }
    return data;
  },
);

/** Devuelve al barbero con sesión o manda a /login (nunca retorna `null`). */
export async function requireBarber(): Promise<CurrentBarber> {
  const barber = await getCurrentBarber();
  if (!barber) redirect(LOGIN_PATH);
  return barber;
}
