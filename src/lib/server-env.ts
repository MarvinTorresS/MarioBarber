/**
 * Variables de entorno SECRETAS, solo para el servidor.
 *
 * No llevan `NEXT_PUBLIC_`, así que Next nunca las incrusta en el código del
 * navegador. A diferencia de `env.ts`, se validan al USARLAS y no al arrancar:
 * si falta una, falla solo lo que la necesita y el panel de Mario sigue vivo.
 */
import { z } from "zod";

type RawEnv = Record<string, string | undefined>;

/** Id que `db/seed.sql` le da a Mario. */
const SEED_BARBER_ID = "00000000-0000-4000-8000-000000000001";

const onlineBookingSchema = z.object({
  // Confundirla con la pública da un "permission denied" difícil de entender:
  // Supabase la acepta, pero entra como visitante (`anon`). Mejor avisar aquí.
  SUPABASE_SECRET_KEY: z
    .string()
    .trim()
    .min(1)
    .refine((key) => !key.startsWith("sb_publishable_")),
  BOOKING_BARBER_ID: z.preprocess((value) => value || SEED_BARBER_ID, z.guid()),
});

export type OnlineBookingEnv = { supabaseSecretKey: string; barberId: string };

/** Lo que necesita la reserva en línea. Lanza un error claro si falta algo. */
export function getOnlineBookingEnv(
  raw: RawEnv = process.env,
): OnlineBookingEnv {
  const result = onlineBookingSchema.safeParse(raw);
  if (!result.success) {
    throw new Error(
      `Reserva en línea sin configurar: revisa ${invalidNames(result.error)} ` +
        "en .env.local o en Vercel (ver .env.example).",
    );
  }
  return {
    supabaseSecretKey: result.data.SUPABASE_SECRET_KEY,
    barberId: result.data.BOOKING_BARBER_ID,
  };
}

const vapidSchema = z.object({
  VAPID_PUBLIC_KEY: z.string().trim().min(1),
  VAPID_PRIVATE_KEY: z.string().trim().min(1),
  // El estándar pide un contacto: un correo o la dirección del sitio.
  VAPID_SUBJECT: z
    .string()
    .trim()
    .regex(/^(mailto:|https:\/\/)\S+$/),
});

export type VapidEnv = {
  publicKey: string;
  privateKey: string;
  subject: string;
};

/**
 * Claves para firmar las notificaciones, o `null` si no están configuradas.
 * Las notificaciones son un extra: sin claves, la app funciona sin avisos.
 */
export function getVapidEnv(raw: RawEnv = process.env): VapidEnv | null {
  if (!Object.keys(vapidSchema.shape).some((name) => raw[name])) return null;

  const result = vapidSchema.safeParse(raw);
  if (!result.success) {
    console.warn(
      `Notificaciones desactivadas: revisa ${invalidNames(result.error)}.`,
    );
    return null;
  }
  return {
    publicKey: result.data.VAPID_PUBLIC_KEY,
    privateKey: result.data.VAPID_PRIVATE_KEY,
    subject: result.data.VAPID_SUBJECT,
  };
}

/** Solo los NOMBRES de las variables, nunca sus valores (acabarían en un log). */
function invalidNames(error: z.ZodError): string {
  return error.issues.map((issue) => String(issue.path[0])).join(", ");
}
