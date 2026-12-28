import { describe, expect, it } from "vitest";

import type { Design, DesignOptions, LayerOption, SettingOption } from "@/lib/api/types";

import { type DesignValues, newLayer, placeFor, shape, toDesign, toValues } from "./design";

const setting = (name: string, kind: SettingOption["kind"], value: unknown) =>
  ({ name, kind, default: value, choices: [] }) as unknown as SettingOption;

const layer = (type: string, needsPositions: boolean, ...settings: SettingOption[]) =>
  ({ type, title: type, explanation: "", needsPositions, settings }) as LayerOption;

const embedding = layer("embedding", true, setting("size", "whole", 32));
const convolution = layer(
  "convolution",
  true,
  setting("filters", "whole", 32),
  setting("widths", "list", [3, 4, 5]),
);
const pooling = layer("pooling", true, setting("method", "choice", "maximum"));
const dropout = layer("dropout", false, setting("share", "decimal", 0.2));
const options = {
  textSettings: [setting("method", "choice", "words"), setting("length", "whole", 100)],
  layers: [embedding, convolution, pooling, dropout],
} as unknown as DesignOptions;

const design = {
  text: { method: "words", length: 100 },
  layers: [
    { type: "embedding", size: 32 },
    { type: "convolution", filters: 32, widths: [3, 4, 5] },
    { type: "pooling", method: "maximum" },
    { type: "dropout", share: 0.2 },
  ],
} as unknown as Design;

describe("[OM-02] the designer", () => {
  it("shows a design in fields and gets the same design back", () => {
    const values = toValues(design, options);
    expect(values.layers[1]!.widths).toBe("3, 4, 5");
    expect(toDesign(values, options)).toEqual(design);
  });

  it("reads numbers from fields, and never guesses a missing one", () => {
    const values: DesignValues = {
      text: { method: "words", length: "80" },
      layers: [
        { type: "embedding", size: "" },
        { type: "convolution", filters: "16", widths: "2, x" },
      ],
    };
    expect(JSON.parse(JSON.stringify(toDesign(values, options)))).toEqual({
      text: { method: "words", length: 80 },
      layers: [
        { type: "embedding", size: null },
        { type: "convolution", filters: 16, widths: [2, null] },
      ],
    });
  });

  it("puts a new layer where it can work", () => {
    expect(placeFor(convolution, design.layers)).toBe(2);
    expect(placeFor(dropout, design.layers)).toBe(4);
    expect(placeFor(embedding, design.layers)).toBe(0);
    expect(placeFor(pooling, [{ type: "embedding" }])).toBe(1);
    expect(newLayer(convolution)).toEqual({ type: "convolution", filters: 32, widths: "3, 4, 5" });
  });

  it("names the size of a result", () => {
    expect(shape(700, 32)).toBe("700 × 32");
    expect(shape(null, 64)).toBe("64");
  });
});
