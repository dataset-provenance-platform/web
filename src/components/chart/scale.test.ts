import { describe, expect, it } from "vitest";

import { niceTicks, stepTicks } from "./scale";

describe("chart scales", () => {
  it("covers the largest value with round steps", () => {
    expect(niceTicks(1)).toEqual([0, 0.25, 0.5, 0.75, 1]);
    expect(niceTicks(1.62)).toEqual([0, 0.5, 1, 1.5, 2]);
  });

  it("still has an axis when every value is zero", () => {
    expect(niceTicks(0)).toEqual([0, 1]);
  });

  it("labels at most ten steps", () => {
    expect(stepTicks([1, 2, 3])).toEqual([1, 2, 3]);
    expect(stepTicks(Array.from({ length: 20 }, (_, index) => index + 1))).toHaveLength(10);
  });
});
