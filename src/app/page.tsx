import { redirect } from "next/navigation";

import { HOME_AFTER_LOGIN } from "@/lib/auth-routes";

/**
 * La raíz (`/`) no tiene pantalla propia: manda siempre a la agenda.
 *
 * No hace falta revisar aquí la sesión. Si no la hay, el proxy
 * (src/proxy.ts) detiene la visita a la agenda y la manda a /login; así la
 * regla de "quién entra" vive en un solo lugar.
 *
 * Los clientes no pasan por aquí: su enlace es /booking.
 */
export default function HomePage() {
  redirect(HOME_AFTER_LOGIN);
}
