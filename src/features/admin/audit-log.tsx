"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { FormEvent } from "react";

import { Button, DownloadLink } from "@/components/ui/button";
import { DateFilter, FilterBar, filterInput, FilterSelect } from "@/components/ui/filter";
import { PageHead } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { State } from "@/components/ui/state";
import { Pagination, Table } from "@/components/ui/table";
import { api, unwrap } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { formatDateTime, NONE } from "@/lib/format";
import { useUrlState } from "@/lib/use-url-state";

/** "job-refused" is stored; "Job refused" is shown. */
const actionLabel = (action: string) =>
  action.charAt(0).toUpperCase() + action.slice(1).replaceAll("-", " ");

/** The append-only audit log, filtered and exported (FR-116). */
export function AuditLog() {
  const url = useUrlState();
  const filters = {
    dateFrom: url.get("from"),
    dateTo: url.get("to"),
    actor: url.get("actor"),
    action: url.get("action") as components["schemas"]["Action"] | undefined,
  };
  const query = { ...filters, page: url.page };
  const entries = useQuery({
    queryKey: ["audit", query],
    queryFn: () => unwrap(api.GET("/api/admin/audit", { params: { query } })),
    placeholderData: keepPreviousData,
  });
  const actions = useQuery({
    queryKey: ["audit", "actions"],
    queryFn: () => unwrap(api.GET("/api/admin/audit/actions")),
    staleTime: Infinity,
  });
  const exportQuery = new URLSearchParams(
    Object.entries(filters).filter((entry): entry is [string, string] => Boolean(entry[1])),
  );
  const findActor = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    url.set({ actor: String(new FormData(event.currentTarget).get("actor")).trim() });
  };
  return (
    <>
      <PageHead
        title="Audit log"
        lead="Entries cannot be changed or deleted."
        actions={
          <DownloadLink href={`/api/admin/audit/export?${exportQuery}`}>Export as CSV</DownloadLink>
        }
      />
      <FilterBar className="grid-cols-2 2xl:grid-cols-[11rem_11rem_16rem_minmax(0,1fr)]">
        <DateFilter label="From" value={filters.dateFrom} onChange={(from) => url.set({ from })} />
        <DateFilter label="To" value={filters.dateTo} onChange={(to) => url.set({ to })} />
        <FilterSelect
          label="Action"
          value={filters.action}
          options={(actions.data ?? []).map((value) => ({ value, label: actionLabel(value) }))}
          onChange={(action) => url.set({ action })}
        />
        <form onSubmit={findActor} key={filters.actor} className="flex items-end gap-3">
          <label className="min-w-0 flex-1 text-sm text-muted">
            Actor&apos;s pseudonym
            <input
              name="actor"
              maxLength={20}
              defaultValue={filters.actor}
              className={`${filterInput} mt-1.5 text-[15px] text-ink`}
            />
          </label>
          <Button type="submit">Find</Button>
        </form>
      </FilterBar>
      <QueryView query={entries}>
        {(data) => (
          <>
            <Table
              label="Audit log"
              rows={data.items}
              rowKey={(row) => row.id}
              empty="No entries meet these filters."
              columns={[
                {
                  title: "Time",
                  cell: (row) => (
                    <span className="xl:whitespace-nowrap">{formatDateTime(row.occurredAt)}</span>
                  ),
                },
                {
                  title: "Action and actor",
                  cell: (row) => (
                    <>
                      <span className="font-serif text-[18px] leading-snug">
                        {actionLabel(row.action)}
                      </span>
                      <span className="block text-[13px] text-muted">
                        {row.actorPseudonym ?? NONE}
                      </span>
                    </>
                  ),
                },
                { title: "Outcome", cell: (row) => <State>{row.outcome}</State> },
                {
                  title: "Target and reason",
                  cell: (row) => (
                    <>
                      <span className="text-[13px] text-muted">{row.target ?? NONE}</span>
                      {row.reason && <span className="block">{row.reason}</span>}
                    </>
                  ),
                },
                {
                  title: "Source IP",
                  cell: (row) => <span className="whitespace-nowrap">{row.sourceIp ?? NONE}</span>,
                },
                {
                  title: "Reference",
                  wide: true,
                  cell: (row) => (
                    <span className="text-[13px] text-muted">{row.correlationId}</span>
                  ),
                },
              ]}
            />
            <Pagination {...data} onChange={(page) => url.set({ page })} />
          </>
        )}
      </QueryView>
    </>
  );
}
