import type { Job } from "@/lib/api/types";
import { cn } from "@/lib/cn";

import { stepName } from "./metrics";

/** One tile for every epoch or round, filled as they finish. */
export function StepTrack({ job }: { job: Job }) {
  return (
    <>
      <progress
        aria-label={`${stepName(job.mode)}s finished`}
        value={job.progress}
        max={job.progressTotal}
        className="sr-only"
      />
      <ol aria-hidden className="flex flex-wrap gap-1.5">
        {Array.from({ length: job.progressTotal }, (_, index) => {
          const isDone = index < job.progress;
          const isCurrent = index === job.progress && job.state === "Running";
          return (
            <li
              key={index}
              className={cn(
                "grid size-9 place-items-center rounded-[4px] border text-[13px] font-medium",
                isDone && "border-blue bg-blue text-white",
                isCurrent && "border-blue bg-pale text-blue motion-safe:animate-pulse",
                !isDone && !isCurrent && "border-line text-muted",
              )}
            >
              {index + 1}
            </li>
          );
        })}
      </ol>
    </>
  );
}
