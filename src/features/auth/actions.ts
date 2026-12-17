"use server";

/**
 * Server Actions de acceso: se ejecutan SOLO en el servidor cuando el
 * formulario se envía. Devuelven un "estado" (`FormState`) que el formulario
 * muestra; si todo sale bien, hacen `redirect()` y no devuelven nada.
 */
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { HOME_AFTER_LOGIN, LOGIN_PATH } from "@/lib/auth-routes";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
} from "./application/schemas";

export type FormState = {
  /** Error general del formulario. */
  message?: string;
  /** Error de un campo concreto. */
  fieldErrors?: Partial<Record<"email" | "password" | "confirm", string>>;
  /** Mensaje de éxito (cuando no hay redirect). */
  success?: string;
  /** Se devuelve para no borrar lo que Mario ya escribió. */
  email?: string;
};

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function login(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const email = field(formData, "email");
  const parsed = loginSchema.safeParse({
    email,
    password: field(formData, "password"),
  });

  if (!parsed.success) {
    const errors = parsed.error.flatten().fieldErrors;
    return {
      email,
      fieldErrors: {
        email: errors.email?.[0],
        password: errors.password?.[0],
      },
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    // Mensaje genérico a propósito: no revela si el correo existe.
    return {
      email,
      message: "Correo o contraseña incorrectos. Revisa e inténtalo de nuevo.",
    };
  }

  // La cuenta debe estar enlazada a un barbero (ver current-barber.ts).
  const { data: barber } = await supabase
    .from("barbers")
    .select("id")
    .maybeSingle();
  if (!barber) {
    await supabase.auth.signOut();
    return {
      email,
      message: "Esta cuenta no tiene acceso al panel de Mario Barber.",
    };
  }

  redirect(HOME_AFTER_LOGIN);
}

export async function logout(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect(LOGIN_PATH);
}

export async function requestPasswordReset(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const email = field(formData, "email");
  const parsed = forgotPasswordSchema.safeParse({ email });
  if (!parsed.success) {
    return {
      email,
      fieldErrors: { email: parsed.error.flatten().fieldErrors.email?.[0] },
    };
  }

  const origin = (await headers()).get("origin");
  const supabase = await createSupabaseServerClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    // Supabase solo acepta direcciones de su lista "Redirect URLs".
    redirectTo: origin
      ? `${origin}/auth/callback?next=/reset-password`
      : undefined,
  });

  // Misma respuesta exista o no el correo (no revela qué cuentas existen).
  return {
    email,
    success:
      "Si el correo está registrado, te enviamos un enlace para cambiar la contraseña.",
  };
}

export async function updatePassword(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = resetPasswordSchema.safeParse({
    password: field(formData, "password"),
    confirm: field(formData, "confirm"),
  });
  if (!parsed.success) {
    const errors = parsed.error.flatten().fieldErrors;
    return {
      fieldErrors: {
        password: errors.password?.[0],
        confirm: errors.confirm?.[0],
      },
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });
  if (error) {
    return {
      message:
        "No se pudo cambiar la contraseña. Pide un enlace nuevo e inténtalo otra vez.",
    };
  }

  redirect(HOME_AFTER_LOGIN);
}
