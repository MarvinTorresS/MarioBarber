/**
 * Validación de los formularios de acceso (se usa en el servidor).
 * Los mensajes están en español porque Mario los lee tal cual.
 */
import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Escribe un correo válido, por ejemplo mario@correo.com"));

export const loginSchema = z.object({
  email: emailSchema,
  // No se recorta (trim): una contraseña puede empezar o terminar con espacio.
  password: z.string().min(1, "Escribe tu contraseña"),
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "La contraseña debe tener al menos 8 caracteres")
      .max(72, "La contraseña no puede pasar de 72 caracteres"),
    confirm: z.string(),
  })
  .refine((data) => data.password === data.confirm, {
    path: ["confirm"],
    message: "Las contraseñas no son iguales",
  });
