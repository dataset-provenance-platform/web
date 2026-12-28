import type { ReactNode } from "react";

import type { Design, DesignCheck, DesignOptions } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

import { optionOf, shape } from "./design";

type StackProps = {
  design: Design;
  options: DesignOptions;
  /** Missing while the design has values that cannot be read. */
  check?: DesignCheck;
};

/**
 * The layers from the text to the answer. A wide block holds many values, a narrow one few, and
 * blue blocks learn.
 */
export function Stack({ design, options, check }: StackProps) {
  const views = new Map(check?.layers.map((view) => [view.index, view]));
  const amounts = [...views.values()].map((view) => (view.positions ?? 1) * view.size);
  const most = Math.log(Math.max(2, ...amounts));
  const pieces = options.textSettings
    .find((item) => item.name === "method")
    ?.choices.find((item) => item.value === design.text.method)?.label;
  return (
    <ol aria-label="Layers from the text to the answer" className="grid justify-items-center">
      <Step first>
        <End title="Text" note={`${design.text.length || "?"} × ${pieces?.toLowerCase()}`} />
      </Step>
      {design.layers.map((layer, index) => {
        const view = views.get(index);
        const amount = view ? (view.positions ?? 1) * view.size : 1;
        return (
          <Step key={index}>
            <div
              style={{ width: `${46 + (54 * Math.log(Math.max(1, amount))) / most}%` }}
              className={cn(
                "rounded-md border px-3 py-2 text-center transition-[width] motion-reduce:transition-none",
                !view && "border-dashed border-field bg-white text-muted",
                view && look(layer.type, view.learnedNumbers),
              )}
            >
              <span className="block font-serif text-[17px] leading-tight">
                {optionOf(options, layer.type)?.title ?? layer.type}
              </span>
              <span className="block text-[12px] opacity-90">
                {view ? shape(view.positions, view.size) : "?"}
              </span>
            </div>
          </Step>
        );
      })}
      <Step>
        <End title="Answer" note="One score for each label" />
      </Step>
    </ol>
  );
}

function look(type: string, learned: number) {
  if (learned > 0) return "border-blue bg-blue text-white";
  return type === "pooling" ? "border-ink bg-ink text-white" : "border-field bg-white";
}

function Step({ first, children }: { first?: boolean; children: ReactNode }) {
  return (
    <li className="grid w-full justify-items-center">
      {!first && <span aria-hidden className="h-3 w-px bg-field" />}
      {children}
    </li>
  );
}

function End({ title, note }: { title: string; note: string }) {
  return (
    <div className="text-center">
      <span className="block font-serif text-[19px] leading-tight">{title}</span>
      <span className="block text-[13px] text-muted">{note}</span>
    </div>
  );
}

/** How much of its limit a design uses. */
export function Meter({ label, value, limit }: { label: string; value: number; limit: number }) {
  const isOver = value > limit;
  return (
    <div className="text-sm">
      <div className="flex justify-between gap-4">
        <span className="text-muted">{label}</span>
        <span className={cn("tabular-nums", isOver && "font-medium text-bad")}>
          {formatNumber(value)}
        </span>
      </div>
      <div aria-hidden className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-field/30">
        <div
          className={cn("h-full rounded-full", isOver ? "bg-bad" : "bg-blue")}
          style={{ width: `${Math.min(100, (value / limit) * 100)}%` }}
        />
      </div>
      <p className="mt-1 text-[13px] text-muted">of {formatNumber(limit)} at most</p>
    </div>
  );
}
