"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { ButtonLink } from "@/components/ui/button";
import { PageHead } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { State } from "@/components/ui/state";
import { Pagination, RowTitle, Table } from "@/components/ui/table";
import { api, unwrap } from "@/lib/api/client";
import { formatDateTime } from "@/lib/format";
import { useUrlState } from "@/lib/use-url-state";

export function OwnDatasets() {
  const url = useUrlState();
  const list = useQuery({
    queryKey: ["datasets", "page", url.page],
    queryFn: () => unwrap(api.GET("/api/datasets", { params: { query: { page: url.page } } })),
    refetchInterval: 5_000,
  });
  return (
    <>
      <PageHead
        title="My datasets"
        lead="What you described for researchers. The files stay encrypted on your node."
        actions={
          <ButtonLink href="/datasets/new" look="primary">
            Register a dataset
          </ButtonLink>
        }
      />
      <QueryView query={list}>
        {(data) => (
          <>
            <Table
              label="My datasets"
              rows={data.items}
              rowKey={(row) => row.id}
              empty="You have not registered a dataset yet."
              columns={[
                {
                  title: "Title",
                  cell: (row) => (
                    <RowTitle
                      href={`/datasets/${row.id}`}
                      datasetId={row.id}
                      note={`Version ${row.versionNo}`}
                    >
                      {row.title}
                    </RowTitle>
                  ),
                },
                { title: "State", cell: (row) => <State>{row.state}</State> },
                {
                  title: "Pending requests",
                  cell: (row) =>
                    row.pendingRequests ? (
                      <Link
                        href="/incoming?state=Pending"
                        className="text-blue underline underline-offset-4"
                      >
                        {row.pendingRequests}
                      </Link>
                    ) : (
                      0
                    ),
                },
                { title: "Last change", cell: (row) => formatDateTime(row.updatedAt) },
              ]}
            />
            <Pagination {...data} onChange={(page) => url.set({ page })} />
          </>
        )}
      </QueryView>
    </>
  );
}
