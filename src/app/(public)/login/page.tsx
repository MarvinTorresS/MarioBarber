import type { Metadata } from "next";

import { AuthShell } from "@/features/auth/ui/auth-shell";
import { LoginForm } from "@/features/auth/ui/login-form";

export const metadata: Metadata = { title: "Entrar · Mario Barber" };

export default function LoginPage() {
  return (
    <AuthShell>
      <LoginForm />
    </AuthShell>
  );
}
