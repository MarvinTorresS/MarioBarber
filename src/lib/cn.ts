/**
 * Une nombres de clases ignorando los valores vacíos.
 * Ejemplo: cn("a", false && "b", "c") -> "a c"
 */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
