/**
 * GET /panel.webmanifest: la "ficha" que permite instalar la app en el teléfono.
 *
 * No se usa la convención `app/manifest.ts` porque Next la enlaza en TODAS las
 * páginas, y un cliente que instalara la página de reservas acabaría en el login
 * de Mario. Esta se enlaza solo en el panel y en el login (ver `panelMetadata`).
 */
import type { MetadataRoute } from "next";
import { NextResponse } from "next/server";

import { HOME_AFTER_LOGIN } from "@/lib/auth-routes";
import { getThemeManifest } from "@/theme";

export function GET() {
  const { name, colors } = getThemeManifest();
  const manifest: MetadataRoute.Manifest = {
    id: "/dashboard",
    name: `${name} · Agenda`,
    short_name: name,
    description: "La agenda de la barbería.",
    lang: "es-CR",
    start_url: HOME_AFTER_LOGIN,
    // Toda la app: el login también debe abrirse dentro de ella.
    scope: "/",
    // Sin barra del navegador. iPhone lo exige para permitir notificaciones.
    display: "standalone",
    background_color: colors.background,
    theme_color: colors.accent,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
  return NextResponse.json(manifest, {
    headers: { "Content-Type": "application/manifest+json" },
  });
}
