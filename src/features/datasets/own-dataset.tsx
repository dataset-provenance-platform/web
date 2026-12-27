"use client";

import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { Button, ButtonLink } from "@/components/ui/button";
import { ChainState } from "@/components/ui/chain-state";
import { FormDialog } from "@/components/ui/dialog";
import { Form, TextArea } from "@/components/ui/form";
import { Hash } from "@/components/ui/hash";
import { Icon } from "@/components/ui/icon";
import { Facts, Figures, Notice, PageHead, Prose, Section } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { State } from "@/components/ui/state";
import { DatasetMark } from "@/components/ui/tiles";
import { LabelNames } from "@/features/catalog/dataset-page";
import { LicenseDetails } from "@/features/catalog/license";
import { api, unwrap } from "@/lib/api/client";
import type { Dataset, DatasetVersion } from "@/lib/api/types";
import { formatBytes, formatDateTime, formatNumber } from "@/lib/format";
import { optionalSharedText } from "@/lib/rules";

import { DatasetJobs } from "./dataset-jobs";
import { useOwnDataset } from "./queries";

/** A dataset as its owner sees it, with every version. */
export function OwnDataset({ id }: { id: string }) {
  const dataset = useOwnDataset(id);
  return (
    <QueryView query={dataset}>
      {(data) => {
        const current =
          data.versions.find((item) => item.versionNo === data.currentVersionNo) ??
          data.versions[0];
        if (!current) return null;
        const waiting = data.versions.find((item) => item.state === "Pending Chain");
        return (
          <>
            <PageHead
              title={current.title}
              back={{ href: "/datasets", label: "My datasets" }}
              picture={<DatasetMark id={id} className="size-36 xl:size-52" />}
              facts={
                <>
                  <State>{data.state}</State>
                  <span className="text-sm">On {data.nodeName}</span>
                  <span className="text-sm text-muted">
                    Version {current.versionNo}, {formatDateTime(current.createdAt)}
                  </span>
                </>
              }
              actions={
                <>
                  {data.state === "Active" && !waiting && (
                    <ButtonLink href={`/datasets/${id}/edit`} look="primary">
                      Edit
                    </ButtonLink>
                  )}
                  <ButtonLink href={`/provenance/${id}?from=datasets`}>Provenance</ButtonLink>
                  {data.state === "Active" && <Withdraw dataset={data} title={current.title} />}
                </>
              }
            />
            <div className="mb-10 grid gap-4">
              {waiting && (
                <Notice tone="wait" title={`Version ${waiting.versionNo} is being recorded`}>
                  {data.state === "Active"
                    ? `Researchers see version ${data.currentVersionNo} until the blockchain confirms the new one.`
                    : "The dataset appears in the catalog when the blockchain confirms it."}
                </Notice>
              )}
              {data.state === "Registration Failed" && (
                <Notice tone="bad" title="The registration could not be recorded">
                  The dataset is not in the catalog. An Administrator can send the record again.
                </Notice>
              )}
              {data.state === "Withdrawn" && (
                <Notice title="This dataset is withdrawn">
                  It is no longer in the catalog and cannot be used for training.
                  {data.withdrawalReason && <> Your note: {data.withdrawalReason}</>}
                  <div className="mt-2">
                    <ChainState chain={data.withdrawalChain} />
                  </div>
                </Notice>
              )}
              <Figures
                items={[
                  ["Examples", formatNumber(current.exampleCount)],
                  ["Labels", current.labelNames.length],
                  ["File size", formatBytes(current.fileSizeBytes)],
                  [data.versions.length === 1 ? "Version" : "Versions", data.versions.length],
                ]}
              />
            </div>
            <Section title="Versions" lead="Each version stays readable and unchanged.">
              <div className="grid gap-4">
                {data.versions.map((version) => (
                  <Version
                    key={version.versionNo}
                    version={version}
                    node={data.nodeName}
                    isCurrent={version === current}
                    currentTitle={current.title}
                  />
                ))}
              </div>
            </Section>
            <Section title="Training on this dataset">
              <DatasetJobs datasetId={id} />
            </Section>
          </>
        );
      }}
    </QueryView>
  );
}

function Version({
  version,
  node,
  isCurrent,
  currentTitle,
}: {
  version: DatasetVersion;
  node: string;
  isCurrent: boolean;
  currentTitle: string;
}) {
  return (
    <details open={isCurrent} className="group/version rounded-card border border-line">
      <summary className="flex list-none flex-wrap items-center gap-x-4 gap-y-2 rounded-card px-7 py-5 hover:bg-soft xl:px-8">
        <span className="font-serif text-[24px]">Version {version.versionNo}</span>
        <State>{version.state}</State>
        {isCurrent && <span className="text-sm text-muted">Current version</span>}
        <span className="ml-auto text-sm text-muted">{formatDateTime(version.createdAt)}</span>
        <Icon name="add" className="size-5 transition-transform group-open/version:rotate-45" />
      </summary>
      <div className="grid items-start gap-x-10 gap-y-10 border-t border-line p-7 xl:grid-cols-[minmax(0,1fr)_21rem] xl:p-8">
        <div className="grid gap-8">
          {version.title !== currentTitle && (
            <p className="font-serif text-[22px] leading-snug">{version.title}</p>
          )}
          <Prose>{version.description}</Prose>
          <LabelNames names={version.labelNames} />
          <Facts
            items={[
              ...(version.versionNote
                ? ([["What changed", version.versionNote]] as [string, string][])
                : []),
              ["Languages", version.languages.join(", ")],
              ["Subject area", version.subjectArea],
              ["Task", version.taskType],
              ["Origin of the data", version.provenanceNotes],
              ["Declared owner", version.declaredOwnerName],
              ["File", `${version.datasetHandle} on ${node}`],
              ["Format", `${version.fileFormat}, ${formatBytes(version.fileSizeBytes)}`],
              ["Examples", formatNumber(version.exampleCount)],
              [
                "Fingerprint",
                <Hash key="f" value={version.fingerprint} label="dataset fingerprint" />,
              ],
              ["Blockchain", <ChainState key="c" chain={version.chain} />],
            ]}
          />
        </div>
        <LicenseDetails license={version.license} />
      </div>
    </details>
  );
}

const withdrawal = z.object({ reason: optionalSharedText(500) });

function Withdraw({ dataset, title }: { dataset: Dataset; title: string }) {
  const client = useQueryClient();
  return (
    <FormDialog
      trigger={<Button>Withdraw</Button>}
      title="Withdraw this dataset?"
      description={
        <>
          <strong className="text-ink">{title}</strong> leaves the catalog, and all open requests
          for it are closed. The blockchain records remain. This cannot be undone.
        </>
      }
    >
      {(close) => (
        <Form
          schema={withdrawal}
          defaults={{ reason: "" }}
          submitLabel="Withdraw dataset"
          submitLook="danger"
          actions={<Button onClick={close}>Keep it</Button>}
          onSubmit={async ({ reason }) => {
            await unwrap(
              api.POST("/api/datasets/{dataset_id}/withdraw", {
                params: { path: { dataset_id: dataset.id } },
                body: { reason: reason || null },
              }),
            );
            await client.invalidateQueries({ queryKey: ["datasets"] });
            close();
          }}
        >
          <TextArea name="reason" label="Reason" optional rows={3} />
        </Form>
      )}
    </FormDialog>
  );
}
