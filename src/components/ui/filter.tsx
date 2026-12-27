import { type ReactNode, useId } from "react";

import { cn } from "@/lib/cn";

import type { Option } from "./form";

export const filterInput = "w-full rounded-md border border-field bg-white px-3 py-2";

type FilterSelectProps = {
  label: string;
  value?: string;
  options?: Option[];
  /** Off for choices that always have a value, such as the sort order. */
  all?: boolean;
  onChange: (value: string) => void;
};

/** A filter above a list. It applies as soon as it changes. */
export function FilterSelect({
  label,
  value = "",
  options = [],
  all = true,
  onChange,
}: FilterSelectProps) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-sm text-muted">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={filterInput}
      >
        {all && <option value="">All</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

type DateFilterProps = { label: string; value?: string; onChange: (value: string) => void };

/** One end of a date range. */
export function DateFilter({ label, value = "", onChange }: DateFilterProps) {
  return (
    <label className="min-w-0 text-sm text-muted">
      {label}
      <input
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${filterInput} mt-1.5 text-[15px] text-ink`}
      />
    </label>
  );
}

type StateTabsProps = { states: string[]; value?: string; onChange: (value: string) => void };

/** One state at a time, or all of them. */
export function StateTabs({ states, value = "", onChange }: StateTabsProps) {
  return (
    <div role="group" aria-label="State" className="mb-6 flex flex-wrap gap-2">
      {["", ...states].map((state) => (
        <button
          key={state}
          type="button"
          aria-pressed={value === state}
          onClick={() => onChange(state)}
          className="min-h-9 rounded-full border border-line px-4 text-sm transition-colors hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
        >
          {state || "All"}
        </button>
      ))}
    </div>
  );
}

/** The filters of a long list, in one soft bar above it. */
export function FilterBar({ children, className }: { children: ReactNode; className: string }) {
  return (
    <div className={cn("mb-6 grid items-end gap-4 rounded-card bg-soft p-6", className)}>
      {children}
    </div>
  );
}
