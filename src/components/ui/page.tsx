import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

import { Icon } from "./icon";

type PageHeadProps = {
  title: ReactNode;
  lead?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
  /** A picture of what the page is about. The head then stands in a tinted panel. */
  picture?: ReactNode;
  /** Short facts below the title, such as the state. */
  facts?: ReactNode;
};

export function PageHead({ title, lead, back, actions, picture, facts }: PageHeadProps) {
  return (
    <header className={picture ? "mb-6" : "mb-10"}>
      {back && (
        <Link
          href={back.href}
          className="group mb-5 inline-flex max-w-full items-center gap-2 text-sm text-muted hover:text-ink"
        >
          <Icon name="back" className="size-4 transition-transform group-hover:-translate-x-0.5" />
          <span className="truncate">{back.label}</span>
        </Link>
      )}
      <div
        className={
          picture
            ? "grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-10 rounded-card bg-pale p-8 xl:p-10"
            : undefined
        }
      >
        <div>
          <div
            className={cn(!picture && "flex flex-wrap items-end justify-between gap-x-10 gap-y-5")}
          >
            <h1
              className={cn(
                "max-w-[22ch] break-words",
                picture ? "text-[clamp(32px,3.6vw,48px)]" : "text-[clamp(38px,4.2vw,56px)]",
              )}
            >
              {title}
            </h1>
            {!picture && actions && <div className="flex flex-wrap gap-3">{actions}</div>}
          </div>
          {lead && <p className="mt-4 max-w-[64ch] break-words text-muted">{lead}</p>}
          {facts && <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">{facts}</div>}
          {picture && actions && <div className="mt-8 flex flex-wrap gap-3">{actions}</div>}
        </div>
        {picture}
      </div>
    </header>
  );
}

type SectionProps = {
  title?: ReactNode;
  /** A sentence below the title. */
  lead?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
};

/** A part of a page without a frame. */
export function Section({ title, lead, actions, children, className }: SectionProps) {
  return (
    <section className={cn("mb-12", className)}>
      {title && <Heading {...{ title, lead, actions }} className="mb-5" />}
      {children}
    </section>
  );
}

const panels = {
  plain: "border border-line bg-white",
  pale: "bg-pale",
  soft: "bg-soft",
  ink: "bg-ink text-white",
};

/** A part of a page in a soft frame. */
export function Panel({
  title,
  lead,
  actions,
  children,
  className,
  tone = "plain",
}: SectionProps & { tone?: keyof typeof panels }) {
  return (
    <section className={cn("min-w-0 rounded-card p-7 xl:p-8", panels[tone], className)}>
      {title && <Heading {...{ title, lead, actions }} className="mb-6" />}
      {children}
    </section>
  );
}

function Heading({ title, lead, actions, className }: Omit<SectionProps, "children">) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-x-6 gap-y-3", className)}>
      <div className="min-w-0 flex-1 basis-56">
        <h2 className="text-[28px]">{title}</h2>
        {lead && <p className="mt-1.5 max-w-[60ch] text-sm text-muted">{lead}</p>}
      </div>
      {actions}
    </div>
  );
}

/** Label and value pairs between fine lines, as in a ledger. */
export function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="-my-3">
      {items.map(([label, value]) => (
        <div
          key={label}
          className="grid grid-cols-[minmax(0,10.5rem)_minmax(0,1fr)] gap-5 border-b border-line py-3 last:border-b-0"
        >
          <dt className="text-sm leading-6 text-muted">{label}</dt>
          <dd className="break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A row of large values that belong together. */
export function Figures({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-2 overflow-hidden rounded-card border border-line md:auto-cols-fr md:grid-flow-col md:grid-cols-none">
      {items.map(([label, value]) => (
        <div
          key={label}
          className="flex flex-col justify-between gap-3 border-line px-6 py-5 max-md:border-b md:border-r md:last:border-r-0"
        >
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="font-serif text-[34px] leading-none tracking-tight">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Text that a person wrote, set for reading. */
export function Prose({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        "max-w-[62ch] font-serif text-[19px] leading-[1.6] tracking-normal break-words whitespace-pre-line",
        className,
      )}
    >
      {children}
    </p>
  );
}

const tones = {
  info: "border-blue bg-pale",
  good: "border-good bg-good-pale",
  wait: "border-wait bg-wait-pale",
  bad: "border-bad bg-bad-pale",
};

export function Notice({
  tone = "info",
  title,
  children,
}: {
  tone?: keyof typeof tones;
  title?: string;
  children?: ReactNode;
}) {
  return (
    <div
      role={tone === "bad" ? "alert" : "status"}
      className={cn(
        "rounded-md border px-4 py-3 inside:rounded-[20px] inside:px-6 inside:py-4",
        tones[tone],
      )}
    >
      {title && (
        <p className="font-semibold inside:font-serif inside:text-xl inside:font-normal">{title}</p>
      )}
      {children && <div>{children}</div>}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-card border border-dashed border-field px-6 py-12 text-center text-muted">
      {children}
    </p>
  );
}
