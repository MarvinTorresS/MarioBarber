/**
 * Marco de las pantallas de acceso: mascota grande arriba (dentro del header
 * azul dentado), el logo y luego el contenido. Mascota y logo vienen del tema.
 */
import type { ReactNode } from "react";

import { GameHeader } from "@/components/ui/game-header";
import { Mascot } from "@/components/ui/mascot";
import { getThemeManifest } from "@/theme";

export function AuthShell({ children }: { children: ReactNode }) {
  const theme = getThemeManifest();

  return (
    <div className="flex min-h-dvh flex-col">
      <GameHeader className="flex justify-center pb-2">
        <Mascot mascot={theme.mascot} size={128} />
      </GameHeader>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {/* eslint-disable-next-line @next/next/no-img-element -- SVG pixel art estático */}
        <img
          src={theme.logo}
          alt={theme.name}
          width={220}
          height={89}
          className="mx-auto"
          style={{ imageRendering: "pixelated" }}
        />
        {children}
      </main>
    </div>
  );
}
