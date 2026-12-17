import { describe, expect, it } from "vitest";

import { bitmapToRects, rectsToPaths } from "./pixel-bitmap";

describe("bitmapToRects", () => {
  it("ignores empty cells and maps characters through the legend", () => {
    const rects = bitmapToRects(["#.", ".o"], { "#": "ink", o: "coin" });

    expect(rects).toEqual([
      { x: 0, y: 0, color: "ink" },
      { x: 1, y: 1, color: "coin" },
    ]);
  });

  it("skips characters missing from the legend", () => {
    expect(bitmapToRects(["?"], { "#": "ink" })).toEqual([]);
  });
});

describe("rectsToPaths", () => {
  it("merges the pixels of one color into a single path", () => {
    const paths = rectsToPaths([
      { x: 0, y: 0, color: "ink" },
      { x: 2, y: 1, color: "ink" },
    ]);

    expect(paths).toEqual([{ color: "ink", d: "M0 0h1v1h-1zM2 1h1v1h-1z" }]);
  });
});
