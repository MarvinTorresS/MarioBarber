/**
 * Qué rutas pide el proxy que tengan sesión.
 *
 * Los grupos de carpetas como `(admin)` NO aparecen en la URL, así que el
 * proxy no puede "ver" el grupo: necesita la lista de prefijos reales. Cada
 * pantalla nueva del panel de Mario se agrega aquí.
 */
export const ADMIN_PATH_PREFIXES = [
  "/dashboard",
  "/appointments",
  "/blocks",
  "/prices",
] as const;

export const LOGIN_PATH = "/login";
export const HOME_AFTER_LOGIN = "/dashboard";

/** `/dashboard` y `/dashboard/x` sí; `/dashboardx` no. */
export function isAdminPath(pathname: string): boolean {
  return ADMIN_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
