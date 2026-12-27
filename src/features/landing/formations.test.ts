import { describe, expect, it } from "vitest";

import { createFormations, DATASET_TILES, randomFrom, STAGES, TILES } from "./formations";
import { GEEZ, LATIN, LATIN_START } from "./letters";
import { steps } from "./steps";

describe("the landing page scene", () => {
  it("gives every tile a place in every step", () => {
    const formations = createFormations(randomFrom(77));
    expect(formations).toHaveLength(STAGES);
    for (const formation of formations) {
      expect(formation.position).toHaveLength(TILES * 3);
      expect(formation.position.every(Number.isFinite)).toBe(true);
    }
  });

  it("shows the fingerprint that the first record names", () => {
    const [, registered] = createFormations(randomFrom(77));
    const shown = [...registered!.glyph.slice(DATASET_TILES, DATASET_TILES + 8)];
    const text = shown.map((glyph) => LATIN[glyph - LATIN_START]).join("");
    expect(steps[0]!.record.detail).toBe(`Fingerprint ${text}…`);
  });

  it("uses only characters that are on the glyph sheet of 16 by 8 cells", () => {
    expect(GEEZ.length).toBeLessThanOrEqual(LATIN_START);
    const glyphs = createFormations(randomFrom(77)).flatMap((item) => [...item.glyph]);
    expect(Math.max(...glyphs)).toBeLessThan(LATIN_START + LATIN.length);
    expect(LATIN_START + LATIN.length).toBeLessThanOrEqual(128);
  });
});
