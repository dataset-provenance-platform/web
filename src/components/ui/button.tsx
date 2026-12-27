import Link from "next/link";
import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

type Look = "primary" | "plain" | "danger" | "quiet";

const looks: Record<Look, string> = {
  primary: "border-blue bg-blue text-white hover:bg-blue-dark",
  plain: "border-ink bg-white text-ink hover:bg-ink hover:text-white",
  danger: "border-bad bg-bad text-white hover:bg-[#8d1d17]",
  quiet: "border-transparent text-blue underline-offset-4 hover:underline",
};

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border px-4 py-2 text-[15px] font-medium transition-colors disabled:cursor-not-allowed disabled:border-line disabled:bg-soft disabled:text-muted " +
  "inside:min-h-11 inside:rounded-full inside:px-6 inside:text-[13px] inside:tracking-normal inside:uppercase";

/** Lower, for actions inside a table or a card. */
const compact = "inside:min-h-9 inside:px-4 inside:text-xs";

type Shape = { look?: Look; small?: boolean };
type ButtonProps = ComponentProps<"button"> & Shape & { busy?: boolean };

export function Button({
  look = "plain",
  small,
  busy,
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type="button"
      {...props}
      disabled={props.disabled || busy}
      aria-busy={busy || undefined}
      className={cn(base, small && compact, looks[look], className)}
    >
      {busy ? "Please wait…" : children}
    </button>
  );
}

export function ButtonLink({
  look = "plain",
  small,
  className,
  ...props
}: ComponentProps<typeof Link> & Shape) {
  return <Link {...props} className={cn(base, small && compact, looks[look], className)} />;
}

/** A file download. A plain link keeps the browser's own download handling. */
export function DownloadLink({
  look = "plain",
  small,
  className,
  ...props
}: ComponentProps<"a"> & Shape) {
  return <a download {...props} className={cn(base, small && compact, looks[look], className)} />;
}
