import { describe, expect, it, vi } from "vitest";

import { searchCustomers } from "./search-customers";

function fakeDirectory() {
  return { search: vi.fn(async () => []) };
}

describe("searchCustomers", () => {
  it("no consulta la base con menos de dos caracteres", async () => {
    const directory = fakeDirectory();
    expect(await searchCustomers(directory, " c ")).toEqual([]);
    expect(directory.search).not.toHaveBeenCalled();
  });

  it("quita los espacios de los lados y limita los resultados", async () => {
    const directory = fakeDirectory();
    await searchCustomers(directory, "  carlos ");
    expect(directory.search).toHaveBeenCalledWith("carlos", 4);
  });
});
