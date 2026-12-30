"use client";

/**
 * "Avisos en este teléfono": activar o quitar las notificaciones de citas nuevas.
 *
 * Es por teléfono, no por cuenta: el permiso lo guarda cada navegador.
 */
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { PixelButton } from "@/components/ui/pixel-button";
import { playSound } from "@/lib/sound";

import { removePushSubscription, savePushSubscription } from "../actions";
import {
  getDeviceSubscription,
  getPushSupport,
  subscribeDevice,
} from "./push-device";

type Status =
  | "checking"
  | "unsupported"
  | "needs-install"
  | "denied"
  | "inactive"
  | "active";

const ACTIVATION_ERROR =
  "No se pudieron activar los avisos. Revisa la conexión e inténtalo otra vez.";

export function NotificationSettings({
  vapidPublicKey,
}: {
  vapidPublicKey: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("checking");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    // El estado real vive en el navegador, no en React: se pregunta al llegar.
    readStatus().then(setStatus, (cause) => {
      console.error(cause);
      setStatus("inactive");
    });
  }, []);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const { serviceWorker } = navigator;
    // El service worker avisa cuando entra una cita: si Mario tiene la agenda
    // abierta, se actualiza sola y suena igual que al agendar. Si la app no está
    // a la vista no suena aquí: de eso se encarga el tono del teléfono.
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type !== "agenda-changed") return;
      router.refresh();
      if (document.visibilityState === "visible") playSound("booked");
    };
    serviceWorker.addEventListener("message", handleMessage);
    return () => serviceWorker.removeEventListener("message", handleMessage);
  }, [router]);

  function activate() {
    setError(null);
    startTransition(async () => {
      try {
        // iPhone exige pedir el permiso como respuesta directa a un toque, así
        // que va primero, antes de cualquier otra espera.
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          setStatus(permission === "denied" ? "denied" : "inactive");
          return;
        }
        const subscription = await subscribeDevice(vapidPublicKey);
        const result = await savePushSubscription(subscription.toJSON(), {
          welcome: true,
        });
        if (!result.ok) {
          // Sin la fila en la base no llegaría nada: se deshace para no mostrar
          // "activados" cuando no es cierto.
          await subscription.unsubscribe();
          setError(ACTIVATION_ERROR);
          return;
        }
        setStatus("active");
      } catch (cause) {
        console.error(cause);
        setError(ACTIVATION_ERROR);
      }
    });
  }

  function deactivate() {
    setError(null);
    startTransition(async () => {
      try {
        const subscription = await getDeviceSubscription();
        if (subscription) {
          await removePushSubscription(subscription.endpoint);
          // Aunque fallara lo anterior, sin suscripción ya no llega nada, y el
          // próximo envío borra la fila sola (respuesta "gone").
          await subscription.unsubscribe();
        }
        setStatus("inactive");
      } catch (cause) {
        console.error(cause);
        setError("No se pudieron quitar los avisos. Inténtalo otra vez.");
      }
    });
  }

  if (status === "checking" || status === "unsupported") return null;

  return (
    <Card className="flex flex-col gap-4 p-5">
      <div>
        <h2 className="font-display text-2xl font-bold">
          Avisos en este teléfono
        </h2>
        <p role="status" className="text-lg text-muted">
          {DESCRIPTIONS[status]}
        </p>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      {status === "inactive" && (
        <PixelButton
          variant="coin"
          size="lg"
          onClick={activate}
          disabled={isPending}
        >
          {isPending ? "Activando…" : "Activar avisos"}
        </PixelButton>
      )}
      {status === "active" && (
        <PixelButton size="lg" onClick={deactivate} disabled={isPending}>
          {isPending ? "Quitando…" : "Quitar avisos"}
        </PixelButton>
      )}
    </Card>
  );
}

const DESCRIPTIONS: Record<
  Exclude<Status, "checking" | "unsupported">,
  string
> = {
  "needs-install":
    "Primero agrega la app a tu inicio: en Safari toca Compartir y luego “Agregar a inicio”. Ábrela desde ese ícono y aquí podrás activarlos.",
  denied:
    "Están bloqueados. Actívalos en los ajustes de notificaciones del teléfono para esta app y vuelve a entrar.",
  inactive: "Recibe una notificación cuando un cliente reserve en línea.",
  active: "Activados. Te avisamos cuando un cliente reserve en línea.",
};

async function readStatus(): Promise<Status> {
  const support = getPushSupport();
  if (support !== "supported") return support;
  if (Notification.permission === "denied") return "denied";

  const subscription = await getDeviceSubscription();
  if (!subscription) return "inactive";

  // El navegador puede cambiar la "dirección" del teléfono por su cuenta.
  // Guardarla en cada visita mantiene la base al día (es un `upsert`).
  const { ok } = await savePushSubscription(subscription.toJSON(), {
    welcome: false,
  });
  return ok ? "active" : "inactive";
}
