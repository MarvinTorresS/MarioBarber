"use client";

import Link from "next/link";
import { useActionState } from "react";

import { Notice } from "@/components/ui/notice";
import { PixelButton } from "@/components/ui/pixel-button";
import { PixelInput } from "@/components/ui/pixel-input";

import { requestPasswordReset, type FormState } from "../actions";

const initialState: FormState = {};

export function ForgotPasswordForm({ linkExpired }: { linkExpired: boolean }) {
  const [state, formAction, pending] = useActionState(
    requestPasswordReset,
    initialState,
  );

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      <h1 className="font-display text-3xl font-bold">Cambiar contraseña</h1>
      <p>Escribe tu correo y te enviamos un enlace para elegir una nueva.</p>

      {linkExpired && !state.success && (
        <Notice tone="error">
          Ese enlace ya no sirve. Pide uno nuevo aquí abajo.
        </Notice>
      )}
      {state.success && <Notice tone="success">{state.success}</Notice>}

      <PixelInput
        label="Correo"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="go"
        defaultValue={state.email}
        error={state.fieldErrors?.email}
        placeholder="mario@correo.com"
      />

      <PixelButton
        type="submit"
        variant="primary"
        size="lg"
        disabled={pending}
        aria-busy={pending}
      >
        {pending ? "Enviando…" : "Enviar enlace"}
      </PixelButton>

      <Link
        href="/login"
        className="flex min-h-12 items-center justify-center font-display text-lg font-semibold text-accent-dark underline underline-offset-4"
      >
        Volver a entrar
      </Link>
    </form>
  );
}
