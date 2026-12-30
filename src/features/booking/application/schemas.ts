import { z } from "zod";

/**
 * Validación de los datos que llegan desde formularios o peticiones.
 *
 * TypeScript solo revisa los tipos al compilar; lo que manda un navegador
 * puede traer cualquier cosa. Zod revisa los datos EN TIEMPO DE EJECUCIÓN y,
 * de paso, los limpia (quita espacios, normaliza el teléfono, etc.).
 */

/**
 * Teléfono de Costa Rica: 8 dígitos. Aceptamos lo que la gente suele escribir
 * ("8888 8888", "8888-8888", "+506 8888 8888") y lo guardamos siempre como
 * "88888888", para que buscar o comparar teléfonos sea sencillo.
 */
const costaRicaPhoneSchema = z
  .string()
  .trim()
  .transform((value) =>
    value.replace(/[\s-]/g, "").replace(/^\+?506(?=\d{8}$)/, ""),
  )
  .pipe(z.string().regex(/^\d{8}$/, "El teléfono debe tener 8 dígitos"));

const customerNameSchema = z
  .string()
  .trim()
  .min(2, "El nombre debe tener al menos 2 caracteres")
  .max(60, "El nombre no puede pasar de 60 caracteres");

const serviceIdSchema = z.uuid("Servicio inválido");

// Fecha y hora ISO 8601 con zona horaria (ej. "2026-12-16T15:00:00Z" o "...-06:00").
// Exigimos la zona para que nunca haya duda de a qué instante se refiere.
const startsAtSchema = z.iso
  .datetime({ offset: true, message: "Fecha y hora inválidas" })
  .transform((value) => new Date(value));

export const createAppointmentInputSchema = z
  .object({
    customerName: customerNameSchema,
    // Un campo vacío del formulario llega como "": lo tratamos como "sin teléfono".
    customerPhone: z.preprocess(
      (value) =>
        typeof value === "string" && value.trim() === "" ? undefined : value,
      costaRicaPhoneSchema.optional(),
    ),
    // Llega cuando Mario toca un cliente sugerido. Vacío = cliente nuevo.
    customerId: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z.uuid("Cliente inválido").optional(),
    ),
    serviceId: serviceIdSchema,
    startsAt: startsAtSchema,
    // admin = la registró Mario desde su panel; online = la hizo el cliente desde la web.
    source: z.enum(["admin", "online"]),
  })
  .superRefine((data, ctx) => {
    // Mario puede anotar a alguien que llamó sin pedirle el teléfono, pero si
    // el cliente reserva solo por internet necesitamos cómo contactarlo.
    if (data.source === "online" && !data.customerPhone) {
      ctx.addIssue({
        code: "custom",
        path: ["customerPhone"],
        message: "El teléfono es obligatorio para reservar en línea",
      });
    }
  });

/** Datos ya validados y normalizados (lo que sale de `parse`). */
export type CreateAppointmentInput = z.output<
  typeof createAppointmentInputSchema
>;

/**
 * Lo que manda un cliente desde la página pública. A propósito NO tiene `source`
 * ni `customerId`: lo que no está en el esquema, Zod lo descarta. Aquí el
 * teléfono es obligatorio, porque es la única forma de contactar al cliente.
 */
export const onlineBookingInputSchema = z.object({
  customerName: customerNameSchema,
  customerPhone: costaRicaPhoneSchema,
  serviceId: serviceIdSchema,
  startsAt: startsAtSchema,
});

export type OnlineBookingInput = z.output<typeof onlineBookingInputSchema>;
