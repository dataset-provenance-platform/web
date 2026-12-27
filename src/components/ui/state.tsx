import { cn } from "@/lib/cn";

type Tone = "good" | "wait" | "bad" | "active" | "neutral";

const tones: Record<string, Tone> = {
  Active: "good",
  Approved: "good",
  Completed: "good",
  Confirmed: "good",
  Reachable: "good",
  Success: "good",
  Verified: "good",
  Pending: "wait",
  "Pending Chain": "wait",
  Queued: "wait",
  Locked: "wait",
  Running: "active",
  Training: "active",
  Rejected: "bad",
  Revoked: "bad",
  Failed: "bad",
  "Registration Failed": "bad",
  Suspended: "bad",
  Unreachable: "bad",
  Refused: "bad",
  Mismatch: "bad",
};

const pills: Record<Tone, string> = {
  good: "bg-good-pale text-good",
  wait: "bg-wait-pale text-wait",
  bad: "bg-bad-pale text-bad",
  active: "bg-pale text-blue-dark",
  neutral: "bg-soft text-muted",
};

const fills: Record<Tone, string> = {
  good: "bg-good",
  wait: "bg-wait",
  bad: "bg-bad",
  active: "bg-blue",
  neutral: "bg-field",
};

/** The solid color of a state, for a bar or a dot beside its name. */
export const stateFill = (state: string) => fills[tones[state] ?? "neutral"];

/** A state name from SRS 3.7.7, always as text. Color only supports it (UI-5). */
export function State({ children }: { children: string }) {
  const tone = tones[children] ?? "neutral";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-3 py-1 text-[13px] leading-5 font-medium whitespace-nowrap",
        pills[tone],
      )}
    >
      <span className={cn("size-1.5 rounded-full", fills[tone])} />
      {children}
    </span>
  );
}
