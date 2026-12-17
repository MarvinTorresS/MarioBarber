import type { HTMLAttributes } from "react";

import { cn } from "@/lib/cn";

/** Tarjeta blanca con borde de tinta y sombra dura. No se anidan tarjetas. */
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border-[3px] border-ink bg-surface shadow-pixel",
        className,
      )}
      {...props}
    />
  );
}
