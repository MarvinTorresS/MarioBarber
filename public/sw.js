/**
 * Service worker de Mario Barber.
 *
 * Es un programa pequeño que el navegador guarda y puede despertar aunque la app
 * esté cerrada: por eso es quien recibe las notificaciones. A propósito NO
 * guarda páginas en caché: una agenda vieja sería peor que un aviso de "sin
 * conexión".
 *
 * Es JavaScript simple y no TypeScript porque el navegador lo descarga tal cual
 * desde /sw.js, sin pasar por el compilador.
 */

/** Llegó un mensaje del servidor (ver features/notifications). */
self.addEventListener("push", (event) => {
  const message = event.data?.json() ?? {};

  // `waitUntil` le pide al navegador no dormir este programa hasta terminar.
  event.waitUntil(
    Promise.all([
      self.registration.showNotification(message.title ?? "Mario Barber", {
        body: message.body,
        icon: "/icons/icon-192.png",
        badge: "/icons/badge-96.png",
        data: { url: message.url ?? "/dashboard" },
      }),
      notifyOpenWindows(),
    ]),
  );
});

/** Mario tocó el aviso: abre la agenda de ese día. */
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(openApp(event.notification.data.url));
});

/** Si la agenda está abierta, le avisa para que se actualice. */
async function notifyOpenWindows() {
  const windows = await self.clients.matchAll({ type: "window" });
  windows.forEach((client) => client.postMessage({ type: "agenda-changed" }));
}

/** Reutiliza la app si ya está abierta; si no, la abre. */
async function openApp(path) {
  const url = new URL(path, self.location.origin);
  // Solo páginas propias, aunque el mensaje dijera otra cosa.
  if (url.origin !== self.location.origin) return;

  const [openWindow] = await self.clients.matchAll({ type: "window" });
  if (openWindow) {
    try {
      await openWindow.navigate(url.href);
      await openWindow.focus();
      return;
    } catch {
      // Algunos navegadores no dejan navegar una ventana ajena: se abre otra.
    }
  }
  await self.clients.openWindow(url.href);
}
