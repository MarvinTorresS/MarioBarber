import { PixelButtonLink } from "@/components/ui/pixel-button";
import { Card } from "@/components/ui/card";

/**
 * PROVISIONAL: el formulario para agendar llega en la Parte 3. Esta página
 * existe para que el botón "+ Agendar cita" y los turnos libres de la agenda
 * no lleven a un 404 mientras tanto.
 */
export default function NewAppointmentPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 p-5">
      <Card className="flex flex-col gap-2 p-5">
        <h1 className="font-display text-3xl font-bold">Agendar cita</h1>
        <p className="text-lg text-muted">
          Este formulario llega en la siguiente parte.
        </p>
      </Card>
      <PixelButtonLink href="/dashboard" variant="secondary" size="lg">
        Volver a la agenda
      </PixelButtonLink>
    </main>
  );
}
