/** What the designer does with a design before the backend checks it. */
import type { Design, DesignOptions, LayerOption, SettingOption } from "@/lib/api/types";

/** A design as the form holds it: numbers can be text, and a list is text with commas. */
export type LayerValues = { type: string; [setting: string]: unknown };
export type DesignValues = { text: Record<string, unknown>; layers: LayerValues[] };

const fromField = (value: unknown) =>
  typeof value === "string" && !value.trim() ? NaN : Number(value);

function toSetting({ kind }: SettingOption, value: unknown): unknown {
  if (kind === "whole" || kind === "decimal") return fromField(value);
  if (kind === "list") return String(value).split(",").map(fromField);
  return value;
}

const toField = ({ kind }: SettingOption, value: unknown) =>
  kind === "list" && Array.isArray(value) ? value.join(", ") : value;

type Convert = (setting: SettingOption, value: unknown) => unknown;

function convert(values: DesignValues, options: DesignOptions, change: Convert): DesignValues {
  const each = (settings: SettingOption[], from: Record<string, unknown>) =>
    Object.fromEntries(settings.map((item) => [item.name, change(item, from[item.name])]));
  return {
    text: each(options.textSettings, values.text),
    layers: values.layers.map((layer) => ({
      type: layer.type,
      ...each(optionOf(options, layer.type)?.settings ?? [], layer),
    })),
  };
}

/** The design that is sent. A field without a number becomes `null`, which the check explains. */
export const toDesign = (values: DesignValues, options: DesignOptions) =>
  convert(values, options, toSetting) as unknown as Design;

export const toValues = (design: Design, options: DesignOptions): DesignValues =>
  convert(design as unknown as DesignValues, options, toField);

export const optionOf = (options: DesignOptions, type: string) =>
  options.layers.find((item) => item.type === type);

export const newLayer = ({ type, settings }: LayerOption): LayerValues => ({
  type,
  ...Object.fromEntries(settings.map((item) => [item.name, toField(item, item.default)])),
});

/** Where a new layer usually belongs: in front of the pooling layer if it reads positions. */
export function placeFor({ type, needsPositions }: LayerOption, layers: { type: string }[]) {
  if (type === "embedding") return 0;
  const pooling = layers.findIndex((layer) => layer.type === "pooling");
  return needsPositions && pooling >= 0 ? pooling : layers.length;
}

/** The size of what leaves a layer, such as "700 × 32". */
export const shape = (positions: number | null, size: number) =>
  positions === null ? `${size}` : `${positions} × ${size}`;
