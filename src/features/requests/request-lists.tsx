"use client";

import type { UseQueryResult } from "@tanstack/react-query";

import { ButtonLink } from "@/components/ui/button";
import { StateTabs } from "@/components/ui/filter";
import { PageHead } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { State } from "@/components/ui/state";
import { Pagination, RowTitle, Table } from "@/components/ui/table";
import type { OwnerRequest, RequestState, ResearcherRequest } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { useUrlState } from "@/lib/use-url-state";

import { REQUEST_STATES, useIncomingRequests, useOwnRequests } from "./queries";

function useListQuery() {
  const url = useUrlState();
  return { url, query: { page: url.page, state: url.get("state") as RequestState | undefined } };
}

/** Requests for the owner's datasets (FR-057). */
export function IncomingRequests() {
  const { url, query } = useListQuery();
  return (
    <>
      <PageHead
        title="Incoming requests"
        lead="Researchers are shown by pseudonym. You decide, and each decision is recorded on the blockchain."
      />
      <RequestList
        requests={useIncomingRequests(query)}
        url={url}
        page="/incoming"
        person={{ title: "Researcher", cell: (row) => row.researcherPseudonym }}
        empty="No requests here."
      />
    </>
  );
}

/** The researcher's own requests (FR-056). */
export function OwnRequests() {
  const { url, query } = useListQuery();
  return (
    <>
      <PageHead
        title="My requests"
        lead="What you asked to train on, and what the owners decided."
        actions={<ButtonLink href="/catalog">Find a dataset</ButtonLink>}
      />
      <RequestList
        requests={useOwnRequests(query)}
        url={url}
        page="/requests"
        person={{ title: "Owner", cell: (row) => row.ownerPseudonym }}
        empty="No requests here. Open a dataset in the catalog to ask for access."
      />
    </>
  );
}

type RequestListProps<Row> = {
  requests: UseQueryResult<{ items: Row[]; page: number; pageSize?: number; total: number }, Error>;
  url: ReturnType<typeof useUrlState>;
  page: string;
  person: { title: string; cell: (row: Row) => string };
  empty: string;
};

function RequestList<Row extends OwnerRequest | ResearcherRequest>({
  requests,
  url,
  page,
  person,
  empty,
}: RequestListProps<Row>) {
  return (
    <>
      <StateTabs
        states={[...REQUEST_STATES]}
        value={url.get("state")}
        onChange={(state) => url.set({ state })}
      />
      <QueryView query={requests}>
        {(data) => (
          <>
            <Table
              label="Access requests"
              rows={data.items}
              rowKey={(row) => row.id}
              empty={empty}
              columns={[
                {
                  title: "Dataset",
                  cell: (row) => (
                    <RowTitle
                      href={`${page}/${row.id}`}
                      datasetId={row.datasetId}
                      note={row.category}
                    >
                      {row.datasetTitle}
                    </RowTitle>
                  ),
                },
                person,
                { title: "Mode", wide: true, cell: (row) => row.trainingMode },
                { title: "State", cell: (row) => <State>{row.state}</State> },
                { title: "Submitted", cell: (row) => formatDate(row.submittedAt) },
                { title: "Expires", cell: (row) => formatDate(row.expiresAt) },
              ]}
            />
            <Pagination {...data} onChange={(number) => url.set({ page: number })} />
          </>
        )}
      </QueryView>
    </>
  );
}
