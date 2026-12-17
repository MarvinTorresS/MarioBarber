import { describe, expect, it } from "vitest";

import { themeToCssVariables } from "./css-variables";
import { getThemeManifest } from ".";

describe("themeToCssVariables", () => {
  it("turns camelCase color names into kebab-case CSS variables", () => {
    const vars = themeToCssVariables(getThemeManifest("default").colors);

    expect(vars["--theme-accent-dark"]).toBe("#1557B0");
    expect(vars["--theme-coin-dark"]).toBe("#FFC21A");
    expect(vars["--theme-primary"]).toBe("#D92233");
  });

  it("exposes every color of the manifest", () => {
    const colors = getThemeManifest("default").colors;

    expect(Object.keys(themeToCssVariables(colors))).toHaveLength(
      Object.keys(colors).length,
    );
  });
});
