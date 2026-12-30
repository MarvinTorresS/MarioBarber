import type { ReactNode } from "react";

/**
 * Una pregunta del formulario ("¿Cuándo?", "¿Qué se hace?"...). La comparten el
 * formulario de Mario y el de los clientes.
 *
 * `fieldset` + `legend` es la forma semántica de agrupar controles: el lector
 * de pantalla dice la pregunta antes de leer cada opción.
 */
export function FormSection({
  title,
  error,
  children,
}: {
  title: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <fieldset
      // `data-invalid` lo usa el formulario para llevar a la persona al error, y
      // `tabIndex={-1}` permite enfocar el grupo desde código (no con Tab).
      data-invalid={error ? true : undefined}
      tabIndex={-1}
      className="flex min-w-0 scroll-mt-4 flex-col outline-none"
    >
      <legend className="mb-3 font-display text-2xl font-bold">{title}</legend>
      {error && (
        <p
          role="alert"
          className="mb-3 rounded-lg border-2 border-primary bg-primary/10 px-3 py-2 font-bold"
        >
          {error}
        </p>
      )}
      {children}
    </fieldset>
  );
}
