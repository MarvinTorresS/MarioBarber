import { describe, expect, it, vi } from "vitest";

// env.ts valida process.env en cuanto se importa. En las pruebas no existe
// .env.local, así que ponemos valores falsos ANTES de esa importación:
// `vi.hoisted` se ejecuta antes que todos los imports del archivo.
vi.hoisted(() => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";
});

import { parsePublicEnv } from "./env";

// Valores inventados: estas pruebas nunca usan las variables reales.
const valid = {
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
};

describe("parsePublicEnv", () => {
  it("acepta variables válidas", () => {
    expect(parsePublicEnv(valid)).toEqual(valid);
  });

  it("dice qué variable falta y cómo arreglarlo", () => {
    expect(() =>
      parsePublicEnv({ ...valid, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "" }),
    ).toThrow(
      /NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY falta[\s\S]*\.env\.example a \.env\.local/,
    );
  });

  it("rechaza una URL con formato inválido", () => {
    expect(() =>
      parsePublicEnv({ ...valid, NEXT_PUBLIC_SUPABASE_URL: "no-es-url" }),
    ).toThrow(/NEXT_PUBLIC_SUPABASE_URL tiene un formato inválido/);
  });
});
