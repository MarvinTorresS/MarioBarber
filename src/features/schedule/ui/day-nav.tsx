/**
 * Flechas para ver el día anterior o el siguiente.
 *
 * El día elegido vive en la URL (`/dashboard?date=2026-12-18`), no en un
 * estado de React. Ventajas: el botón "atrás" del teléfono funciona, se puede
 * recargar sin perder el día, y la página sigue siendo un Server Component.
 */
import Link from "next/link";

import { PixelIcon } from "@/components/ui/pixel-icon";
import { pixelButtonClasses } from "@/components/ui/pixel-button";
import { addBusinessDays } from "@/features/booking/domain/business-time";

import { formatDayLabel } from "@/features/booking/ui/format";

function dayHref(date: string | null): string {
  return date ? `/dashboard?date=${date}` : "/dashboard";
}

export function DayNav({ date, isToday }: { date: string; isToday: boolean }) {
  return (
    <nav aria-label="Cambiar de día" className="flex items-center gap-3">
      <Link
        href={dayHref(addBusinessDays(date, -1))}
        aria-label="Día anterior"
        className={pixelButtonClasses({ size: "icon" })}
      >
        <PixelIcon name="arrow" direction="left" />
      </Link>
      <div className="min-w-0 flex-1 text-center">
        <p className="font-display text-xl font-bold">{formatDayLabel(date)}</p>
        {isToday ? (
          <p className="text-lg text-muted">Hoy</p>
        ) : (
          <Link href="/dashboard" className="text-lg text-accent underline">
            Volver a hoy
          </Link>
        )}
      </div>
      <Link
        href={dayHref(addBusinessDays(date, 1))}
        aria-label="Día siguiente"
        className={pixelButtonClasses({ size: "icon" })}
      >
        <PixelIcon name="arrow" />
      </Link>
    </nav>
  );
}
