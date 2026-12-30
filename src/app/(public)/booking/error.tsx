"use client";

/**
 * Lo que ve un cliente si la página falla (por ejemplo, sin conexión con la
 * base). El detalle técnico queda en el log del servidor.
 */
import { Card } from "@/components/ui/card";
import { PixelButton } from "@/components/ui/pixel-button";

export default function BookingError({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5">
      <Card className="flex flex-col gap-4 p-5" role="alert">
        <h1 className="font-display text-2xl font-bold">
          No pudimos cargar los turnos
        </h1>
        <p className="text-lg text-muted">
          Inténtalo otra vez en un momento. Si sigue igual, habla con la
          barbería para apartar tu cita.
        </p>
        <PixelButton variant="primary" size="lg" onClick={() => retry()}>
          Reintentar
        </PixelButton>
      </Card>
    </main>
  );
}
