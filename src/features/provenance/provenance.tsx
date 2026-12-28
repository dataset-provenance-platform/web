"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { chainInterval } from "@/components/ui/chain-state";
import { Hash } from "@/components/ui/hash";
import { Icon } from "@/components/ui/icon";
import { Notice, PageHead, Section } from "@/components/ui/page";
import { ErrorNotice, QueryView } from "@/components/ui/query-view";
import { State } from "@/components/ui/state";
import { Pagination, Table } from "@/components/ui/table";
import { DatasetMark } from "@/components/ui/tiles";
import { useSession } from "@/features/session/session";
import { api, unwrap } from "@/lib/api/client";
import type { Role, Verification } from "@/lib/api/types";
import { formatDateTime, NONE, plural } from "@/lib/format";
import { useUrlState } from "@/lib/use-url-state";

/**
 * The page that the reader came from. A withdrawn dataset has no catalog page any more, so
 * without that knowledge the link leads to a list, which always exists.
 */
function backTo(from: string | undefined, datasetId: string, role: Role) {
  switch (from) {
    case "catalog":
      return { href: `/catalog/${datasetId}`, label: "Dataset" };
    case "datasets":
      return { href: `/datasets/${datasetId}`, label: "Dataset" };
    case "notifications":
      return { href: "/notifications", label: "Notifications" };
    default:
      return role === "Administrator"
        ? { href: "/admin/records", label: "Blockchain records" }
        : { href: "/catalog", label: "Catalog" };
  }
}

/** The blockchain history of a dataset, and the check against the chain (FR-071 to 073). */
export function Provenance({ datasetId }: { datasetId: string }) {
  const { role } = useSession();
  const url = useUrlState();
  const params = { path: { dataset_id: datasetId } };
  const timeline = useQuery({
    queryKey: ["provenance", datasetId, url.page],
    queryFn: () =>
      unwrap(
        api.GET("/api/provenance/{dataset_id}", {
          params: { ...params, query: { page: url.page } },
        }),
      ),
    refetchInterval: ({ state }) => chainInterval(...(state.data?.items ?? [])),
  });
  const verify = useMutation({
    mutationFn: () => unwrap(api.POST("/api/provenance/{dataset_id}/verify", { params })),
  });
  const back = backTo(url.get("from"), datasetId, role);

  return (
    <QueryView query={timeline}>
      {(data) => (
        <>
          <PageHead
            title="Provenance"
            lead={<span className="font-serif text-[22px] text-ink">{data.title}</span>}
            picture={<DatasetMark id={datasetId} className="size-36 xl:size-44" />}
            facts={
              <span className="text-sm text-muted">
                {plural(data.total, "record")}, newest first
              </span>
            }
            back={back}
            actions={
              <Button look="primary" busy={verify.isPending} onClick={() => verify.mutate()}>
                Verify against the blockchain
              </Button>
            }
          />
          <div aria-live="polite">
            {verify.error && (
              <Section>
                <ErrorNotice error={verify.error} />
              </Section>
            )}
            {verify.data && <VerificationResult result={verify.data} />}
          </div>
          <Section title="Timeline" className="mt-10">
            <ol>
              {data.items.map((item) => (
                <li
                  key={item.id}
                  className="relative grid grid-cols-[5rem_minmax(0,1fr)] gap-6 pb-5 before:absolute before:top-20 before:bottom-0 before:left-10 before:w-px before:bg-field/60 last:before:hidden"
                >
                  <BlockTile block={item.blockNumber} />
                  <article className="rounded-card border border-line px-6 py-5">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      <h3 className="text-[22px]">{item.label}</h3>
                      <State>{item.state}</State>
                      <time className="ml-auto text-sm text-muted" dateTime={item.recordedAt}>
                        {formatDateTime(item.recordedAt)}
                      </time>
                    </div>
                    <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 text-sm empty:hidden">
                      {item.researcherPseudonym && (
                        <Detail title="Researcher">{item.researcherPseudonym}</Detail>
                      )}
                      {item.modelReference && (
                        <Detail title="Model">
                          <Hash value={item.modelReference} label="model fingerprint" />
                        </Detail>
                      )}
                      {item.transactionHash && (
                        <Detail title="Transaction">
                          <Hash value={item.transactionHash} label="transaction hash" />
                        </Detail>
                      )}
                      {item.resultHash && (
                        <Detail title="Result">
                          <Hash value={item.resultHash} label="result hash" />
                        </Detail>
                      )}
                    </dl>
                    {item.jobId && role === "Researcher" && (
                      <Link
                        href={`/jobs/${item.jobId}`}
                        className="mt-4 inline-block text-sm text-blue underline underline-offset-4"
                      >
                        Open the job
                      </Link>
                    )}
                  </article>
                </li>
              ))}
            </ol>
            <Pagination {...data} onChange={(page) => url.set({ page })} />
          </Section>
        </>
      )}
    </QueryView>
  );
}

function BlockTile({ block }: { block?: number | null }) {
  return block == null ? (
    <span className="grid size-20 place-items-center rounded-md border border-dashed border-field bg-white text-[13px] text-muted">
      No block
    </span>
  ) : (
    <span className="flex size-20 flex-col justify-between rounded-md bg-blue p-2.5 text-white">
      <span className="text-[13px]">Block</span>
      <span className="text-[22px] leading-none font-medium">{block}</span>
    </span>
  );
}

function Detail({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-muted">{title}</dt>
      <dd className="min-w-0">{children}</dd>
    </>
  );
}

function VerificationResult({ result }: { result: Verification }) {
  const isVerified = result.outcome === "Verified";
  const rows = [
    ["Fingerprint", result.computed.fingerprint, result.onChain.fingerprint],
    ["License reference", result.computed.licenseReference, result.onChain.licenseReference],
    ["Version", result.computed.versionNo, result.onChain.versionNo],
  ] as const;
  return (
    <div className="grid gap-4">
      <Notice tone={isVerified ? "good" : "bad"} title={result.outcome}>
        {isVerified
          ? "The platform's data gives exactly the values that are recorded on the blockchain."
          : "The platform's data does not match the blockchain. Administrators were notified."}
      </Notice>
      <Table
        label="Values compared"
        rows={[...rows]}
        rowKey={([name]) => name}
        empty=""
        columns={[
          { title: "Value", cell: ([name]) => name },
          { title: "Calculated now", cell: ([, computed]) => computed ?? NONE },
          { title: "On the blockchain", cell: ([, , onChain]) => onChain ?? NONE },
          {
            title: "Result",
            cell: ([, computed, onChain]) =>
              computed === onChain ? (
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-good">
                  <Icon name="check" className="size-4" />
                  Same
                </span>
              ) : (
                <span className="text-bad">Different</span>
              ),
          },
        ]}
      />
    </div>
  );
}
