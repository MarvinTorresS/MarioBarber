/**
 * Todo lo que habla con las APIs de notificaciones del navegador. Está separado
 * del componente para que la pantalla solo decida qué mostrar.
 */
const SERVICE_WORKER_URL = "/sw.js";

export type PushSupport = "supported" | "needs-install" | "unsupported";

/**
 * En iPhone, las notificaciones solo existen si la página se agregó a la
 * pantalla de inicio (iOS 16.4 o más). En Safari normal la API ni aparece: ahí
 * no es que "no se pueda", falta un paso.
 */
export function getPushSupport(): PushSupport {
  if (
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  ) {
    return "supported";
  }
  const isIos =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    // El iPad dice ser una Mac; se distingue porque tiene pantalla táctil.
    (navigator.userAgent.includes("Mac") && navigator.maxTouchPoints > 1);
  return isIos ? "needs-install" : "unsupported";
}

/** La suscripción de ESTE teléfono, si ya la tiene. */
export async function getDeviceSubscription(): Promise<PushSubscription | null> {
  const registration =
    await navigator.serviceWorker.getRegistration(SERVICE_WORKER_URL);
  return (await registration?.pushManager.getSubscription()) ?? null;
}

/** Crea la suscripción. Llamar solo cuando el permiso ya fue concedido. */
export async function subscribeDevice(
  vapidPublicKey: string,
): Promise<PushSubscription> {
  await navigator.serviceWorker.register(SERVICE_WORKER_URL, {
    // Busca siempre la versión nueva del archivo, sin usar la caché.
    updateViaCache: "none",
  });
  const registration = await navigator.serviceWorker.ready;

  // Una suscripción vieja hecha con otras claves haría fallar `subscribe`.
  const previous = await registration.pushManager.getSubscription();
  await previous?.unsubscribe();

  return registration.pushManager.subscribe({
    // Promesa obligatoria: cada mensaje mostrará una notificación visible.
    userVisibleOnly: true,
    applicationServerKey: vapidPublicKey,
  });
}
