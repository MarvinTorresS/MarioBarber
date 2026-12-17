import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthShell } from "@/features/auth/ui/auth-shell";
import { ForgotPasswordForm } from "@/features/auth/ui/forgot-password-form";

export const metadata: Metadata = {
  title: "Cambiar contraseña · Mario Barber",
};

export default function ForgotPasswordPage({
  searchParams,
}: PageProps<"/forgot-password">) {
  return (
    <AuthShell>
      {/* `searchParams` se conoce hasta la petición, por eso va en Suspense. */}
      <Suspense>
        <Form searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function Form({
  searchParams,
}: {
  searchParams: PageProps<"/forgot-password">["searchParams"];
}) {
  const { error } = await searchParams;
  return <ForgotPasswordForm linkExpired={error === "link"} />;
}
