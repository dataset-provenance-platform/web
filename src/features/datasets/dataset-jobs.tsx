"use client";

import { useQuery } from "@tanstack/react-query";

import { PageHead } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { State } from "@/components/ui/state";
import { Pagination, RowTitle, Table } from "@/components/ui/table";
import { api, unwrap } from "@/lib/api/client";
import { formatDateTime } from "@/lib/format";
import { useUrlState } from "@/lib/use-url-state";

/** Jobs that ran on the owner's datasets (FR-085). */
export function DatasetJobs({ datasetId }: { datasetId?: string }) {
  const url = useUrlState();
  const query = { page: url.page, dataset_id: datasetId };
  const jobs = useQuery({
    queryKey: ["jobs", "on-datasets", query],
    queryFn: () => unwrap(api.GET("/api/jobs/on-datasets", { params: { query } })),
    refetchInterval: 5_000,
  });
  return (
    <QueryView query={jobs}>
      {(data) => (
        <>
          <Table
            label="Training jobs on my datasets"
            rows={data.items}
            rowKey={(row) => `${row.id}-${row.datasetId}`}
            empty="No model has been trained on this data yet."
            columns={[
              ...(datasetId
                ? [
                    {
                      title: "Job",
                      cell: (row: (typeof data.items)[number]) => row.id.slice(0, 8),
                    },
                  ]
                : [
                    {
                      title: "Dataset",
                      cell: (row: (typeof data.items)[number]) => (
                        <RowTitle
                          href={`/datasets/${row.datasetId}`}
                          datasetId={row.datasetId}
                          note={`Job ${row.id.slice(0, 8)}`}
                        >
                          {row.datasetTitle}
                        </RowTitle>
                      ),
                    },
                  ]),
              { title: "Researcher", cell: (row) => row.researcherPseudonym },
              { title: "Model", cell: (row) => row.ownModel?.name ?? "Installed" },
              { title: "Mode", wide: true, cell: (row) => row.mode },
              { title: "State", cell: (row) => <State>{row.state}</State> },
              { title: "Started", cell: (row) => formatDateTime(row.startedAt) },
              { title: "Ended", cell: (row) => formatDateTime(row.endedAt) },
            ]}
          />
          <Pagination {...data} onChange={(page) => url.set({ page })} />
        </>
      )}
    </QueryView>
  );
}

export function AllDatasetJobs() {
  return (
    <>
      <PageHead
        title="Training on my data"
        lead="Every job that used one of your datasets. The data itself did not leave your node."
      />
      <DatasetJobs />
    </>
  );
}
