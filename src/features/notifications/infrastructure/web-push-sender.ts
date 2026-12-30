/**
 * Implementación del puerto `PushSender` con el estándar Web Push.
 *
 * El mensaje no va directo al teléfono: se le entrega al servicio del navegador
 * (Google, Apple o Mozilla) y él lo lleva. `web-push` cifra el contenido, así
 * que ese servicio no puede leer el nombre del cliente, y lo firma con nuestras
 * claves VAPID para probar que lo mandamos nosotros.
 */
import "server-only";

import { sendNotification, WebPushError } from "web-push";

import type { VapidEnv } from "@/lib/server-env";

import type {
  PushMessage,
  PushResult,
  PushSender,
  PushSubscriptionData,
} from "../application/ports";

/** Si el teléfono está apagado, el aviso lo espera un día. */
const TTL_SECONDS = 24 * 60 * 60;
const TIMEOUT_MS = 10_000;
/** 404 y 410: el servicio dice que esa suscripción ya no existe. */
const GONE_STATUS_CODES = [404, 410];

export class WebPushSender implements PushSender {
  constructor(private readonly vapidDetails: VapidEnv) {}

  async send(
    { endpoint, p256dh, auth }: PushSubscriptionData,
    message: PushMessage,
  ): Promise<PushResult> {
    try {
      await sendNotification(
        { endpoint, keys: { p256dh, auth } },
        JSON.stringify(message),
        {
          vapidDetails: this.vapidDetails,
          TTL: TTL_SECONDS,
          urgency: "high",
          timeout: TIMEOUT_MS,
        },
      );
      return "sent";
    } catch (error) {
      if (
        error instanceof WebPushError &&
        GONE_STATUS_CODES.includes(error.statusCode)
      ) {
        return "gone";
      }
      console.error("No se pudo enviar el aviso:", error);
      return "failed";
    }
  }
}
