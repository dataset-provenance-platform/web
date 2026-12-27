"use client";

import { useState } from "react";

import { cn } from "@/lib/cn";

import { Icon } from "./icon";

type HashProps = {
  value: string;
  label: string;
  /** Shows the first and last characters, for tables. The button copies the whole value. */
  short?: boolean;
};

/** A long identifier with a button that copies it. */
export function Hash({ value, label, short }: HashProps) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2_000);
  };
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-start gap-x-2",
        short && "items-center whitespace-nowrap",
      )}
    >
      <span title={short ? value : undefined} className="font-mono text-sm break-all">
        {short ? `${value.slice(0, 10)}…${value.slice(-6)}` : value}
      </span>
      <button
        type="button"
        onClick={() => void copy()}
        aria-label={copied ? `Copied ${label}` : `Copy ${label}`}
        title={copied ? "Copied" : "Copy"}
        className={cn(
          "-my-1 grid size-7 shrink-0 place-items-center rounded-full hover:bg-pale hover:text-blue",
          copied ? "text-good" : "text-muted",
        )}
      >
        <Icon name={copied ? "check" : "copy"} className="size-4" />
      </button>
    </span>
  );
}
