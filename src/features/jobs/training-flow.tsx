import { Icon } from "@/components/ui/icon";
import { State } from "@/components/ui/state";
import { DatasetMark } from "@/components/ui/tiles";
import type { Job } from "@/lib/api/types";
import { cn } from "@/lib/cn";

/** Where the training happens: the data stays on the left, only the model moves to the right. */
export function TrainingFlow({ job }: { job: Job }) {
  const isFederated = job.mode === "Federated Learning";
  const running = job.state === "Running";
  const done = job.state === "Completed";
  const count = job.participants.length;
  return (
    <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(2rem,0.45fr)_minmax(0,0.9fr)_minmax(1.5rem,0.3fr)_minmax(0,0.8fr)] items-stretch rounded-card bg-pale p-6 xl:p-8">
      <ul aria-label="Datasets of this job" className="grid auto-rows-fr gap-3">
        {job.participants.map((item) => (
          <li
            key={item.requestId}
            className="flex items-center gap-4 rounded-[20px] border border-field/40 bg-white p-4"
          >
            <DatasetMark id={item.datasetId} className="size-12 max-xl:hidden" />
            <div className="min-w-0">
              <p className="font-serif text-[18px] leading-snug tracking-tight break-words">
                {item.datasetTitle}, v{item.datasetVersionNo}
              </p>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
                {item.ownerPseudonym}
                <State>{item.status}</State>
              </p>
            </div>
          </li>
        ))}
      </ul>
      <Lines count={count} running={running} />
      <div className="self-center rounded-[20px] bg-ink p-5 text-white">
        <Icon name={isFederated ? "node" : "training"} className="size-6" />
        <p className="mt-6 font-serif text-[21px] leading-tight">
          {isFederated ? "Aggregation server" : "Owner’s node"}
        </p>
        <p className="mt-1.5 text-[13px] text-white/75">
          {isFederated ? "Receives and combines model updates only" : "Trains beside the data"}
        </p>
      </div>
      <Lines count={1} running={running} />
      <div
        className={cn(
          "self-center rounded-[20px] border p-5",
          done ? "border-blue bg-blue text-white" : "border-dashed border-field bg-white",
        )}
      >
        <Icon name="model" className="size-6" />
        <p className="mt-6 font-serif text-[21px] leading-tight">Your model</p>
        <p className={cn("mt-1.5 text-[13px]", done ? "text-white/85" : "text-muted")}>
          {done ? "Ready" : running ? "In training" : job.state === "Queued" ? "Waiting" : "None"}
        </p>
      </div>
    </div>
  );
}

/** Curves from each row on the left to the middle of the right side. */
function Lines({ count, running }: { count: number; running: boolean }) {
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden
      className="h-full w-full overflow-visible"
    >
      {Array.from({ length: count }, (_, index) => {
        const y = ((index + 0.5) / count) * 100;
        return (
          <path
            key={index}
            d={`M0 ${y} C55 ${y} 45 50 100 50`}
            fill="none"
            strokeWidth={1.5}
            strokeDasharray={running ? "5 3" : undefined}
            vectorEffect="non-scaling-stroke"
            className={cn("stroke-blue", running && "motion-safe:animate-flow")}
          />
        );
      })}
    </svg>
  );
}
