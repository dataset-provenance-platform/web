"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { DateFilter, FilterBar, FilterSelect } from "@/components/ui/filter";
import { Hash } from "@/components/ui/hash";
import { Notice, PageHead, Section } from "@/components/ui/page";
import { ErrorNotice, QueryView } from "@/components/ui/query-view";
import { State } from "@/components/ui/state";
import { Pagination, RowTitle, Table } from "@/components/ui/table";
import { api, unwrap } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { formatDateTime, formatNumber, NONE, plural } from "@/lib/format";
import { useUrlState } from "@/lib/use-url-state";

type ChainEvent = components["schemas"]["ChainEvent"];
type RecordState = components["schemas"]["ChainState"];

const EVENTS: { value: ChainEvent; label: string }[] = [
  { value: "registerDataset", label: "Dataset registered" },
  { value: "recordVersion", label: "New dataset version" },
  { value: "setDatasetStatus", label: "Dataset status" },
  { value: "recordDecision", label: "Access decision" },
  { value: "recordJobEvent", label: "Training job" },
];
const STATES: RecordState[] = ["Pending", "Confirmed", "Failed"];

/** All blockchain records, with sending a failed one again (FR-070, FR-075). */
export function BlockchainRecords() {
  const client = useQueryClient();
  const url = useUrlState();
  const query = {
    page: url.page,
    event: url.get("event") as ChainEvent | undefined,
    state: url.get("state") as RecordState | undefined,
    dateFrom: url.get("from"),
    dateTo: url.get("to"),
  };
  const records = useQuery({
    queryKey: ["records", query],
    queryFn: () => unwrap(api.GET("/api/admin/blockchain-records", { params: { query } })),
    refetchInterval: 5_000,
  });
  const retry = useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.POST("/api/admin/blockchain-records/{record_id}/retry", {
          params: { path: { record_id: id } },
        }),
      ),
    onSettled: () => client.invalidateQueries({ queryKey: ["records"] }),
  });
  const compare = useMutation({
    mutationFn: () => unwrap(api.POST("/api/admin/blockchain-check")),
  });
  return (
    <>
      <PageHead
        title="Blockchain records"
        lead="Every registration, decision and training job, in the order it was written."
        actions={
          <Button busy={compare.isPending} onClick={() => compare.mutate()}>
            Compare with the blockchain
          </Button>
        }
      />
      <div aria-live="polite">
        {(compare.error ?? retry.error) && (
          <Section>
            <ErrorNotice error={(compare.error ?? retry.error)!} />
          </Section>
        )}
        {compare.data && <Comparison result={compare.data} />}
      </div>
      <FilterBar className="grid-cols-2 xl:grid-cols-4">
        <FilterSelect
          label="Event"
          value={query.event}
          options={EVENTS}
          onChange={(event) => url.set({ event })}
        />
        <FilterSelect
          label="State"
          value={query.state}
          options={STATES.map((value) => ({ value, label: value }))}
          onChange={(state) => url.set({ state })}
        />
        <DateFilter label="From" value={query.dateFrom} onChange={(from) => url.set({ from })} />
        <DateFilter label="To" value={query.dateTo} onChange={(to) => url.set({ to })} />
      </FilterBar>
      <QueryView query={records}>
        {(data) => (
          <>
            <Table
              label="Blockchain records"
              rows={data.items}
              rowKey={(row) => row.id}
              empty="No records here."
              columns={[
                {
                  title: "Event",
                  cell: (row) => (
                    <RowTitle
                      href={`/provenance/${row.datasetId}`}
                      datasetId={row.datasetId}
                      note={`Record ${row.sequence}`}
                    >
                      {row.label}
                    </RowTitle>
                  ),
                },
                {
                  title: "State",
                  cell: (row) => (
                    <div className="grid justify-items-start gap-1.5">
                      <State>{row.state}</State>
                      {row.failureReason && (
                        <span className="text-sm text-bad">{row.failureReason}</span>
                      )}
                      {row.state === "Failed" && (
                        <Button
                          small
                          aria-label={`Send record ${row.sequence} again`}
                          busy={retry.isPending && retry.variables === row.id}
                          onClick={() => retry.mutate(row.id)}
                        >
                          Send again
                        </Button>
                      )}
                    </div>
                  ),
                },
                { title: "Retries", numeric: true, wide: true, cell: (row) => row.retryCount },
                {
                  title: "Transaction",
                  cell: (row) =>
                    row.transactionHash ? (
                      <Hash value={row.transactionHash} label="transaction hash" short />
                    ) : (
                      NONE
                    ),
                },
                { title: "Block", numeric: true, cell: (row) => row.blockNumber ?? NONE },
                {
                  title: "Gas",
                  numeric: true,
                  wide: true,
                  cell: (row) => formatNumber(row.gasUsed),
                },
                { title: "Created", cell: (row) => formatDateTime(row.createdAt) },
              ]}
            />
            <Pagination {...data} onChange={(page) => url.set({ page })} />
          </>
        )}
      </QueryView>
    </>
  );
}

function Comparison({ result }: { result: components["schemas"]["ChainCheck"] }) {
  return (
    <Section>
      <Notice
        tone={result.consistent ? "good" : "bad"}
        title={
          result.consistent
            ? "The platform and the blockchain agree"
            : "The platform and the blockchain differ"
        }
      >
        {plural(result.confirmedRecords, "confirmed record")} here,{" "}
        {plural(result.transactionsOnChain, "transaction")} on the blockchain.
        {[
          ["Missing on the blockchain", result.missingOnChain] as const,
          ["Not known to the platform", result.unknownToPlatform] as const,
        ].map(
          ([title, hashes]) =>
            hashes.length > 0 && (
              <div key={title} className="mt-3">
                <p className="font-medium">{title}</p>
                <ul className="text-sm break-all">
                  {hashes.map((hash) => (
                    <li key={hash}>{hash}</li>
                  ))}
                </ul>
              </div>
            ),
        )}
      </Notice>
    </Section>
  );
}
