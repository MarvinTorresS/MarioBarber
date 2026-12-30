import type { Metadata } from "next";

import { AuthShell } from "@/features/auth/ui/auth-shell";
import { LoginForm } from "@/features/auth/ui/login-form";
import { panelMetadata } from "@/lib/panel-metadata";

export const metadata: Metadata = {
  ...panelMetadata,
  title: "Entrar · Mario Barber",
};

export default function LoginPage() {
  return (
    <AuthShell>
      <LoginForm />
    </AuthShell>
  );
}
