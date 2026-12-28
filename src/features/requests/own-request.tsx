"use client";

import { useQueryClient } from "@tanstack/react-query";

import { Button, ButtonLink } from "@/components/ui/button";
import { Confirm } from "@/components/ui/dialog";
import { Panel } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { LicenseDetails } from "@/features/catalog/license";
import { OwnRequestModels } from "@/features/models/request-models";
import { api, unwrap } from "@/lib/api/client";
import type { ResearcherRequest } from "@/lib/api/types";

import { useOwnRequest } from "./queries";
import { RequestFacts, RequestHead } from "./request-facts";

export function OwnRequest({ id }: { id: string }) {
  const request = useOwnRequest(id);
  return (
    <QueryView query={request}>
      {(data) => (
        <>
          <RequestHead
            request={data}
            back={{ href: "/requests", label: "My requests" }}
            actions={
              <>
                {data.canStartJob && (
                  <ButtonLink href={`/jobs/new?request=${data.id}`} look="primary">
                    Create training job
                  </ButtonLink>
                )}
                <ButtonLink href={`/catalog/${data.datasetId}`}>Dataset</ButtonLink>
                {data.state === "Pending" && <WithdrawRequest request={data} />}
              </>
            }
          />
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_23rem]">
            <div className="grid gap-6">
              <OwnRequestModels request={data} />
              <RequestFacts request={data} person={["Owner", data.ownerPseudonym]} />
            </div>
            <Panel title="Accepted license">
              <LicenseDetails license={data.license} />
            </Panel>
          </div>
        </>
      )}
    </QueryView>
  );
}

function WithdrawRequest({ request }: { request: ResearcherRequest }) {
  const client = useQueryClient();
  return (
    <Confirm
      trigger={<Button>Withdraw</Button>}
      title="Withdraw this request?"
      confirmLabel="Withdraw request"
      onConfirm={async () => {
        await unwrap(
          api.POST("/api/requests/mine/{request_id}/withdraw", {
            params: { path: { request_id: request.id } },
          }),
        );
        await client.invalidateQueries({ queryKey: ["requests"] });
        await client.invalidateQueries({ queryKey: ["catalog"] });
      }}
    >
      Your request for <strong className="text-ink">{request.datasetTitle}</strong> will not be
      decided. You can send a new one later.
    </Confirm>
  );
}
