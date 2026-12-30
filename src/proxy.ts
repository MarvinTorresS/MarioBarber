/**
 * Proxy de Next.js (antes llamado "middleware"; Next 16 lo renombró a `proxy`).
 *
 * Se ejecuta ANTES de que Next.js renderice cada página que coincida con el
 * `matcher` de abajo. Lo usamos para refrescar la sesión de Supabase:
 *
 * 1. El token de acceso de Supabase caduca cada cierto tiempo.
 * 2. Los Server Components no pueden escribir cookies (ver
 *    src/lib/supabase/server.ts), así que no pueden guardar un token nuevo.
 * 3. El proxy sí puede: pide a Supabase validar/refrescar el token y, si
 *    cambia, escribe las cookies nuevas tanto en la petición (para que la
 *    página que viene las lea) como en la respuesta (para el navegador).
 *
 * 4. Protege el panel: sin sesión, las rutas de `ADMIN_PATH_PREFIXES` mandan
 *    a /login. Aun así, cada página y Server Function del panel debe verificar al usuario
 * por su cuenta: el proxy es una primera barrera, no la única.
 */
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { HOME_AFTER_LOGIN, isAdminPath, LOGIN_PATH } from "@/lib/auth-routes";
import { publicEnv } from "@/lib/env";

export async function proxy(request: NextRequest) {
  // Respuesta por defecto: dejar pasar la petición tal cual.
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          // a) En la PETICIÓN: así la página que se renderiza a continuación
          //    ya ve el token nuevo.
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          // Se recrea la respuesta para que lleve la petición actualizada.
          response = NextResponse.next({ request });
          // b) En la RESPUESTA: así el navegador guarda el token nuevo.
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          // c) Cabeceras anti-caché que manda Supabase: una respuesta con
          //    cookies de sesión nunca debe guardarse en un CDN, o el token de
          //    un usuario podría servirse a otro.
          Object.entries(headers).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
        },
      },
    },
  );

  // No pongas código entre createServerClient y getClaims(): esta llamada es
  // la que valida el token y, si caducó, lo refresca (disparando setAll).
  // Usamos getClaims() y no getSession() porque getClaims() verifica la firma
  // del token; getSession() confiaría en la cookie sin comprobarla.
  const { data } = await supabase.auth.getClaims();
  const hasSession = Boolean(data?.claims);
  const { pathname } = request.nextUrl;

  // Revisión rápida (optimista): sin sesión no se ve el panel, y con sesión no
  // tiene sentido volver a la pantalla de entrada. La verificación real, que
  // también exige ser barbero, es `requireBarber()` en cada página.
  if (!hasSession && isAdminPath(pathname)) {
    return redirectKeepingCookies(request, LOGIN_PATH, response);
  }
  if (hasSession && pathname === LOGIN_PATH) {
    return redirectKeepingCookies(request, HOME_AFTER_LOGIN, response);
  }

  // Hay que devolver ESTA respuesta (con sus cookies). Si se creara otra con
  // NextResponse.next() se perderían las cookies refrescadas.
  return response;
}

/**
 * Redirige copiando las cookies que Supabase pudo haber refrescado en
 * `source`; si no se copian, el token nuevo se perdería en el salto.
 */
function redirectKeepingCookies(
  request: NextRequest,
  path: string,
  source: NextResponse,
): NextResponse {
  const redirect = NextResponse.redirect(new URL(path, request.url));
  source.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  source.headers.forEach((value, key) => {
    if (key.toLowerCase() === "cache-control") redirect.headers.set(key, value);
  });
  return redirect;
}

export const config = {
  matcher: [
    /*
     * Ejecutar el proxy en todas las rutas EXCEPTO:
     * - _next/static (JS y CSS compilados)
     * - _next/image (imágenes optimizadas)
     * - favicon.ico
     * - sw.js, *.webmanifest y panel-icon/ (service worker, ficha e ícono de la
     *   app instalada)
     * - archivos de imagen o sonido (svg, png, jpg, jpeg, gif, webp, avif, ico,
     *   mp3, wav, ogg)
     * Esos archivos no necesitan sesión y así no pagamos una llamada a
     * Supabase por cada uno.
     * El valor debe ser un texto fijo: Next lo analiza al compilar.
     */
    "/((?!_next/static|_next/image|favicon.ico|sw.js|panel-icon/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|mp3|wav|ogg|webmanifest)$).*)",
  ],
};
