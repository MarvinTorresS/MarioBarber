import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";

import { getCurrentBarber } from "@/features/auth/infrastructure/current-barber";
import { AuthShell } from "@/features/auth/ui/auth-shell";
import { ResetPasswordForm } from "@/features/auth/ui/reset-password-form";

export const metadata: Metadata = { title: "Contraseña nueva · Mario Barber" };

export default function ResetPasswordPage() {
  return (
    <AuthShell>
      <Suspense>
        <Guarded />
      </Suspense>
    </AuthShell>
  );
}

/** Solo se llega con el enlace del correo (que ya abrió una sesión). */
async function Guarded() {
  const barber = await getCurrentBarber();
  if (!barber) redirect("/forgot-password?error=link");
  return <ResetPasswordForm />;
}
