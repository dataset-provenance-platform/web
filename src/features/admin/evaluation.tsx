"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { DownloadLink } from "@/components/ui/button";
import { Form, SelectField } from "@/components/ui/form";
import { Empty, Notice, PageHead, Panel, Section } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { State } from "@/components/ui/state";
import { Pagination, Table } from "@/components/ui/table";
import { parameterLabel } from "@/features/jobs/parameters";
import { api, unwrap } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import {
  formatBytes,
  formatDateTime,
  formatDuration,
  formatNumber,
  formatPercent,
} from "@/lib/format";
import { useUrlState } from "@/lib/use-url-state";

type Evaluation = components["schemas"]["EvaluationView"];
type Candidate = components["schemas"]["CandidateJob"];

const settings = (values: Record<string, number>) =>
  Object.entries(values)
    .map(([name, value]) => `${parameterLabel(name).toLowerCase()} ${value}`)
    .join(", ");

/** Federated training against a centralized baseline, and the report exports (FR-105 to 107). */
export function EvaluationPage() {
  const url = useUrlState();
  const candidates = useQuery({
    queryKey: ["evaluations", "candidates"],
    queryFn: () => unwrap(api.GET("/api/admin/evaluations/candidates")),
  });
  const evaluations = useQuery({
    queryKey: ["evaluations", url.page],
    queryFn: () =>
      unwrap(api.GET("/api/admin/evaluations", { params: { query: { page: url.page } } })),
    refetchInterval: 4_000,
  });
  return (
    <>
      <PageHead
        title="Evaluation"
        lead="Trains one central model with the settings and as many examples as a federated job, and scores both on the same held-out test set."
      />
      <Panel title="Train a baseline" tone="pale" className="mb-12">
        <QueryView query={candidates}>
          {(jobs) =>
            jobs.length === 0 ? (
              <Empty>No federated learning job is completed yet.</Empty>
            ) : (
              <StartBaseline jobs={jobs} />
            )
          }
        </QueryView>
      </Panel>
      <Section title="Comparisons">
        <QueryView query={evaluations}>
          {(data) => (
            <>
              {data.items.length === 0 && <Empty>No comparison yet.</Empty>}
              <div className="grid gap-6">
                {data.items.map((item) => (
                  <Comparison key={item.id} evaluation={item} />
                ))}
              </div>
              <Pagination {...data} onChange={(page) => url.set({ page })} />
            </>
          )}
        </QueryView>
      </Section>
      <Panel
        title="Export for the evaluation report"
        lead="Each file is a table that opens in any spreadsheet program."
        tone="soft"
      >
        <div className="flex flex-wrap gap-3">
          <DownloadLink href="/api/admin/exports/requests">Requests by outcome</DownloadLink>
          <DownloadLink href="/api/admin/exports/refused-jobs">Refused jobs</DownloadLink>
          <DownloadLink href="/api/admin/exports/transactions">
            Transaction times and gas
          </DownloadLink>
        </div>
      </Panel>
    </>
  );
}

function StartBaseline({ jobs }: { jobs: Candidate[] }) {
  const client = useQueryClient();
  return (
    <Form
      schema={z.object({ jobId: z.string().min(1, "Choose a job.") })}
      defaults={{ jobId: "" }}
      submitLabel="Train baseline"
      onSubmit={async (body) => {
        await unwrap(api.POST("/api/admin/evaluations", { body }));
        await client.invalidateQueries({ queryKey: ["evaluations"] });
      }}
    >
      <SelectField
        name="jobId"
        label="Federated learning job"
        options={jobs.map((job) => ({
          value: job.id,
          label: `${formatDateTime(job.completedAt)}: ${job.templateId}, ${job.clientCount} nodes, ${settings(job.hyperparameters)}`,
        }))}
      />
    </Form>
  );
}

function Comparison({ evaluation }: { evaluation: Evaluation }) {
  const { federated, baseline } = evaluation;
  return (
    <article className="rounded-card border border-line p-7 xl:p-8">
      <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h3 className="text-[24px]">{evaluation.templateId}</h3>
        <State>{evaluation.state}</State>
        <span className="w-full text-sm text-muted">
          {formatDateTime(evaluation.createdAt)}, {settings(evaluation.hyperparameters)}
        </span>
      </div>
      {evaluation.failureReason && (
        <Notice tone="bad" title="The baseline could not be trained">
          {evaluation.failureReason}
        </Notice>
      )}
      {federated && baseline && (
        <>
          <Table
            bare
            label="Federated learning and the centralized baseline"
            rowKey={(row) => row.name}
            empty=""
            rows={[
              { name: "Federated learning", ...federated },
              { name: "Centralized baseline", ...baseline },
            ]}
            columns={[
              {
                title: "Approach",
                cell: (row) => <span className="font-serif text-[20px]">{row.name}</span>,
              },
              { title: "Accuracy", cell: (row) => <Rate value={row.accuracy} /> },
              { title: "Macro F1", cell: (row) => <Rate value={row.macroF1} /> },
              {
                title: "Training time",
                numeric: true,
                cell: (row) => formatDuration(row.trainingSeconds),
              },
              {
                title: "Data exchanged",
                numeric: true,
                cell: (row) => formatBytes(row.communicationBytes),
              },
            ]}
          />
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <p className="max-w-[60ch] text-sm text-muted">
              Test set: {evaluation.evaluationDataset}, {formatNumber(evaluation.testExamples)}{" "}
              examples. The baseline was trained on{" "}
              {formatNumber(evaluation.baselineTrainingExamples)} examples.
            </p>
            <DownloadLink href={`/api/admin/evaluations/${evaluation.id}/export`}>
              Export as CSV
            </DownloadLink>
          </div>
        </>
      )}
    </article>
  );
}

/** A share between 0 and 100 percent, as a number and as a bar. */
function Rate({ value }: { value: number }) {
  return (
    <div className="max-w-40">
      <span className="font-serif text-[30px] leading-none tracking-tight">
        {formatPercent(value)}
      </span>
      <div aria-hidden className="mt-2.5 h-2 rounded-full bg-line">
        <div className="h-full rounded-full bg-blue" style={{ width: `${value * 100}%` }} />
      </div>
    </div>
  );
}
