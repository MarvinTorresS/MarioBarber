/**
 * Cliente de Supabase para el NAVEGADOR (Client Components con "use client").
 *
 * En el navegador `@supabase/ssr` lee y escribe la sesión directamente en
 * `document.cookie`, así que no hay que configurar cookies. Las cookies son
 * las mismas que lee el servidor: por eso el usuario sigue con sesión tanto
 * en el HTML generado por el servidor como en la parte interactiva.
 *
 * `createBrowserClient` ya reutiliza una única instancia internamente, así que
 * llamar a esta función varias veces no crea conexiones de más.
 */
import { createBrowserClient } from "@supabase/ssr";

import { publicEnv } from "@/lib/env";

export function createSupabaseBrowserClient() {
  return createBrowserClient(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}
