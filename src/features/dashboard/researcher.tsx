"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { ButtonLink } from "@/components/ui/button";
import { Panel } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { State } from "@/components/ui/state";
import { RowTitle } from "@/components/ui/table";
import { ModelMark } from "@/components/ui/tiles";
import { useJobs, useUsableRequests } from "@/features/jobs/queries";
import { useModels } from "@/features/models/queries";
import { api, unwrap } from "@/lib/api/client";
import { formatDate, formatNumber, plural } from "@/lib/format";

import type { Board } from "./dashboard";
import { LatestNews } from "./latest-news";
import { Breakdown, Headline, PanelLink, Shortlist } from "./parts";

function headline({ jobs, requests }: Board): string {
  const running = (jobs.Running ?? 0) + (jobs.Queued ?? 0);
  if (running) return `${plural(running, "job")} ${running === 1 ? "is" : "are"} in training`;
  const approved = requests.Approved ?? 0;
  if (approved) return `${plural(approved, "approval")} ready for training`;
  const pending = requests.Pending ?? 0;
  if (pending) return `${plural(pending, "request")} with the owners`;
  return "Find data for your next model";
}

function OwnModels() {
  const models = useModels();
  return (
    <Panel
      title="My models"
      tone="pale"
      actions={<PanelLink href="/models">All models</PanelLink>}
      className="xl:col-span-4"
    >
      <QueryView query={models}>
        {(data) => (
          <Shortlist
            rows={data.slice(0, 3)}
            rowKey={(item) => item.id}
            empty={
              <>
                The installed models are not enough?{" "}
                <Link href="/models/new" className="text-blue underline underline-offset-4">
                  Design your own
                </Link>
                .
              </>
            }
          >
            {(item) => (
              <div className="flex items-center gap-4">
                <ModelMark fingerprint={item.fingerprint} className="size-11" />
                <RowTitle
                  href={`/models/${item.id}`}
                  note={`${formatNumber(item.learnedNumbers)} learned numbers`}
                >
                  {item.name}
                </RowTitle>
              </div>
            )}
          </Shortlist>
        )}
      </QueryView>
    </Panel>
  );
}

export function ResearcherDashboard({ board }: { board: Board }) {
  const usable = useUsableRequests();
  const jobs = useJobs({ page: 1 });
  const newest = useQuery({
    queryKey: ["catalog", { sort: "newest", page: 1 }],
    queryFn: () =>
      unwrap(api.GET("/api/catalog", { params: { query: { sort: "newest", page: 1 } } })),
  });
  return (
    <>
      <Headline
        title={headline(board)}
        lead="Ask for access, and train without receiving the data."
        actions={
          <>
            <ButtonLink href="/catalog" look="primary">
              Search the catalog
            </ButtonLink>
            <ButtonLink href="/jobs/new">New job</ButtonLink>
          </>
        }
      />
      <div className="grid gap-6 xl:grid-cols-12">
        <Panel
          title="Ready to train"
          actions={<PanelLink href="/requests?state=Approved">Approvals</PanelLink>}
          className="xl:col-span-6"
        >
          <QueryView query={usable}>
            {(data) => (
              <Shortlist
                rows={data.slice(0, 4)}
                rowKey={(item) => item.id}
                empty="Datasets that an owner approved for you appear here."
              >
                {(item) => (
                  <RowTitle
                    href={`/jobs/new?request=${item.id}`}
                    datasetId={item.datasetId}
                    note={`${item.trainingMode}, until ${formatDate(item.expiresAt)}`}
                  >
                    {item.datasetTitle}
                  </RowTitle>
                )}
              </Shortlist>
            )}
          </QueryView>
        </Panel>
        <Panel
          title="Latest jobs"
          actions={<PanelLink href="/jobs">All jobs</PanelLink>}
          className="xl:col-span-6"
        >
          <QueryView query={jobs}>
            {(data) => (
              <Shortlist
                rows={data.items.slice(0, 4)}
                rowKey={(item) => item.id}
                empty="Your training jobs appear here."
              >
                {(item) => (
                  <div className="flex items-center justify-between gap-4">
                    <RowTitle
                      href={`/jobs/${item.id}`}
                      note={`${item.mode}, ${item.progress} of ${item.progressTotal}`}
                    >
                      {item.datasetTitles.length > 1
                        ? `${item.datasetTitles[0]} and ${item.datasetTitles.length - 1} more`
                        : item.datasetTitles[0]}
                    </RowTitle>
                    <State>{item.state}</State>
                  </div>
                )}
              </Shortlist>
            )}
          </QueryView>
        </Panel>
        <Breakdown
          title="Requests"
          counts={board.requests}
          href="/requests"
          empty="No requests yet."
          filter
          className="xl:col-span-4"
        />
        <Breakdown
          title="Jobs"
          counts={board.jobs}
          href="/jobs"
          empty="No training jobs yet."
          filter
          className="xl:col-span-4"
        />
        <Panel title="New in the catalog" tone="soft" className="xl:col-span-4">
          <QueryView query={newest}>
            {(data) => (
              <Shortlist
                rows={data.items.slice(0, 3)}
                rowKey={(item) => item.id}
                empty="No datasets are registered yet."
              >
                {(item) => (
                  <RowTitle
                    href={`/catalog/${item.id}`}
                    datasetId={item.id}
                    note={`${formatNumber(item.exampleCount)} examples`}
                  >
                    {item.title}
                  </RowTitle>
                )}
              </Shortlist>
            )}
          </QueryView>
        </Panel>
        <OwnModels />
        <LatestNews className="xl:col-span-8" />
      </div>
    </>
  );
}
