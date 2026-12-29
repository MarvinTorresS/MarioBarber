import { describe, expect, it } from "vitest";

import { gainFor } from "./samples";

describe("gainFor", () => {
  it("raises quiet files and lowers loud ones to the same peak", () => {
    const quiet = Float32Array.of(0, 0.1, -0.05);
    const loud = Float32Array.of(0, 0.5, -1);

    expect(0.1 * gainFor([quiet])).toBeCloseTo(1 * gainFor([loud]));
  });

  it("uses the loudest channel of a stereo file", () => {
    const left = Float32Array.of(0.2);
    const right = Float32Array.of(-0.8);

    expect(gainFor([left, right])).toBeCloseTo(gainFor([right]));
  });

  it("does not divide by zero on a silent file", () => {
    expect(gainFor([Float32Array.of(0, 0)])).toBe(0);
  });
});
