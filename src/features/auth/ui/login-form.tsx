"use client";

import Link from "next/link";
import { useActionState } from "react";

import { Notice } from "@/components/ui/notice";
import { PixelButton } from "@/components/ui/pixel-button";
import { PixelInput } from "@/components/ui/pixel-input";

import { login, type FormState } from "../actions";
import { PasswordInput } from "./password-input";

const initialState: FormState = {};

export function LoginForm() {
  // `pending` es true mientras el servidor revisa el correo y la contraseña.
  const [state, formAction, pending] = useActionState(login, initialState);

  return (
    // noValidate: los errores los escribe nuestro servidor, en español claro.
    <form action={formAction} noValidate className="flex flex-col gap-5">
      {state.message && <Notice tone="error">{state.message}</Notice>}

      <PixelInput
        label="Correo"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="next"
        defaultValue={state.email}
        error={state.fieldErrors?.email}
        placeholder="mario@correo.com"
      />
      <PasswordInput
        label="Contraseña"
        name="password"
        autoComplete="current-password"
        enterKeyHint="go"
        error={state.fieldErrors?.password}
      />

      <Link
        href="/forgot-password"
        className="flex min-h-12 items-center justify-center font-display text-lg font-semibold text-accent-dark underline underline-offset-4"
      >
        ¿Olvidaste tu contraseña?
      </Link>

      <PixelButton
        type="submit"
        variant="primary"
        size="lg"
        disabled={pending}
        aria-busy={pending}
      >
        {pending ? "Entrando…" : "Entrar"}
      </PixelButton>
    </form>
  );
}
