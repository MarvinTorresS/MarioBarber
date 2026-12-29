/**
 * Caso de uso: sugerir clientes ya registrados mientras Mario escribe.
 */
import type { Customer } from "../domain/types";
import type { CustomerDirectory } from "./ports";

/** Con una sola letra saldría media lista: esperamos a tener dos. */
export const MIN_SEARCH_LENGTH = 2;
/** Pocas sugerencias: caben en el teléfono sin tapar el resto. */
const MAX_RESULTS = 4;
/** Igual que el límite del nombre en la base; nadie busca un texto más largo. */
const MAX_SEARCH_LENGTH = 60;

export async function searchCustomers(
  directory: CustomerDirectory,
  rawQuery: string,
): Promise<Customer[]> {
  const query = rawQuery.trim().slice(0, MAX_SEARCH_LENGTH);
  if (query.length < MIN_SEARCH_LENGTH) return [];
  return directory.search(query, MAX_RESULTS);
}
