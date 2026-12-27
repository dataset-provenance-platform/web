import { LineChart } from "@/components/chart/line-chart";
import { Panel } from "@/components/ui/page";
import { type Column, Table } from "@/components/ui/table";
import type { JobMetric, TrainingMode } from "@/lib/api/types";
import {
  formatBytes,
  formatDecimal,
  formatDuration,
  formatNumber,
  formatPercent,
  NONE,
} from "@/lib/format";

export const stepName = (mode: TrainingMode) => (mode === "Federated Learning" ? "Round" : "Epoch");

/** Metrics of every epoch or round, drawn and as a table (FR-102). */
export function Metrics({ metrics, mode }: { metrics: JobMetric[]; mode: TrainingMode }) {
  const name = stepName(mode);
  const steps = metrics.map((metric) => metric.step);
  const federated: Column<JobMetric>[] = [
    {
      title: "Nodes",
      numeric: true,
      cell: (row) => (
        <>
          {row.clientCount}
          {row.missingDatasets.length > 0 && (
            <span className="block text-sm text-muted">
              No update from {row.missingDatasets.join(", ")}
            </span>
          )}
        </>
      ),
    },
    {
      title: "Data exchanged",
      numeric: true,
      cell: (row) => formatBytes((row.bytesSent ?? 0) + (row.bytesReceived ?? 0)),
    },
  ];
  return (
    <div className="grid gap-6">
      {metrics.length > 1 && (
        <div className="grid gap-6 xl:grid-cols-2">
          <Panel>
            <LineChart
              title="Accuracy and macro F1"
              stepName={name}
              steps={steps}
              maximum={1}
              format={(value) => `${Math.round(value * 1000) / 10}%`}
              series={[
                {
                  name: "Accuracy",
                  color: "var(--color-blue)",
                  values: metrics.map((metric) => metric.accuracy),
                },
                {
                  name: "Macro F1",
                  color: "var(--color-second)",
                  values: metrics.map((metric) => metric.macroF1),
                },
              ]}
            />
          </Panel>
          <Panel>
            <LineChart
              title="Loss"
              stepName={name}
              steps={steps}
              format={(value) => String(Math.round(value * 1000) / 1000)}
              series={[
                {
                  name: "Loss",
                  color: "var(--color-blue)",
                  values: metrics.map((metric) => metric.loss),
                },
              ]}
            />
          </Panel>
        </div>
      )}
      <Table
        label={`Metrics of each ${name.toLowerCase()}`}
        rows={metrics}
        rowKey={(row) => String(row.step)}
        empty={`The first ${name.toLowerCase()} is not finished yet.`}
        columns={[
          { title: name, numeric: true, cell: (row) => row.step },
          { title: "Accuracy", numeric: true, cell: (row) => formatPercent(row.accuracy) },
          { title: "Macro F1", numeric: true, cell: (row) => formatPercent(row.macroF1) },
          { title: "Loss", numeric: true, cell: (row) => formatDecimal(row.loss) },
          { title: "Examples", numeric: true, cell: (row) => formatNumber(row.exampleCount) },
          { title: "Time", numeric: true, cell: (row) => formatDuration(row.durationSeconds) },
          ...(mode === "Federated Learning" ? federated : []),
        ]}
      />
    </div>
  );
}

export function Score({ label, value }: { label: string; value?: number }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="font-serif text-[44px] leading-tight tracking-tight tabular-nums">
        {value === undefined ? NONE : formatPercent(value)}
      </dd>
    </div>
  );
}
