import Link from "next/link";
import type { ReactNode } from "react";

import { Icon } from "@/components/ui/icon";
import { Panel } from "@/components/ui/page";
import { stateFill } from "@/components/ui/state";
import { TileField } from "@/components/ui/tiles";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

/** The first thing on a dashboard: what needs attention now, in one sentence. */
export function Headline({
  title,
  lead,
  actions,
}: {
  title: ReactNode;
  lead: ReactNode;
  actions: ReactNode;
}) {
  return (
    <header className="relative mb-6 overflow-hidden rounded-card bg-pale">
      <TileField className="absolute inset-y-0 right-0 h-full w-3/5 [mask-image:linear-gradient(to_left,#000_35%,transparent_95%)]" />
      <div className="relative flex min-h-[300px] max-w-[34rem] flex-col justify-center p-8 xl:p-12">
        <h1 className="text-[clamp(38px,4.2vw,56px)]">{title}</h1>
        <p className="mt-4 max-w-[40ch] text-muted">{lead}</p>
        <div className="mt-8 flex flex-wrap gap-3">{actions}</div>
      </div>
    </header>
  );
}

export function PanelLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="group inline-flex min-h-9 items-center gap-2 text-sm decoration-1 underline-offset-4 hover:underline"
    >
      {children}
      <Icon name="arrow" className="size-4 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

type BreakdownProps = {
  title: string;
  counts?: Partial<Record<string, number>>;
  href: string;
  empty: string;
  /** Each state opens the list with that state selected. */
  filter?: boolean;
  className?: string;
};

/** How many there are, and how they divide over the states. */
export function Breakdown({ title, counts = {}, href, empty, filter, className }: BreakdownProps) {
  const rows = Object.entries(counts).filter((row): row is [string, number] => Boolean(row[1]));
  const total = rows.reduce((sum, [, count]) => sum + count, 0);
  return (
    <Panel
      title={title}
      actions={<PanelLink href={href}>Open</PanelLink>}
      className={cn("flex flex-col", className)}
    >
      {total === 0 ? (
        <p className="text-muted">{empty}</p>
      ) : (
        <>
          <p className="mt-auto font-serif text-[72px] leading-none tracking-tight">
            {formatNumber(total)}
          </p>
          <div aria-hidden className="mt-6 flex h-2.5 gap-0.5 overflow-hidden rounded-full">
            {rows.map(([state, count]) => (
              <span
                key={state}
                className={cn("min-w-1.5", stateFill(state))}
                style={{ flexGrow: count }}
              />
            ))}
          </div>
          <ul className="mt-5 grid gap-x-8 gap-y-1.5 text-sm sm:grid-cols-2">
            {rows.map(([state, count]) => (
              <li key={state} className="flex items-center gap-2.5">
                <span aria-hidden className={cn("size-2 rounded-full", stateFill(state))} />
                {filter ? (
                  <Link
                    href={`${href}?state=${encodeURIComponent(state)}`}
                    className="decoration-1 underline-offset-4 hover:underline"
                  >
                    {state}
                  </Link>
                ) : (
                  state
                )}
                <span className="ml-auto tabular-nums">{formatNumber(count)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}

/** A short list of items that each lead somewhere. */
export function Shortlist<Row>({
  rows,
  rowKey,
  children,
  empty,
}: {
  rows: Row[];
  rowKey: (row: Row) => string;
  children: (row: Row) => ReactNode;
  empty: ReactNode;
}) {
  if (rows.length === 0) return <p className="text-muted">{empty}</p>;
  return (
    <ul className="-my-4">
      {rows.map((row) => (
        <li key={rowKey(row)} className="border-b border-line py-4 last:border-b-0">
          {children(row)}
        </li>
      ))}
    </ul>
  );
}
