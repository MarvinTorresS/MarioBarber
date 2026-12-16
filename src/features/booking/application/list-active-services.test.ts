import { describe, expect, it } from "vitest";

import type { Service } from "../domain/types";
import { listActiveServices } from "./list-active-services";
import type { ServiceRepository } from "./ports";

/**
 * Repositorio FALSO en memoria. Cumple el mismo contrato (`ServiceRepository`)
 * que el de Supabase, así que el caso de uso no nota la diferencia. Esta es la
 * ventaja de la inversión de dependencias: probamos la lógica sin red ni base
 * de datos, y cada prueba tarda milisegundos.
 */
class InMemoryServiceRepository implements ServiceRepository {
  constructor(private readonly services: Service[]) {}

  async listActive(): Promise<Service[]> {
    return this.services.filter((service) => service.isActive);
  }
}

function makeService(overrides: Partial<Service>): Service {
  return {
    id: crypto.randomUUID(),
    name: "Servicio",
    durationMinutes: 30,
    priceCrc: 5000,
    isActive: true,
    ...overrides,
  };
}

describe("listActiveServices", () => {
  it("devuelve los servicios ordenados del más barato al más caro", async () => {
    const repo = new InMemoryServiceRepository([
      makeService({ name: "Corte y barba", priceCrc: 5500 }),
      makeService({ name: "Barba", priceCrc: 3000 }),
      makeService({ name: "Corte", priceCrc: 5000 }),
    ]);

    const result = await listActiveServices(repo);

    expect(result.map((s) => s.name)).toEqual([
      "Barba",
      "Corte",
      "Corte y barba",
    ]);
  });

  it("desempata por nombre cuando el precio es igual", async () => {
    const repo = new InMemoryServiceRepository([
      makeService({ name: "Diseño", priceCrc: 2000 }),
      makeService({ name: "Cejas", priceCrc: 2000 }),
    ]);

    const result = await listActiveServices(repo);

    expect(result.map((s) => s.name)).toEqual(["Cejas", "Diseño"]);
  });

  it("no incluye los servicios inactivos que filtra el repositorio", async () => {
    const repo = new InMemoryServiceRepository([
      makeService({ name: "Corte", isActive: true }),
      makeService({ name: "Tinte", isActive: false }),
    ]);

    const result = await listActiveServices(repo);

    expect(result.map((s) => s.name)).toEqual(["Corte"]);
  });

  it("devuelve una lista vacía si no hay servicios", async () => {
    const result = await listActiveServices(new InMemoryServiceRepository([]));

    expect(result).toEqual([]);
  });
});
