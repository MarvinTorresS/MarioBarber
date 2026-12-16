/**
 * Puertos de la capa de aplicación (inversión de dependencias).
 *
 * Un "puerto" es una interfaz que describe QUÉ necesita un caso de uso, sin
 * decir CÓMO se consigue. Los casos de uso dependen de estas interfaces, no de
 * Supabase. Así:
 * - En producción les pasamos un repositorio que habla con Supabase
 *   (capa infrastructure).
 * - En las pruebas les pasamos un repositorio falso en memoria: rápido, sin
 *   red y sin base de datos.
 * - Si algún día cambiamos de base de datos, solo se escribe otro repositorio;
 *   los casos de uso no se tocan.
 */
import type { Service } from "../domain/types";

export interface ServiceRepository {
  /** Devuelve los servicios que la barbería ofrece actualmente. */
  listActive(): Promise<Service[]>;
}
