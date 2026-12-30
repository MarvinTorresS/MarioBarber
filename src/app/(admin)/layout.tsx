import type { ReactNode } from "react";
import { Suspense } from "react";

import { ThemeSounds } from "@/components/ui/theme-sounds";
import { requireBarber } from "@/features/auth/infrastructure/current-barber";
import { panelMetadata } from "@/lib/panel-metadata";
import { getThemeManifest } from "@/theme";

export const metadata = panelMetadata;

/**
 * Todo lo que está dentro de `(admin)` exige sesión de Mario.
 *
 * Leer la sesión usa cookies (dato de la petición), así que va dentro de
 * <Suspense>: el navegador ve de inmediato el "Cargando…" y el contenido
 * llega en cuanto Supabase contesta.
 *
 * Ojo: un layout NO basta como seguridad (Next puede renderizar páginas sin
 * pasar por él). Por eso cada página y cada acción vuelve a llamar a
 * `requireBarber()` antes de leer datos.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <p className="p-6 text-center font-display text-xl font-semibold">
          Cargando…
        </p>
      }
    >
      <ThemeSounds files={getThemeManifest().sounds} />
      <Gate>{children}</Gate>
    </Suspense>
  );
}

async function Gate({ children }: { children: ReactNode }) {
  await requireBarber();
  return children;
}
