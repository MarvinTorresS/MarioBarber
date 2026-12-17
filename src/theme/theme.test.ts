import { describe, expect, it } from "vitest";

import { getThemeManifest, mergeThemeManifest, resolveAssetUrls } from ".";
import type { ThemeManifest } from "./types";

// Prueba trivial de ejemplo: confirma que Vitest está bien configurado.
describe("vitest setup", () => {
  it("runs a trivial assertion", () => {
    expect(1 + 1).toBe(2);
  });
});

const base: ThemeManifest = {
  name: "Base",
  logo: "/themes/default/logo.svg",
  mascot: {
    sprite: "/themes/default/m.svg",
    frameWidth: 32,
    frameCount: 4,
    fps: 8,
  },
  sounds: { coin: "/themes/default/coin.wav" },
  colors: {
    primary: "#111111",
    accent: "#222222",
    accentDark: "#2a2a2a",
    success: "#0a0a0a",
    coin: "#ffff00",
    coinDark: "#cccc00",
    ink: "#000000",
    muted: "#555555",
    background: "#333333",
    surface: "#ffffff",
  },
};

describe("mergeThemeManifest", () => {
  it("keeps default values for fields the override does not define", () => {
    const merged = mergeThemeManifest(base, { colors: { primary: "#ff0000" } });

    expect(merged.colors).toEqual({ ...base.colors, primary: "#ff0000" });
    expect(merged.logo).toBe(base.logo);
    expect(merged.sounds.coin).toBe(base.sounds.coin);
  });
});

describe("resolveAssetUrls", () => {
  it("prefixes relative paths with the theme folder", () => {
    const resolved = resolveAssetUrls(
      { logo: "logo.png", sounds: { click: "click.mp3" } },
      "local",
    );

    expect(resolved.logo).toBe("/themes/local/logo.png");
    expect(resolved.sounds?.click).toBe("/themes/local/click.mp3");
  });
});

describe("getThemeManifest", () => {
  it("falls back to the default theme when the requested one does not exist", () => {
    const manifest = getThemeManifest("does-not-exist");

    expect(manifest.name).toBe("Mario Barber");
    expect(manifest.logo).toBe("/themes/default/logo.svg");
  });

  it("rejects theme names that could escape the themes folder", () => {
    expect(getThemeManifest("../secret").logo).toBe("/themes/default/logo.svg");
  });
});
