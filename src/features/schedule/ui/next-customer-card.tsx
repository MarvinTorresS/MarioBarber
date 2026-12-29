"use client";

/**
 * Tarjeta "Siguiente cliente": lo PRIMERO que Mario necesita ver.
 *
 * Es un Client Component porque tiene interacción (el botón "Llegó" muestra
 * "Guardando…" y un error si algo falla) y una animación de salida, que solo
 * se puede hacer en el navegador.
 *
 * Recibe textos ya formateados desde el servidor (no `Date`): así el cliente
 * no recalcula zonas horarias y el HTML del servidor y el del navegador
 * coinciden siempre (sin errores de "hydration mismatch").
 */
import { AnimatePresence, motion } from "motion/react";
import { useState, useTransition } from "react";

import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { PixelButton, pixelButtonClasses } from "@/components/ui/pixel-button";
import { PixelIcon } from "@/components/ui/pixel-icon";
import { cn } from "@/lib/cn";
import { playSound, unlockSound } from "@/lib/sound";

import { markArrived } from "../actions";

export type NextCustomer = {
  id: string;
  customerName: string;
  /** 8 dígitos o `null`. */
  phone: string | null;
  serviceName: string;
  /** "10:30" */
  timeLabel: string;
  /** "en 20 min" o "ahora" */
  startsInLabel: string;
  isNow: boolean;
};

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

export function NextCustomerCard({ next }: { next: NextCustomer | null }) {
  return (
    // `popLayout`: la tarjeta que sale deja de ocupar espacio de inmediato y
    // la nueva entra en su lugar, sin que la lista de abajo "salte" dos veces.
    // `initial={false}`: al abrir la página no se anima (ya estaba ahí).
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.section
        key={next?.id ?? "done"}
        aria-live="polite"
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -24 }}
        transition={{ duration: 0.22, ease: EASE_OUT }}
      >
        {next ? <CustomerDetails next={next} /> : <DayDone />}
      </motion.section>
    </AnimatePresence>
  );
}

function CustomerDetails({ next }: { next: NextCustomer }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleArrived() {
    setError(null);
    // El audio se habilita AHORA, dentro del toque; la moneda suena después,
    // solo si el servidor confirma que se guardó.
    unlockSound();
    // `startTransition` marca la llamada como "en curso" (`isPending`) mientras
    // el servidor responde y refresca la agenda.
    startTransition(async () => {
      const result = await markArrived(next.id);
      playSound(result.ok ? "coin" : "error");
      if (!result.ok) setError(result.message);
    });
  }

  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between gap-3">
        <span
          className={cn(
            "rounded-lg border-[3px] border-ink px-3 py-1 font-pixel text-lg uppercase",
            next.isNow ? "bg-coin" : "bg-background",
          )}
        >
          {next.isNow ? "Ahora" : "Siguiente"}
        </span>
        <p className="text-right">
          <span className="font-pixel text-3xl">{next.timeLabel}</span>
          <span className="block text-lg text-muted">{next.startsInLabel}</span>
        </p>
      </div>

      <div>
        <h2 className="font-display text-3xl font-bold break-words">
          {next.customerName}
        </h2>
        <p className="text-lg text-muted">{next.serviceName}</p>
      </div>

      {error && <Notice tone="error">{error}</Notice>}

      <div className="grid grid-cols-2 gap-3">
        <PixelButton
          variant="success"
          size="lg"
          onClick={handleArrived}
          disabled={isPending}
        >
          <PixelIcon name="star" cell={2} />
          {isPending ? "Guardando…" : "Llegó"}
        </PixelButton>
        {next.phone ? (
          // `tel:` abre el marcador del teléfono con el número listo.
          <a
            href={`tel:+506${next.phone}`}
            className={pixelButtonClasses({ variant: "secondary", size: "lg" })}
          >
            Llamar
          </a>
        ) : (
          <PixelButton variant="secondary" size="lg" disabled>
            Sin teléfono
          </PixelButton>
        )}
      </div>
    </Card>
  );
}

function DayDone() {
  return (
    <Card className="flex items-center gap-4 p-5">
      <PixelIcon name="coin" cell={4} />
      <div>
        <h2 className="font-display text-2xl font-bold">¡Listo por hoy!</h2>
        <p className="text-lg text-muted">No quedan clientes pendientes.</p>
      </div>
    </Card>
  );
}
