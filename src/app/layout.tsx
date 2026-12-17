import type { Metadata, Viewport } from "next";
import { Fredoka, Nunito, Pixelify_Sans } from "next/font/google";

import { getThemeManifest } from "@/theme";
import { themeToCssVariables } from "@/theme/css-variables";

import "./globals.css";

/*
 * Tres fuentes con un rol cada una:
 * - Fredoka: títulos y nombres.
 * - Nunito: texto corrido.
 * - Pixelify Sans: SOLO horas, números, precios, logo y botón principal.
 * `next/font` las descarga al compilar y las sirve desde nuestro dominio.
 */
const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const pixelify = Pixelify_Sans({
  variable: "--font-pixelify",
  subsets: ["latin"],
  weight: ["700"],
});

export const metadata: Metadata = {
  title: "Mario Barber",
  description: "Reserva tu corte en Mario Barber en unos pocos toques.",
};

/** Pantalla completa hasta el notch y color de la barra del navegador. */
export function generateViewport(): Viewport {
  return {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
    // El teclado encoge la pantalla, así el botón fijo de abajo no queda tapado.
    interactiveWidget: "resizes-content",
    themeColor: getThemeManifest().colors.accent,
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  const theme = getThemeManifest();

  return (
    <html
      lang="es"
      className={`${fredoka.variable} ${nunito.variable} ${pixelify.variable} h-full antialiased`}
      style={themeToCssVariables(theme.colors)}
    >
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
