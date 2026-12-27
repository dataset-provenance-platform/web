/** About four round steps that cover zero to the largest value. */
export function niceTicks(largest: number): number[] {
  if (!(largest > 0)) return [0, 1];
  const rough = largest / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((factor) => factor * power).find((size) => size >= rough)!;
  const count = Math.ceil(largest / step - 1e-9);
  return Array.from({ length: count + 1 }, (_, index) => Number((index * step).toPrecision(12)));
}

/** Whole-number labels for the horizontal axis, at most about ten of them. */
export function stepTicks(steps: number[]): number[] {
  const gap = Math.ceil(steps.length / 10);
  return steps.filter((_, index) => index % gap === 0);
}
