"use client";

import { useActionState } from "react";

import { Notice } from "@/components/ui/notice";
import { PixelButton } from "@/components/ui/pixel-button";

import { updatePassword, type FormState } from "../actions";
import { PasswordInput } from "./password-input";

const initialState: FormState = {};

export function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState(
    updatePassword,
    initialState,
  );

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      <h1 className="font-display text-3xl font-bold">Contraseña nueva</h1>
      {state.message && <Notice tone="error">{state.message}</Notice>}

      <PasswordInput
        label="Contraseña nueva"
        name="password"
        autoComplete="new-password"
        enterKeyHint="next"
        error={state.fieldErrors?.password}
      />
      <PasswordInput
        label="Repite la contraseña"
        name="confirm"
        autoComplete="new-password"
        enterKeyHint="go"
        error={state.fieldErrors?.confirm}
      />

      <PixelButton
        type="submit"
        variant="primary"
        size="lg"
        disabled={pending}
        aria-busy={pending}
      >
        {pending ? "Guardando…" : "Guardar"}
      </PixelButton>
    </form>
  );
}
