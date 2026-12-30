/**
 * Puertos de las notificaciones: QUÉ hace falta para avisar, sin decir CÓMO.
 * Si un día los avisos van por WhatsApp o correo, se escribe otro `PushSender` y
 * el resto no cambia.
 */

/** La "dirección" de un teléfono, tal como la entrega su navegador. */
export type PushSubscriptionData = {
  endpoint: string;
  p256dh: string;
  auth: string;
};

export type PushMessage = {
  title: string;
  body: string;
  /** Pantalla que se abre al tocar el aviso. Siempre una ruta interna. */
  url: string;
};

/**
 * - `sent`: el servicio de avisos lo aceptó.
 * - `gone`: ese teléfono ya no existe (desinstaló la app o quitó el permiso).
 * - `failed`: falló por otra razón; el teléfono puede seguir siendo válido.
 */
export type PushResult = "sent" | "gone" | "failed";

export interface PushSender {
  send(
    subscription: PushSubscriptionData,
    message: PushMessage,
  ): Promise<PushResult>;
}

export interface PushSubscriptionStore {
  list(): Promise<PushSubscriptionData[]>;
  save(subscription: PushSubscriptionData): Promise<void>;
  remove(endpoint: string): Promise<void>;
}
