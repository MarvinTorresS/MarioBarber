import { Suspense } from "react";

import { ActiveServiceList } from "@/features/booking/ui/active-service-list";
import { getThemeManifest } from "@/theme";

// Página de inicio provisional: muestra el logo del tema activo y los
// servicios activos leídos de Supabase (prueba de punta a punta de la conexión
// y de RLS: un visitante anónimo solo puede leer servicios activos).
export default function HomePage() {
  const theme = getThemeManifest();

  return (
    <main
      className="flex flex-1 flex-col items-center justify-center gap-8 p-8"
      style={{ backgroundColor: theme.colors.background }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG pixel art estático */}
      <img
        src={theme.logo}
        alt={theme.name}
        width={286}
        height={116}
        style={{ imageRendering: "pixelated" }}
      />

      <section className="flex w-full flex-col items-center gap-4">
        <h1
          className="text-3xl font-bold"
          style={{ color: theme.colors.accent }}
        >
          Servicios
        </h1>
        {/*
          Con `cacheComponents` activo, Next.js genera de antemano (prerender)
          todo lo que puede, como el logo. La lista depende de la petición
          (lee cookies), así que va dentro de <Suspense>: el navegador recibe
          primero el `fallback` y la lista llega en la misma respuesta en
          cuanto Supabase contesta (streaming).
        */}
        <Suspense
          fallback={
            <p className="text-xl" style={{ color: theme.colors.accent }}>
              Cargando servicios…
            </p>
          }
        >
          <ActiveServiceList
            textColor={theme.colors.accent}
            priceColor={theme.colors.primary}
          />
        </Suspense>
      </section>
    </main>
  );
}
