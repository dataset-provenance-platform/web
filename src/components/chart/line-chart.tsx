"use client";

import { type PointerEvent, useId, useState } from "react";

import { niceTicks, stepTicks } from "./scale";
import { useWidth } from "./use-width";

export type Series = { name: string; color: string; values: number[] };

type LineChartProps = {
  title: string;
  /** What one step is: "Epoch" or "Round". */
  stepName: string;
  steps: number[];
  series: Series[];
  format: (value: number) => string;
  /** The largest value of the axis; otherwise it follows the data. */
  maximum?: number;
};

const HEIGHT = 240;
const MARGIN = { top: 12, right: 16, bottom: 34, left: 48 };

/** Lines over epochs or rounds, with one axis. The same numbers stand in a table beside it. */
export function LineChart({ title, stepName, steps, series, format, maximum }: LineChartProps) {
  const [frame, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const titleId = useId();

  const ticks = niceTicks(maximum ?? Math.max(...series.flatMap((item) => item.values)));
  const top = ticks.at(-1)!;
  const plotWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const x = (index: number) =>
    MARGIN.left + (steps.length > 1 ? (index / (steps.length - 1)) * plotWidth : plotWidth / 2);
  const y = (value: number) => MARGIN.top + (1 - value / top) * plotHeight;

  const follow = (event: PointerEvent<SVGSVGElement>) => {
    const left = event.clientX - event.currentTarget.getBoundingClientRect().left - MARGIN.left;
    const nearest = Math.round((left / Math.max(1, plotWidth)) * (steps.length - 1));
    setActive(Math.min(steps.length - 1, Math.max(0, nearest)));
  };

  return (
    <figure aria-labelledby={titleId}>
      <figcaption className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6">
        <span id={titleId} className="font-serif text-[24px] leading-tight">
          {title}
        </span>
        {series.length > 1 && (
          <span className="flex gap-5 text-sm text-muted">
            {series.map((item) => (
              <span key={item.name} className="flex items-center gap-2">
                <span className="h-0.5 w-4" style={{ background: item.color }} />
                {item.name}
              </span>
            ))}
          </span>
        )}
      </figcaption>
      <div ref={frame} className="relative" style={{ height: HEIGHT }}>
        {width > 0 && (
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            aria-label={`${title} by ${stepName.toLowerCase()}. The table has the same values.`}
            onPointerMove={follow}
            onPointerLeave={() => setActive(null)}
          >
            {ticks.map((tick) => (
              <g key={tick}>
                <line
                  x1={MARGIN.left}
                  x2={width - MARGIN.right}
                  y1={y(tick)}
                  y2={y(tick)}
                  className="stroke-line"
                />
                <text
                  x={MARGIN.left - 8}
                  y={y(tick)}
                  dy="0.32em"
                  textAnchor="end"
                  className="fill-muted text-xs tabular-nums"
                >
                  {format(tick)}
                </text>
              </g>
            ))}
            {stepTicks(steps).map((step) => (
              <text
                key={step}
                x={x(steps.indexOf(step))}
                y={HEIGHT - MARGIN.bottom + 18}
                textAnchor="middle"
                className="fill-muted text-xs tabular-nums"
              >
                {step}
              </text>
            ))}
            {active !== null && (
              <line
                x1={x(active)}
                x2={x(active)}
                y1={MARGIN.top}
                y2={HEIGHT - MARGIN.bottom}
                className="stroke-field"
              />
            )}
            {series.map((item) => (
              <g key={item.name}>
                <polyline
                  points={item.values.map((value, index) => `${x(index)},${y(value)}`).join(" ")}
                  fill="none"
                  stroke={item.color}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                <circle
                  cx={x(active ?? item.values.length - 1)}
                  cy={y(item.values[active ?? item.values.length - 1] ?? 0)}
                  r={4.5}
                  fill={item.color}
                  stroke="#fff"
                  strokeWidth={2}
                />
              </g>
            ))}
          </svg>
        )}
        {active !== null && (
          <div
            className="pointer-events-none absolute top-2 z-10 rounded-md border border-ink bg-white px-4 py-3 text-sm"
            style={
              x(active) > width / 2 ? { right: width - x(active) + 12 } : { left: x(active) + 12 }
            }
          >
            <p className="mb-1 text-muted">
              {stepName} {steps[active]}
            </p>
            {series.map((item) => (
              <p key={item.name} className="flex items-center gap-2 whitespace-nowrap">
                <span className="h-0.5 w-3" style={{ background: item.color }} />
                <strong className="font-semibold tabular-nums">
                  {format(item.values[active] ?? 0)}
                </strong>
                <span className="text-muted">{item.name}</span>
              </p>
            ))}
          </div>
        )}
      </div>
      <p className="text-center text-xs text-muted">{stepName}</p>
    </figure>
  );
}
