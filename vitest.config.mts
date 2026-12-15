import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Configuración de Vitest: entorno node y el mismo alias `@/*` que usa Next.js.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
    // Las pruebas e2e se ejecutarán con otra herramienta más adelante.
    exclude: ["tests/e2e/**", "node_modules/**"],
  },
});
