"use client";

import { ButtonLink } from "@/components/ui/button";
import { StateTabs } from "@/components/ui/filter";
import { PageHead } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { State, stateFill } from "@/components/ui/state";
import { Pagination, RowTitle, Table } from "@/components/ui/table";
import type { JobState } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { useUrlState } from "@/lib/use-url-state";

import { useJobs } from "./queries";

const STATES: JobState[] = ["Queued", "Running", "Completed", "Failed", "Cancelled"];

export function JobList() {
  const url = useUrlState();
  const jobs = useJobs({ page: url.page, state: url.get("state") as JobState | undefined });
  return (
    <>
      <PageHead
        title="Training jobs"
        lead="Models that you trained where the data is."
        actions={
          <ButtonLink href="/jobs/new" look="primary">
            Create training job
          </ButtonLink>
        }
      />
      <StateTabs
        states={STATES}
        value={url.get("state")}
        onChange={(state) => url.set({ state })}
      />
      <QueryView query={jobs}>
        {(data) => (
          <>
            <Table
              label="Training jobs"
              rows={data.items}
              rowKey={(row) => row.id}
              empty="No training jobs here."
              columns={[
                {
                  title: "Datasets",
                  cell: (row) => (
                    <RowTitle
                      href={`/jobs/${row.id}`}
                      note={row.ownModel ? `${row.mode}, ${row.ownModel.name}` : row.mode}
                    >
                      {row.datasetTitles.join(", ")}
                    </RowTitle>
                  ),
                },
                { title: "State", cell: (row) => <State>{row.state}</State> },
                {
                  title: "Progress",
                  cell: (row) => (
                    <div className="max-w-32">
                      {row.progress} of {row.progressTotal}
                      <div
                        aria-hidden
                        className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line"
                      >
                        <div
                          className={`h-full rounded-full ${stateFill(row.state)}`}
                          style={{ width: `${(row.progress / row.progressTotal) * 100}%` }}
                        />
                      </div>
                    </div>
                  ),
                },
                { title: "Queued", cell: (row) => formatDateTime(row.queuedAt) },
              ]}
            />
            <Pagination {...data} onChange={(page) => url.set({ page })} />
          </>
        )}
      </QueryView>
    </>
  );
}
