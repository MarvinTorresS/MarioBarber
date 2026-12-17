"use client";

/**
 * Campo de contraseña con botón de ojo para mostrarla u ocultarla.
 * Es un Client Component porque guarda un estado (visible / oculta).
 */
import { useState } from "react";

import { PixelButton } from "@/components/ui/pixel-button";
import { PixelIcon } from "@/components/ui/pixel-icon";
import { PixelInput } from "@/components/ui/pixel-input";

type PasswordInputProps = {
  label: string;
  name: string;
  autoComplete: "current-password" | "new-password";
  error?: string;
  enterKeyHint?: "next" | "go" | "done";
};

export function PasswordInput({
  label,
  name,
  autoComplete,
  error,
  enterKeyHint,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <PixelInput
      label={label}
      name={name}
      type={visible ? "text" : "password"}
      autoComplete={autoComplete}
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      enterKeyHint={enterKeyHint}
      error={error}
      trailing={
        <PixelButton
          variant="secondary"
          aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
          aria-pressed={visible}
          onClick={() => setVisible((value) => !value)}
          size="icon"
          className="shadow-none"
        >
          <PixelIcon name={visible ? "eye-off" : "eye"} cell={3} />
        </PixelButton>
      }
    />
  );
}
