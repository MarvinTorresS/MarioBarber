import { getThemeManifest } from "@/theme";

// Página de inicio provisional: solo muestra el logo del tema activo
// mientras se construyen la reserva y el panel.
export default function HomePage() {
  const theme = getThemeManifest();

  return (
    <main
      className="flex flex-1 flex-col items-center justify-center gap-6 p-8"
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
      <p className="text-lg" style={{ color: theme.colors.accent }}>
        Online booking is coming soon.
      </p>
    </main>
  );
}
