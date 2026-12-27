"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Empty, PageHead, Section } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { Pagination } from "@/components/ui/table";
import { api, unwrap } from "@/lib/api/client";
import type { Role } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime } from "@/lib/format";
import { useUrlState } from "@/lib/use-url-state";

import { useSession } from "./session";

/** The page that a notification is about, when the role has one. */
function target(role: Role, type?: string | null, id?: string | null): string | undefined {
  if (!type || !id) return undefined;
  const pages: Record<Role, Record<string, string>> = {
    "Dataset Owner": { dataset: `/datasets/${id}`, request: `/incoming/${id}` },
    Researcher: { dataset: `/catalog/${id}`, request: `/requests/${id}`, job: `/jobs/${id}` },
    Administrator: {
      dataset: `/provenance/${id}?from=notifications`,
      "blockchain-record": "/admin/records?state=Failed",
    },
  };
  return pages[role][type];
}

/** The list is sorted by time, so the notifications of one day stand together. */
function byDay<Item extends { createdAt: string }>(items: Item[]): [string, Item[]][] {
  const days = new Map<string, Item[]>();
  for (const item of items) {
    const day = formatDate(item.createdAt);
    days.set(day, [...(days.get(day) ?? []), item]);
  }
  return [...days];
}

export function Notifications() {
  const { role } = useSession();
  const url = useUrlState();
  const client = useQueryClient();
  const list = useQuery({
    queryKey: ["notifications", "page", url.page],
    queryFn: () => unwrap(api.GET("/api/notifications", { params: { query: { page: url.page } } })),
    refetchInterval: 15_000,
  });
  const refresh = () => client.invalidateQueries({ queryKey: ["notifications"] });
  const read = useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.POST("/api/notifications/{notification_id}/read", {
          params: { path: { notification_id: id } },
        }),
      ),
    onSuccess: refresh,
  });
  const readAll = useMutation({
    mutationFn: () => unwrap(api.POST("/api/notifications/read-all")),
    onSuccess: refresh,
  });

  return (
    <>
      <PageHead
        title="Notifications"
        actions={
          <Button
            busy={readAll.isPending}
            disabled={!list.data?.unread}
            onClick={() => readAll.mutate()}
          >
            Mark all as read
          </Button>
        }
      />
      <QueryView query={list}>
        {(data) =>
          data.items.length === 0 ? (
            <Empty>You have no notifications.</Empty>
          ) : (
            <>
              {byDay(data.items).map(([day, items]) => (
                <Section key={day} title={day}>
                  <ul className="overflow-hidden rounded-card border border-line">
                    {items.map((item) => {
                      const href = target(role, item.relatedType, item.relatedId);
                      const unread = !item.readAt;
                      return (
                        <li
                          key={item.id}
                          className={cn(
                            "flex items-start gap-4 border-b border-line px-6 py-5 last:border-b-0",
                            unread && "bg-pale",
                          )}
                        >
                          <span
                            aria-hidden
                            className={cn(
                              "mt-1.5 size-2.5 shrink-0 rounded-[2px]",
                              unread ? "bg-blue" : "border border-field",
                            )}
                          />
                          <div className="min-w-0 flex-1 break-words">
                            {href ? (
                              <Link
                                href={href}
                                onClick={() => unread && read.mutate(item.id)}
                                className="decoration-1 underline-offset-4 hover:underline"
                              >
                                {item.message}
                              </Link>
                            ) : (
                              item.message
                            )}
                            <span className="mt-1 block text-[13px] text-muted">
                              {unread && <span className="mr-2 font-medium text-blue">New</span>}
                              {formatDateTime(item.createdAt)}
                            </span>
                          </div>
                          {unread && (
                            <Button small onClick={() => read.mutate(item.id)}>
                              Mark as read
                            </Button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </Section>
              ))}
              <Pagination {...data} onChange={(page) => url.set({ page })} />
            </>
          )
        }
      </QueryView>
    </>
  );
}
