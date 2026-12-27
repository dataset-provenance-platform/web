"use client";

import { useQuery } from "@tanstack/react-query";

import { DownloadLink } from "@/components/ui/button";
import { Hash } from "@/components/ui/hash";
import { Facts, PageHead, Panel, Section } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { LicenseDetails } from "@/features/catalog/license";
import { api, unwrap } from "@/lib/api/client";
import {
  formatBytes,
  formatDateTime,
  formatDecimal,
  formatDuration,
  formatNumber,
  formatPercent,
} from "@/lib/format";

import { FileCheck } from "./file-check";
import { Metrics } from "./metrics";

/** The trained model and everything that is known about it (FR-102 to FR-104). */
export function JobResults({ id }: { id: string }) {
  const results = useQuery({
    queryKey: ["jobs", id, "results"],
    queryFn: () =>
      unwrap(api.GET("/api/jobs/{job_id}/results", { params: { path: { job_id: id } } })),
    retry: false,
  });
  return (
    <>
      <PageHead
        title="Results"
        lead={
          results.data && (
            <span className="font-serif text-[22px] text-ink">
              {results.data.licenses.map((item) => item.datasetTitle).join(", ")}
            </span>
          )
        }
        picture={
          results.data && (
            <dl className="flex gap-x-12 self-center max-xl:col-span-2 max-xl:mt-8">
              <BigScore label="Accuracy" value={results.data.accuracy} />
              <BigScore label="Macro F1" value={results.data.macroF1} />
            </dl>
          )
        }
        facts={
          results.data && (
            <span className="max-w-[52ch] text-sm text-muted">
              Measured on {formatNumber(results.data.validationExamples)} validation examples that
              were not used for training.
            </span>
          )
        }
        back={{ href: `/jobs/${id}`, label: "Training job" }}
        actions={
          results.data && (
            <>
              <DownloadLink href={`/api/jobs/${id}/results/model`} look="primary">
                Download model
              </DownloadLink>
              <DownloadLink href={`/api/jobs/${id}/results/metrics`}>Download metrics</DownloadLink>
            </>
          )
        }
      />
      <QueryView query={results}>
        {(data) => (
          <>
            <Section title="Metrics" className="mt-10">
              <Metrics metrics={data.metrics} mode={data.mode} />
            </Section>
            <div className="mb-12 grid items-start gap-6 xl:grid-cols-2">
              <Panel title="Details">
                <Facts
                  items={[
                    ["Mode", data.mode],
                    ["Loss", formatDecimal(data.loss)],
                    ["Training time", formatDuration(data.trainingSeconds)],
                    ["Training examples", formatNumber(data.trainingExamples)],
                    ["Split", `80% training, 20% validation, seed ${data.splitSeed}`],
                    ...(data.communicationBytes == null
                      ? []
                      : ([["Data exchanged", formatBytes(data.communicationBytes)]] as [
                          string,
                          string,
                        ][])),
                    ["Active safeguards", data.safeguards],
                    ["Completed", formatDateTime(data.completedAt)],
                  ]}
                />
              </Panel>
              <Panel
                title="Model file"
                lead="The same hash is in the Completed record on the blockchain."
              >
                <Facts
                  items={[
                    ["Result hash", <Hash key="h" value={data.resultHash} label="result hash" />],
                  ]}
                />
                <div className="mt-8">
                  <FileCheck expected={data.resultHash} />
                </div>
              </Panel>
            </div>
            <Section title="License of each dataset">
              <div className="grid items-start gap-6 xl:grid-cols-2">
                {data.licenses.map((item) => (
                  <Panel
                    key={`${item.datasetTitle}-${item.ownerPseudonym}`}
                    title={item.datasetTitle}
                    lead={`Version ${item.datasetVersionNo}, owner ${item.ownerPseudonym}`}
                  >
                    <LicenseDetails license={item.license} />
                  </Panel>
                ))}
              </div>
            </Section>
          </>
        )}
      </QueryView>
    </>
  );
}

function BigScore({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="mb-3 text-sm text-muted">{label}</dt>
      <dd className="font-serif text-[clamp(56px,5.6vw,88px)] leading-none tracking-[-0.04em] text-blue">
        {formatPercent(value)}
      </dd>
    </div>
  );
}
