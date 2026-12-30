"use client";

/**
 * "¡Listo!": el comprobante del cliente. Reemplaza al formulario en la misma
 * página en vez de tener su propia dirección: así ningún enlace compartido
 * enseña el nombre de alguien ni a qué hora va.
 */
import { useEffect, useRef } from "react";

import { Card } from "@/components/ui/card";
import { PixelButton } from "@/components/ui/pixel-button";
import { PixelIcon } from "@/components/ui/pixel-icon";

import type { OnlineBookingState } from "./online-booking-state";

type BookedState = Extract<OnlineBookingState, { status: "booked" }>;

export function BookingConfirmation({
  booking,
  onBookAnother,
}: {
  booking: BookedState;
  onBookAnother: () => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  // El botón que se tocó desapareció. Se sube al inicio y el lector de pantalla
  // lee la confirmación.
  useEffect(() => {
    window.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="flex flex-col gap-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <Card className="flex flex-col gap-4 p-5">
        <div className="flex items-center gap-3">
          <PixelIcon name="coin" cell={4} />
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="font-display text-3xl font-bold outline-none"
          >
            ¡Cita reservada!
          </h2>
        </div>
        <p className="text-lg break-words">
          {booking.customerName}, te esperamos:
        </p>
        <div className="rounded-2xl border-[3px] border-ink bg-coin px-4 py-3">
          <p className="font-display text-4xl leading-tight font-bold">
            {booking.timeLabel}
          </p>
          <p className="font-display text-xl leading-tight font-bold">
            {booking.dayLabel}
          </p>
        </div>
        <p className="flex justify-between gap-3 font-display text-xl font-bold">
          <span>{booking.serviceName}</span>
          <span>{booking.priceLabel}</span>
        </p>
        <p className="text-lg text-muted">
          Hazle una captura a esta pantalla para recordarla. Si no puedes venir,
          avísale a la barbería para que otra persona use el turno.
        </p>
      </Card>
      <PixelButton size="lg" onClick={onBookAnother}>
        Reservar otra cita
      </PixelButton>
    </div>
  );
}
