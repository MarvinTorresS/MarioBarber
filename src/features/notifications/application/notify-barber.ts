/**
 * Caso de uso: avisar a todos los teléfonos de Mario.
 *
 * Los teléfonos que ya no existen se borran, para no intentarlo por siempre.
 * Un teléfono que falla no impide avisar a los demás.
 */
import type { PushMessage, PushSender, PushSubscriptionStore } from "./ports";

type Dependencies = {
  subscriptions: Pick<PushSubscriptionStore, "list" | "remove">;
  sender: PushSender;
};

export async function notifyBarber(
  { subscriptions, sender }: Dependencies,
  message: PushMessage,
): Promise<{ sent: number }> {
  const devices = await subscriptions.list();
  const results = await Promise.all(
    devices.map(async (device) => {
      const result = await sender.send(device, message);
      if (result === "gone") await subscriptions.remove(device.endpoint);
      return result;
    }),
  );
  return { sent: results.filter((result) => result === "sent").length };
}
