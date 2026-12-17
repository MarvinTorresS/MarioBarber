/**
 * Botón grande con sombra dura.
 *
 * - Mide mínimo 48 px de alto (56 px el tamaño `lg`), cómodo para un pulgar.
 * - Al presionar, baja 3 px y su sombra se encoge a 1 px: parece que se hunde.
 *   Eso dura 120 ms y se activa con `:active`, que funciona igual con dedo
 *   que con mouse (no depende de `:hover`).
 * - La fuente pixel es solo para la acción principal (`variant="primary"`).
 */
import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps } from "react";

import { cn } from "@/lib/cn";

type Variant = "primary" | "success" | "secondary" | "coin";
type Size = "md" | "lg" | "icon";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-2xl border-[3px] " +
  "border-ink text-center shadow-pixel transition-[transform,box-shadow] " +
  "duration-120 ease-out active:translate-x-[3px] active:translate-y-[3px] " +
  "active:shadow-pixel-pressed disabled:translate-x-0 disabled:translate-y-0 " +
  "disabled:cursor-not-allowed disabled:border-muted disabled:bg-background " +
  "disabled:text-muted disabled:shadow-none";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-primary font-pixel text-xl tracking-wide text-white uppercase",
  success: "bg-success font-display text-xl font-bold text-white",
  secondary: "bg-surface font-display text-xl font-bold text-ink",
  coin: "bg-coin font-display text-xl font-bold text-ink",
};

const SIZES: Record<Size, string> = {
  md: "min-h-12 px-5",
  lg: "min-h-14 w-full px-5",
  // Cuadrado de 48 px para botones que solo llevan un ícono.
  icon: "size-12",
};

type StyleOptions = { variant?: Variant; size?: Size; className?: string };

export function pixelButtonClasses({
  variant = "secondary",
  size = "md",
  className,
}: StyleOptions = {}): string {
  return cn(BASE, VARIANTS[variant], SIZES[size], className);
}

type PixelButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & StyleOptions;

export function PixelButton({
  variant,
  size,
  className,
  type = "button",
  ...props
}: PixelButtonProps) {
  return (
    <button
      type={type}
      className={pixelButtonClasses({ variant, size, className })}
      {...props}
    />
  );
}

type PixelButtonLinkProps = ComponentProps<typeof Link> & StyleOptions;

/** Mismo aspecto que el botón, pero es un enlace (navega a otra pantalla). */
export function PixelButtonLink({
  variant,
  size,
  className,
  ...props
}: PixelButtonLinkProps) {
  return (
    <Link
      className={pixelButtonClasses({ variant, size, className })}
      {...props}
    />
  );
}
