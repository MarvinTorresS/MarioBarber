/**
 * Destino del enlace del correo de "olvidé mi contraseña".
 *
 * Supabase nos devuelve aquí con `?code=...`. Lo cambiamos por una sesión
 * (cookies) y mandamos a Mario a `next` para que escriba la contraseña nueva.
 */
import { NextResponse, type NextRequest } from "next/server";

import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  // Solo rutas internas: evita que el enlace nos mande a otro sitio.
  const next = searchParams.get("next");
  const safeNext = next && /^\/(?!\/)/.test(next) ? next : "/reset-password";

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${safeNext}`);
  }

  return NextResponse.redirect(`${origin}/forgot-password?error=link`);
}
