/**
 * GET /panel-icon/512: el ícono de la app instalada y de las notificaciones.
 *
 * El logo de Mario no está en el repositorio (es público), sino en Supabase
 * Storage. Aquí se dibuja sobre el azul de la marca, en el tamaño que se pida:
 * así basta con la imagen que ya usa la mascota y no hay que exportar otras.
 *
 * Si no hay logo alojado, o no se puede descargar, se usa el ícono original de
 * `public/icons`: la app siempre tiene uno.
 */
import { NextResponse, type NextRequest } from "next/server";
import sharp from "sharp";

import { getThemeManifest } from "@/theme";

/** Tamaños permitidos y su archivo de respaldo. Otro número da un 404. */
const FALLBACK_ICONS: Readonly<Record<string, string>> = {
  "180": "/icons/apple-touch-icon.png",
  "192": "/icons/icon-192.png",
  "512": "/icons/icon-512.png",
};

/**
 * Android recorta los íconos en círculo o en otras formas. El 80 % central es la
 * "zona segura" que nunca se corta.
 */
const LOGO_SCALE = 0.8;

const TIMEOUT_MS = 5_000;

export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/panel-icon/[size]">,
) {
  const { size } = await params;
  if (!Object.hasOwn(FALLBACK_ICONS, size)) {
    return new NextResponse(null, { status: 404 });
  }

  const { mascot, colors } = getThemeManifest();
  if (mascot.sprite.startsWith("https://")) {
    try {
      const icon = await drawIcon({
        logo: await download(mascot.sprite),
        size: Number(size),
        background: colors.accent,
      });
      return new NextResponse(new Uint8Array(icon), {
        headers: {
          "Content-Type": "image/png",
          "Cache-Control": "public, max-age=86400",
        },
      });
    } catch (error) {
      console.error("No se pudo dibujar el ícono con el logo:", error);
    }
  }
  return NextResponse.redirect(new URL(FALLBACK_ICONS[size], request.url));
}

/** Un cuadrado de color con el logo centrado encima. */
async function drawIcon({
  logo,
  size,
  background,
}: {
  logo: Buffer;
  size: number;
  background: string;
}): Promise<Buffer> {
  const logoSize = Math.round(size * LOGO_SCALE);
  const resizedLogo = await sharp(logo)
    .resize(logoSize, logoSize, { fit: "inside" })
    .png()
    .toBuffer();

  return sharp({
    create: { width: size, height: size, channels: 3, background },
  })
    .composite([{ input: resizedLogo }])
    .png()
    .toBuffer();
}

async function download(url: string): Promise<Buffer> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`El logo respondió ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}
