import type { ReactNode } from "react";

import { ChainState } from "@/components/ui/chain-state";
import { Facts, PageHead, Panel, Prose } from "@/components/ui/page";
import { State } from "@/components/ui/state";
import { DatasetMark } from "@/components/ui/tiles";
import type { OwnerRequest, ResearcherRequest } from "@/lib/api/types";
import { formatDateTime, plural } from "@/lib/format";

type RequestHeadProps = {
  request: OwnerRequest | ResearcherRequest;
  back: { href: string; label: string };
  actions: ReactNode;
};

export function RequestHead({ request, back, actions }: RequestHeadProps) {
  return (
    <PageHead
      title="Access request"
      lead={<span className="font-serif text-[22px] text-ink">{request.datasetTitle}</span>}
      back={back}
      picture={<DatasetMark id={request.datasetId} className="size-36 xl:size-44" />}
      facts={
        <>
          <State>{request.state}</State>
          <span className="text-sm text-muted">Sent {formatDateTime(request.submittedAt)}</span>
        </>
      }
      actions={actions}
    />
  );
}

/** What both sides see of a request. The other side appears by pseudonym only (UI-6). */
export function RequestFacts({
  request,
  person,
}: {
  request: OwnerRequest | ResearcherRequest;
  person: [string, string];
}) {
  return (
    <div className="grid gap-6">
      <Panel title="Intended use">
        <Prose>{request.intendedUse}</Prose>
        <p className="mt-6 text-sm text-muted">{request.category}</p>
      </Panel>
      {request.decidedAt && (
        <Panel title="Decision" tone="soft">
          {request.decisionReason && <Prose className="mb-6">{request.decisionReason}</Prose>}
          <Facts
            items={[
              ["Decided", formatDateTime(request.decidedAt)],
              ...(request.approvedDays
                ? ([
                    ["Days approved", plural(request.approvedDays, "day")],
                    ["Access ends", formatDateTime(request.expiresAt)],
                  ] as [string, string][])
                : []),
              ...(request.chain
                ? ([["Blockchain", <ChainState key="c" chain={request.chain} />]] as [
                    string,
                    ReactNode,
                  ][])
                : []),
            ]}
          />
        </Panel>
      )}
      <Panel title="Details">
        <Facts
          items={[
            person,
            ["Dataset version", request.datasetVersionNo],
            ["Training mode", request.trainingMode],
            ["Days requested", plural(request.requestedDays, "day")],
            ["License accepted", formatDateTime(request.licenseAcceptedAt)],
          ]}
        />
      </Panel>
    </div>
  );
}
