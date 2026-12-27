"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { Empty, Figures, PageHead, Section } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { State } from "@/components/ui/state";
import { api, unwrap } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { formatDateTime, formatNumber } from "@/lib/format";

type Component = components["schemas"]["ComponentStatus"];

/** The state of every part of the platform (FR-117). */
export function SystemStatus() {
  const status = useQuery({
    queryKey: ["status"],
    queryFn: () => unwrap(api.GET("/api/admin/status")),
    refetchInterval: 5_000,
  });
  return (
    <>
      <PageHead title="System status" lead="Checked again every few seconds." />
      <QueryView query={status}>
        {(data) => (
          <>
            <Section title="Services">
              <Components rows={data.components} />
            </Section>
            <Section title="Data-owner nodes">
              <Components rows={data.nodes} />
            </Section>
            <Section title="Blockchain transactions">
              <Figures
                items={(["Pending", "Failed"] as const).map((state) => [
                  state,
                  <Link
                    key={state}
                    href={`/admin/records?state=${state}`}
                    className="decoration-1 underline-offset-4 hover:underline"
                  >
                    {formatNumber(data.transactions[state] ?? 0)}
                  </Link>,
                ])}
              />
            </Section>
          </>
        )}
      </QueryView>
    </>
  );
}

function Components({ rows }: { rows: Component[] }) {
  if (rows.length === 0) return <Empty>No node is registered yet.</Empty>;
  return (
    <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
      {rows.map((row) => (
        <li key={row.name} className="flex flex-col rounded-card border border-line p-6">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-[22px]">{row.name}</h3>
            <State>{row.state}</State>
          </div>
          <dl className="mt-5 grid gap-2 text-sm empty:hidden">
            {Object.entries(row.details).map(([name, value]) => (
              <div key={name}>
                <dt className="text-[13px] text-muted">{detailLabels[name] ?? name}</dt>
                <dd className="break-all">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-auto pt-5 text-[13px] text-muted">
            Checked {formatDateTime(row.lastCheckedAt)}
          </p>
        </li>
      ))}
    </ul>
  );
}

const detailLabels: Record<string, string> = {
  chainId: "Chain ID",
  latestBlock: "Latest block",
  contractAddress: "Contract address",
  version: "Version",
  state: "State",
  dataset: "Dataset",
  error: "Error",
};
