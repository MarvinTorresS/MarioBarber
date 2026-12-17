import type { InputHTMLAttributes, ReactNode } from "react";
import { useId } from "react";

import { cn } from "@/lib/cn";

type PixelInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  label: string;
  /** Mensaje de error: dice el problema y cómo arreglarlo. */
  error?: string;
  /** Algo a la derecha dentro del campo (ej. el botón del ojo). */
  trailing?: ReactNode;
};

/** Campo de 56 px de alto con su etiqueta visible (nunca solo placeholder). */
export function PixelInput({
  label,
  error,
  trailing,
  className,
  ...props
}: PixelInputProps) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="font-display text-xl font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            "h-14 w-full rounded-xl border-[3px] bg-surface px-4 text-lg font-bold",
            "text-ink placeholder:font-semibold placeholder:text-muted",
            error ? "border-primary" : "border-ink",
            trailing ? "pr-16" : false,
            className,
          )}
          {...props}
        />
        {trailing && (
          <div className="absolute inset-y-0 right-1 flex items-center">
            {trailing}
          </div>
        )}
      </div>
      {error && (
        <p
          id={errorId}
          role="alert"
          className="rounded-lg border-2 border-primary bg-primary/10 px-3 py-2 font-bold"
        >
          {error}
        </p>
      )}
    </div>
  );
}
