import { describe, expect, it } from "vitest";

import { isAdminPath } from "./auth-routes";

describe("isAdminPath", () => {
  it("protects the admin screens and their sub-routes", () => {
    expect(isAdminPath("/dashboard")).toBe(true);
    expect(isAdminPath("/appointments/new")).toBe(true);
    expect(isAdminPath("/prices")).toBe(true);
  });

  it("leaves public routes open", () => {
    expect(isAdminPath("/")).toBe(false);
    expect(isAdminPath("/login")).toBe(false);
    expect(isAdminPath("/booking")).toBe(false);
  });

  it("does not match paths that only share a prefix", () => {
    expect(isAdminPath("/dashboards")).toBe(false);
    expect(isAdminPath("/pricesheet")).toBe(false);
  });
});
