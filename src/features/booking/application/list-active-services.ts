/**
 * Caso de uso: listar los servicios activos para mostrarlos al cliente.
 *
 * Recibe el repositorio como parámetro (inyección de dependencias) en vez de
 * importarlo. Gracias a eso no sabe si los datos vienen de Supabase o de una
 * lista en memoria, y se puede probar sin base de datos.
 */
import type { Service } from "../domain/types";
import type { ServiceRepository } from "./ports";

export async function listActiveServices(
  repo: ServiceRepository,
): Promise<Service[]> {
  const services = await repo.listActive();

  // Regla de presentación del negocio: del más barato al más caro.
  // Se ordena una COPIA (`toSorted`) para no modificar el arreglo que devolvió
  // el repositorio; si hay empate de precio, desempata por nombre para que el
  // orden sea siempre el mismo.
  return services.toSorted(
    (a, b) => a.priceCrc - b.priceCrc || a.name.localeCompare(b.name, "es"),
  );
}
