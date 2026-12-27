"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { Button, ButtonLink } from "@/components/ui/button";
import { chainInterval, ChainState } from "@/components/ui/chain-state";
import { Hash } from "@/components/ui/hash";
import { Facts, Figures, PageHead, Panel, Prose, Section } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { State } from "@/components/ui/state";
import { DatasetMark } from "@/components/ui/tiles";
import { useHasRole } from "@/features/session/session";
import { api, unwrap } from "@/lib/api/client";
import type { CatalogDataset } from "@/lib/api/types";
import { formatBytes, formatDate, formatNumber } from "@/lib/format";

import { LicenseDetails } from "./license";

export function useCatalogDataset(id: string) {
  return useQuery({
    queryKey: ["catalog", "dataset", id],
    queryFn: () =>
      unwrap(api.GET("/api/catalog/{dataset_id}", { params: { path: { dataset_id: id } } })),
    refetchInterval: ({ state }) => chainInterval(state.data?.chain),
  });
}

/** The public page of a dataset (FR-041, FR-042). */
export function DatasetPage({ id }: { id: string }) {
  const dataset = useCatalogDataset(id);
  return (
    <QueryView query={dataset}>
      {(data) => (
        <>
          <PageHead
            title={data.title}
            back={{ href: "/catalog", label: "Catalog" }}
            picture={<DatasetMark id={id} className="size-36 xl:size-52" />}
            facts={
              <>
                <State>{data.state}</State>
                <span className="text-sm">{data.ownerPseudonym}</span>
                <span className="text-sm text-muted">
                  Version {data.versionNo}, registered {formatDate(data.registeredAt)}
                </span>
              </>
            }
            actions={
              <>
                <RequestButton dataset={data} />
                <ButtonLink href={`/provenance/${id}?from=catalog`}>Provenance</ButtonLink>
              </>
            }
          />
          <div className="mb-10">
            <Figures
              items={[
                ["Examples", formatNumber(data.exampleCount)],
                ["Labels", data.labelNames.length],
                ["File size", formatBytes(data.fileSizeBytes)],
                ["Format", data.fileFormat],
              ]}
            />
          </div>
          <div className="grid items-start gap-x-10 gap-y-8 xl:grid-cols-[minmax(0,1fr)_23rem]">
            <div>
              <Section title="Description">
                <Prose>{data.description}</Prose>
              </Section>
              <Section title="Labels">
                <LabelNames names={data.labelNames} />
              </Section>
              <Section title="Details">
                <Facts
                  items={[
                    ["Languages", data.languages.join(", ")],
                    ["Subject area", data.subjectArea],
                    ["Task", data.taskType],
                    ["Origin of the data", data.provenanceNotes],
                    ...(data.versionNote
                      ? ([["What changed", data.versionNote]] as [string, string][])
                      : []),
                  ]}
                />
              </Section>
              <Panel title="On the blockchain" tone="soft">
                <Facts
                  items={[
                    [
                      "Fingerprint",
                      <Hash key="f" value={data.fingerprint} label="dataset fingerprint" />,
                    ],
                    ["Transaction", <ChainState key="c" chain={data.chain} />],
                  ]}
                />
              </Panel>
            </div>
            <Panel title="License">
              <LicenseDetails license={data.license} />
            </Panel>
          </div>
        </>
      )}
    </QueryView>
  );
}

export function LabelNames({ names }: { names: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {names.map((name) => (
        <li key={name} className="rounded-full border border-line px-4 py-1.5 text-sm">
          {name}
        </li>
      ))}
    </ul>
  );
}

function RequestButton({ dataset }: { dataset: CatalogDataset }) {
  const isResearcher = useHasRole("Researcher");
  if (!isResearcher) return null;
  if (dataset.canRequest) {
    return (
      <ButtonLink href={`/catalog/${dataset.id}/request`} look="primary">
        Request access
      </ButtonLink>
    );
  }
  return (
    <div className="max-w-64">
      <Button disabled className="w-full" aria-describedby="why-disabled">
        Request access
      </Button>
      <p id="why-disabled" className="mt-2 text-[13px] text-muted">
        {dataset.openRequest?.reason}{" "}
        {dataset.openRequest && (
          <Link
            href={`/requests/${dataset.openRequest.id}`}
            className="text-blue underline underline-offset-4"
          >
            Open it
          </Link>
        )}
      </p>
    </div>
  );
}
