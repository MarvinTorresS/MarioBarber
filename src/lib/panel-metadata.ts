import type { Metadata } from "next";

/**
 * Metadatos de las pantallas de Mario: hacen que se puedan instalar como app.
 * Los usan el panel y el login, porque desde cualquiera de los dos se puede
 * tocar "Agregar a inicio".
 */
export const panelMetadata: Metadata = {
  manifest: "/panel.webmanifest",
  appleWebApp: { capable: true, title: "Mario Barber" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};
