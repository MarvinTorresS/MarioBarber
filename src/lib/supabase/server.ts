/**
 * Cliente de Supabase para el SERVIDOR (Server Components, Server Functions y
 * Route Handlers).
 *
 * ¿Por qué un cliente distinto al del navegador? En el servidor no existe
 * `document.cookie`; la sesión del usuario llega en las cookies de la petición
 * HTTP. `@supabase/ssr` necesita que le digamos cómo leer y escribir esas
 * cookies, y en Next.js eso se hace con `cookies()` de `next/headers`.
 *
 * Se crea un cliente NUEVO en cada petición (nunca uno global compartido):
 * cada petición trae las cookies de un usuario distinto, y reutilizarlo podría
 * mezclar sesiones entre usuarios.
 */
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { publicEnv } from "@/lib/env";

export async function createSupabaseServerClient() {
  // En Next.js 16 `cookies()` es asíncrona: hay que esperarla con `await`.
  const cookieStore = await cookies();

  return createServerClient(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        // Supabase pide TODAS las cookies de una vez porque la sesión puede
        // venir partida en varias cookies si el token es grande.
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Los Server Components NO pueden escribir cookies (la respuesta ya
            // empezó a enviarse), así que `set` lanza un error. Podemos
            // ignorarlo sin miedo: el proxy (src/proxy.ts) se ejecuta antes de
            // cada página y es quien refresca y guarda las cookies de sesión.
            // En Server Functions y Route Handlers sí se pueden escribir, y
            // ahí este `try` no atrapa nada.
          }
        },
      },
    },
  );
}
