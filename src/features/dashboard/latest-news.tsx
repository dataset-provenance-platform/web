"use client";

import { useQuery } from "@tanstack/react-query";

import { Panel } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { api, unwrap } from "@/lib/api/client";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";

import { PanelLink, Shortlist } from "./parts";

/** The newest notifications. */
export function LatestNews({ className }: { className?: string }) {
  const news = useQuery({
    queryKey: ["notifications", "page", 1],
    queryFn: () => unwrap(api.GET("/api/notifications", { params: { query: { page: 1 } } })),
    refetchInterval: 15_000,
  });
  return (
    <Panel
      title="Latest news"
      actions={<PanelLink href="/notifications">All</PanelLink>}
      className={className}
    >
      <QueryView query={news}>
        {(data) => (
          <Shortlist
            rows={data.items.slice(0, 4)}
            rowKey={(item) => item.id}
            empty="Nothing has happened yet."
          >
            {(item) => (
              <div className="flex gap-3 text-sm">
                <span
                  aria-hidden
                  className={cn(
                    "mt-1.5 size-2 shrink-0 rounded-[2px]",
                    item.readAt ? "bg-line" : "bg-blue",
                  )}
                />
                <p className="min-w-0 break-words">
                  {item.message}
                  <span className="block text-[13px] text-muted">
                    {formatDateTime(item.createdAt)}
                  </span>
                </p>
              </div>
            )}
          </Shortlist>
        )}
      </QueryView>
    </Panel>
  );
}
