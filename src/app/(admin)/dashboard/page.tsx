import { Suspense } from "react";

import { PixelButton } from "@/components/ui/pixel-button";
import { logout } from "@/features/auth/actions";
import { requireBarber } from "@/features/auth/infrastructure/current-barber";

// PROVISIONAL: la agenda real llega en la Parte 2. Por ahora confirma que el
// login funciona y permite salir.
export default function DashboardPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 p-5">
      <Suspense>
        <Greeting />
      </Suspense>
      <form action={logout}>
        <PixelButton type="submit" variant="secondary" size="lg">
          Salir
        </PixelButton>
      </form>
    </main>
  );
}

async function Greeting() {
  const barber = await requireBarber();
  return (
    <h1 className="font-display text-3xl font-bold">¡Hola, {barber.name}!</h1>
  );
}
