import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

/**
 * Aviso dentro de un formulario. El texto siempre va en tinta (contraste alto)
 * y el tipo de aviso se distingue por el borde y un tinte suave, no solo por
 * color: el mensaje en sí dice qué pasó.
 */
export function Notice({
  tone,
  children,
}: {
  tone: "error" | "success";
  children: ReactNode;
}) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-xl border-[3px] px-4 py-3 font-bold",
        tone === "error"
          ? "border-primary bg-primary/10"
          : "border-success bg-success/10",
      )}
    >
      {children}
    </p>
  );
}
