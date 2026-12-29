"use client";

/**
 * Busca clientes mientras se escribe.
 *
 * Dos cuidados clásicos de un autocompletado:
 * 1. "Debounce": espera a que Mario deje de escribir 250 ms, para no mandar
 *    una petición por cada letra.
 * 2. Cancelar la búsqueda anterior: si la respuesta de "Car" llegara DESPUÉS
 *    que la de "Carlos", taparía los resultados correctos.
 */
import { useEffect, useState } from "react";

import { MIN_SEARCH_LENGTH } from "@/features/booking/application/search-customers";
import type { Customer } from "@/features/booking/domain/types";

const DEBOUNCE_MS = 250;

export function useCustomerSearch(rawQuery: string): Customer[] {
  const query = rawQuery.trim();
  const isLongEnough = query.length >= MIN_SEARCH_LENGTH;
  const [customers, setCustomers] = useState<Customer[]>([]);

  useEffect(() => {
    if (!isLongEnough) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/customers/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query }),
          signal: controller.signal,
        });
        const body: { customers: Customer[] } = await response.json();
        setCustomers(response.ok ? body.customers : []);
      } catch {
        // Cancelada o sin conexión. Las sugerencias son una ayuda: si fallan,
        // Mario puede escribir el nombre completo y agendar igual.
        if (!controller.signal.aborted) setCustomers([]);
      }
    }, DEBOUNCE_MS);

    // React corre esta limpieza antes de cada búsqueda nueva y al salir.
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, isLongEnough]);

  return isLongEnough ? customers : [];
}
