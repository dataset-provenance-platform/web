"use client";

import { useQueryClient } from "@tanstack/react-query";

import { Button, ButtonLink } from "@/components/ui/button";
import { ChainState } from "@/components/ui/chain-state";
import { Confirm } from "@/components/ui/dialog";
import { Facts, Notice, PageHead, Panel, Section } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { State } from "@/components/ui/state";
import { ModelName } from "@/features/models/model-name";
import { api, unwrap } from "@/lib/api/client";
import type { Job } from "@/lib/api/types";
import { formatDateTime, formatDuration, plural } from "@/lib/format";

import { Metrics, Score, stepName } from "./metrics";
import { parameterLabel } from "./parameters";
import { isOpen, useJob } from "./queries";
import { StepTrack } from "./step-track";
import { TrainingFlow } from "./training-flow";

/** The state of a job, refreshed every few seconds while it is open (FR-082). */
export function JobMonitor({ id }: { id: string }) {
  const job = useJob(id);
  return (
    <QueryView query={job}>
      {(data) => (
        <>
          <PageHead
            title="Training job"
            lead={
              <span className="font-serif text-[22px] text-ink">
                {data.datasetTitles.join(", ")}
              </span>
            }
            back={{ href: "/jobs", label: "Training jobs" }}
            facts={
              <>
                <State>{data.state}</State>
                <span className="text-sm">{data.mode}</span>
                <span className="text-sm text-muted">
                  Elapsed time {formatDuration(data.elapsedSeconds)}
                </span>
              </>
            }
            actions={
              <>
                {isOpen(data.state) && <Cancel job={data} />}
                {data.state === "Completed" && (
                  <ButtonLink href={`/jobs/${id}/results`} look="primary">
                    Open results
                  </ButtonLink>
                )}
              </>
            }
          />
          <div className="mb-12 grid gap-6">
            {data.failureReason && (
              <Notice tone="bad" title="The training did not finish">
                {data.failureReason}
              </Notice>
            )}
            <TrainingFlow job={data} />
            <Progress job={data} />
          </div>
          <Section title="Metrics">
            <Metrics metrics={data.metrics} mode={data.mode} />
          </Section>
          <div className="grid items-start gap-6 xl:grid-cols-2">
            <Panel title="Settings">
              <Facts
                items={[
                  [
                    "Model",
                    data.ownModel ? (
                      <ModelName key="m" model={data.ownModel} />
                    ) : (
                      `${data.templateName}, version ${data.templateVersion}`
                    ),
                  ],
                  ...Object.entries(data.hyperparameters).map(([name, value]): [string, string] => [
                    parameterLabel(name),
                    String(value),
                  ]),
                  ["Queued", formatDateTime(data.queuedAt)],
                  ["Started", formatDateTime(data.startedAt)],
                  ["Ended", formatDateTime(data.endedAt)],
                  ["Longest run allowed", plural(data.maxRuntimeMinutes, "minute")],
                ]}
              />
            </Panel>
            {data.chain.length > 0 && (
              <Panel title="Blockchain records" tone="soft">
                <ul className="-my-4">
                  {data.chain.map((record, index) => (
                    <li key={index} className="border-b border-line py-3 last:border-b-0">
                      <ChainState chain={record} short />
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
          </div>
        </>
      )}
    </QueryView>
  );
}

function Progress({ job }: { job: Job }) {
  const latest = job.metrics.at(-1);
  return (
    <Panel>
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
        <p aria-live="polite" className="font-serif text-[44px] leading-tight tracking-tight">
          {stepName(job.mode)} {job.progress} of {job.progressTotal}
        </p>
        <dl className="flex gap-x-12">
          <Score label="Latest accuracy" value={latest?.accuracy} />
          <Score label="Latest macro F1" value={latest?.macroF1} />
        </dl>
      </div>
      <div className="mt-6">
        <StepTrack job={job} />
      </div>
    </Panel>
  );
}

function Cancel({ job }: { job: Job }) {
  const client = useQueryClient();
  return (
    <Confirm
      trigger={<Button>Cancel job</Button>}
      title="Cancel this job?"
      confirmLabel="Cancel job"
      onConfirm={async () => {
        await unwrap(
          api.POST("/api/jobs/{job_id}/cancel", { params: { path: { job_id: job.id } } }),
        );
        await client.invalidateQueries({ queryKey: ["jobs"] });
      }}
    >
      The {job.mode} job on <strong className="text-ink">{job.datasetTitles.join(", ")}</strong>{" "}
      stops within 30 seconds, and its unfinished model is deleted.
    </Confirm>
  );
}
