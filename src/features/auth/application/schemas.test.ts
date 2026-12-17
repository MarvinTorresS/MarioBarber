import { describe, expect, it } from "vitest";

import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
} from "./schemas";

describe("loginSchema", () => {
  it("normalizes the email (trim + lowercase) and keeps the password as is", () => {
    const result = loginSchema.parse({
      email: "  Mario@Correo.COM ",
      password: " secreto ",
    });

    expect(result).toEqual({
      email: "mario@correo.com",
      password: " secreto ",
    });
  });

  it("rejects an invalid email with a friendly message", () => {
    const result = loginSchema.safeParse({ email: "mario", password: "x" });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toMatch(/correo válido/);
  });

  it("rejects an empty password", () => {
    expect(
      loginSchema.safeParse({ email: "a@b.co", password: "" }).success,
    ).toBe(false);
  });
});

describe("forgotPasswordSchema", () => {
  it("accepts a valid email", () => {
    expect(forgotPasswordSchema.safeParse({ email: "a@b.co" }).success).toBe(
      true,
    );
  });
});

describe("resetPasswordSchema", () => {
  it("requires at least 8 characters", () => {
    const result = resetPasswordSchema.safeParse({
      password: "corta",
      confirm: "corta",
    });

    expect(result.success).toBe(false);
  });

  it("requires both passwords to match", () => {
    const result = resetPasswordSchema.safeParse({
      password: "una-clave-larga",
      confirm: "otra-clave-larga",
    });

    expect(result.error?.issues[0]?.path).toEqual(["confirm"]);
  });

  it("accepts matching passwords", () => {
    expect(
      resetPasswordSchema.safeParse({
        password: "una-clave-larga",
        confirm: "una-clave-larga",
      }).success,
    ).toBe(true);
  });
});
