"use client";

import { useQuery } from "@tanstack/react-query";

import { ButtonLink } from "@/components/ui/button";
import { Panel } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { stateFill } from "@/components/ui/state";
import { api, unwrap } from "@/lib/api/client";
import { cn } from "@/lib/cn";
import { formatNumber, plural } from "@/lib/format";

import type { Board } from "./dashboard";
import { Breakdown, Headline, PanelLink } from "./parts";

function headline({ transactions }: Board): string {
  const failed = transactions.Failed ?? 0;
  if (failed) return `${plural(failed, "record")} could not be written to the blockchain`;
  const pending = transactions.Pending ?? 0;
  if (pending) return `${plural(pending, "record")} on the way to the blockchain`;
  return "Every record is on the blockchain";
}

export function AdministratorDashboard({ board }: { board: Board }) {
  const status = useQuery({
    queryKey: ["status"],
    queryFn: () => unwrap(api.GET("/api/admin/status")),
    refetchInterval: 5_000,
  });
  const roles = Object.entries(board.users);
  return (
    <>
      <Headline
        title={headline(board)}
        lead="Accounts, nodes and records of the platform."
        actions={
          <>
            <ButtonLink href="/admin/records" look="primary">
              Open the records
            </ButtonLink>
            <ButtonLink href="/admin/audit">Audit log</ButtonLink>
          </>
        }
      />
      <div className="grid gap-6 xl:grid-cols-12">
        <Panel
          title="Services and nodes"
          actions={<PanelLink href="/admin/status">System status</PanelLink>}
          className="xl:col-span-8"
        >
          <QueryView query={status}>
            {(data) => (
              <ul className="grid gap-3 sm:grid-cols-2">
                {[...data.components, ...data.nodes].map((item) => (
                  <li
                    key={item.name}
                    className="flex items-center gap-3 rounded-full border border-line px-4 py-2.5 text-sm"
                  >
                    <span
                      aria-hidden
                      className={cn("size-2 shrink-0 rounded-full", stateFill(item.state))}
                    />
                    <span className="mr-auto truncate">{item.name}</span>
                    <span className="text-[13px] text-muted">{item.state}</span>
                  </li>
                ))}
              </ul>
            )}
          </QueryView>
        </Panel>
        <Panel
          title="Accounts"
          tone="soft"
          actions={<PanelLink href="/admin/users">Open</PanelLink>}
          className="xl:col-span-4"
        >
          <dl className="grid gap-5">
            {roles.map(([role, count]) => (
              <div key={role} className="flex items-end justify-between gap-4">
                <dt className="text-sm text-muted">{role}</dt>
                <dd className="font-serif text-[40px] leading-none">{formatNumber(count)}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        <Breakdown
          title="Blockchain records"
          counts={board.transactions}
          href="/admin/records"
          empty="No records yet."
          filter
          className="xl:col-span-6"
        />
        <Breakdown
          title="Datasets"
          counts={board.datasets}
          href="/catalog"
          empty="No datasets are registered yet."
          className="xl:col-span-6"
        />
        <Breakdown
          title="Access requests"
          counts={board.requests}
          href="/admin/evaluation"
          empty="No requests yet."
          className="xl:col-span-6"
        />
        <Breakdown
          title="Training jobs"
          counts={board.jobs}
          href="/admin/evaluation"
          empty="No training jobs yet."
          className="xl:col-span-6"
        />
      </div>
    </>
  );
}
