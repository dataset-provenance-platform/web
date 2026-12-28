"use client";

import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Panel } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { State } from "@/components/ui/state";
import { RowTitle } from "@/components/ui/table";
import { useOwnNodes } from "@/features/datasets/queries";
import { useIncomingRequests, useModelQuestions } from "@/features/requests/queries";
import { plural } from "@/lib/format";

import type { Board } from "./dashboard";
import { LatestNews } from "./latest-news";
import { Breakdown, Headline, PanelLink, Shortlist } from "./parts";

export function OwnerDashboard({ board }: { board: Board }) {
  const waiting = useIncomingRequests({ page: 1, state: "Pending" });
  const questions = useModelQuestions();
  const nodes = useOwnNodes();
  const asked = questions.data?.items ?? [];
  const requests = board.requests.Pending ?? 0;
  const count = requests + (questions.data?.total ?? 0);
  return (
    <>
      <Headline
        title={
          count
            ? `${plural(count, "request")} ${count === 1 ? "waits" : "wait"} for your decision`
            : "No request waits for your decision"
        }
        lead="Your datasets stay on your node. You decide who may train on them."
        actions={
          <>
            {count > 0 && (
              <ButtonLink href={requests ? "/incoming?state=Pending" : "/incoming"} look="primary">
                Review requests
              </ButtonLink>
            )}
            <ButtonLink href="/datasets/new" look={count ? "plain" : "primary"}>
              Register a dataset
            </ButtonLink>
          </>
        }
      />
      <div className="grid gap-6 xl:grid-cols-12">
        <Panel
          title="Waiting for you"
          actions={<PanelLink href="/incoming">All requests</PanelLink>}
          className="xl:col-span-7"
        >
          <QueryView query={waiting}>
            {(data) => (
              <Shortlist
                rows={[...data.items, ...asked].slice(0, 4)}
                rowKey={(item) => item.id}
                empty="New access requests from researchers appear here."
              >
                {(item) => (
                  <RowTitle
                    href={`/incoming/${item.id}`}
                    datasetId={item.datasetId}
                    note={
                      item.state === "Pending"
                        ? `${item.researcherPseudonym} asks for ${plural(item.requestedDays, "day")}, ${item.trainingMode}`
                        : `${item.researcherPseudonym} asks to train a model of their own`
                    }
                  >
                    {item.datasetTitle}
                  </RowTitle>
                )}
              </Shortlist>
            )}
          </QueryView>
        </Panel>
        <Panel title="Your node" tone="soft" className="xl:col-span-5">
          <QueryView query={nodes}>
            {(owned) => (
              <Shortlist
                rows={owned}
                rowKey={(node) => node.id}
                empty="An Administrator has not registered a node for your pseudonym yet."
              >
                {(node) => (
                  <div className="flex items-center gap-4">
                    <span className="grid size-11 place-items-center rounded-md border border-line bg-white">
                      <Icon name="node" />
                    </span>
                    <span className="mr-auto font-serif text-[19px]">{node.name}</span>
                    <State>{node.state}</State>
                  </div>
                )}
              </Shortlist>
            )}
          </QueryView>
          <p className="mt-7 text-sm text-muted">
            The files are encrypted there, and training runs there. The platform holds only what you
            wrote about them.
          </p>
        </Panel>
        <Breakdown
          title="Datasets"
          counts={board.datasets}
          href="/datasets"
          empty="No datasets are registered yet."
          className="xl:col-span-6"
        />
        <Breakdown
          title="Requests"
          counts={board.requests}
          href="/incoming"
          empty="No requests yet."
          filter
          className="xl:col-span-6"
        />
        <LatestNews className="xl:col-span-12" />
      </div>
    </>
  );
}
