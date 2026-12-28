/**
 * La hora actual de la petición.
 *
 * Con `cacheComponents` activado, Next.js intenta prerenderizar todo lo que
 * pueda. Si leemos `new Date()` durante el prerender, esa hora quedaría
 * "congelada" en el HTML y Mario vería siempre la hora del build. `io()` le
 * avisa a Next que lo que sigue debe calcularse en CADA petición.
 *
 * Está en una función aparte (y no suelta dentro de un componente) para que
 * el componente siga siendo "puro" a los ojos de React y del linter.
 */
import { io } from "next/cache";

export async function getRequestTime(): Promise<Date> {
  await io();
  return new Date();
}
