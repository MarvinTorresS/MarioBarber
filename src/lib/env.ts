/**
 * Variables de entorno públicas, validadas con Zod.
 *
 * ¿Por qué validarlas? Si falta una variable, sin esta validación la app
 * fallaría más adelante con un error confuso (por ejemplo "Invalid URL" dentro
 * de Supabase). Validando aquí, el error aparece al inicio y dice exactamente
 * qué falta y cómo arreglarlo.
 *
 * IMPORTANTE sobre `NEXT_PUBLIC_`: Next.js NO pasa `process.env` completo al
 * navegador. Durante el build busca en el código el texto literal
 * `process.env.NEXT_PUBLIC_ALGO` y lo REEMPLAZA por su valor. Por eso hay que
 * escribir cada variable con su nombre completo, de forma literal:
 *   - ✅ `process.env.NEXT_PUBLIC_SUPABASE_URL`
 *   - ❌ `process.env[nombre]` o `const { NEXT_PUBLIC_X } = process.env`
 * Con las formas dinámicas, en el navegador el valor llegaría como `undefined`.
 */
import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().trim().min(1),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

/**
 * Valida un objeto con las variables públicas. Recibe los valores como
 * parámetro (en vez de leer `process.env` aquí) para poder probarla fácilmente.
 */
export function parsePublicEnv(
  raw: Record<string, string | undefined>,
): PublicEnv {
  const result = publicEnvSchema.safeParse(raw);

  if (!result.success) {
    // Lista solo los NOMBRES de las variables con problemas, nunca sus valores
    // (podrían ser secretos y terminar en un log).
    const problems = result.error.issues
      .map((issue) => {
        const name = String(issue.path[0]);
        const value = raw[name];
        const reason =
          value === undefined || value.trim() === ""
            ? "falta o está vacía"
            : "tiene un formato inválido";
        return `  - ${name} ${reason}`;
      })
      .join("\n");

    throw new Error(
      `Variables de entorno inválidas:\n${problems}\n` +
        "Copia .env.example a .env.local, rellena los valores " +
        "(Supabase > Project Settings > API) y reinicia `npm run dev`.",
    );
  }

  return result.data;
}

/**
 * Variables públicas ya validadas. Se leen de forma literal (ver arriba) para
 * que Next.js las incruste también en el código que corre en el navegador.
 */
export const publicEnv: PublicEnv = parsePublicEnv({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
});
