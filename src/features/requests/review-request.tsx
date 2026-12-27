"use client";

import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { Button, ButtonLink } from "@/components/ui/button";
import { FormDialog } from "@/components/ui/dialog";
import { Form, TextArea, TextField } from "@/components/ui/form";
import { Panel } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { api, unwrap } from "@/lib/api/client";
import type { OwnerRequest } from "@/lib/api/types";
import { sharedReason, wholeNumber } from "@/lib/rules";

import { useIncomingRequest } from "./queries";
import { RequestFacts, RequestHead } from "./request-facts";

/** The owner's review and decision (FR-058 to FR-065). */
export function ReviewRequest({ id }: { id: string }) {
  const request = useIncomingRequest(id);
  return (
    <QueryView query={request}>
      {(data) => (
        <>
          <RequestHead
            request={data}
            back={{ href: "/incoming", label: "Incoming requests" }}
            actions={
              <>
                <ButtonLink href={`/datasets/${data.datasetId}`}>Dataset</ButtonLink>
                {data.canRevoke && <Revoke request={data} />}
              </>
            }
          />
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_23rem]">
            <RequestFacts request={data} person={["Researcher", data.researcherPseudonym]} />
            <div className="grid gap-6 max-xl:order-first xl:sticky xl:top-24">
              {data.state === "Pending" && (
                <Panel
                  title="Your decision"
                  lead="It is recorded on the blockchain and the researcher is told."
                  className="border-ink"
                >
                  <Approve request={data} />
                  <div className="mt-6 flex items-center justify-between gap-4 border-t border-line pt-5 text-sm text-muted">
                    Or refuse with a reason
                    <Reject request={data} />
                  </div>
                </Panel>
              )}
              <Panel title="Accepted license" tone="soft">
                <p className="font-serif text-[19px] leading-snug">{data.acceptedLicense}</p>
              </Panel>
            </div>
          </div>
        </>
      )}
    </QueryView>
  );
}

function useDecision(id: string) {
  const client = useQueryClient();
  const path = { request_id: id };
  const refresh = () => client.invalidateQueries({ queryKey: ["requests"] });
  return {
    approve: async (approvedDays: number) => {
      await unwrap(
        api.POST("/api/requests/incoming/{request_id}/decision", {
          params: { path },
          body: { decision: "Approve", approvedDays },
        }),
      );
      await refresh();
    },
    reject: async (reason: string) => {
      await unwrap(
        api.POST("/api/requests/incoming/{request_id}/decision", {
          params: { path },
          body: { decision: "Reject", reason },
        }),
      );
      await refresh();
    },
    revoke: async (reason: string) => {
      await unwrap(
        api.POST("/api/requests/incoming/{request_id}/revoke", {
          params: { path },
          body: { reason },
        }),
      );
      await refresh();
    },
  };
}

function Approve({ request }: { request: OwnerRequest }) {
  const { approve } = useDecision(request.id);
  return (
    <Form
      schema={z.object({ approvedDays: wholeNumber(7, request.requestedDays) })}
      defaults={{ approvedDays: request.requestedDays }}
      submitLabel="Approve access"
      onSubmit={({ approvedDays }) => approve(approvedDays)}
    >
      <TextField
        name="approvedDays"
        label="Days of access"
        type="number"
        min={7}
        max={request.requestedDays}
        hint={`The researcher asked for ${request.requestedDays} days. You can approve fewer, but at least 7.`}
        className="max-w-32"
      />
    </Form>
  );
}

function Reject({ request }: { request: OwnerRequest }) {
  const { reject } = useDecision(request.id);
  return (
    <ReasonDialog
      action="Reject"
      title="Reject this request?"
      effect={`will not get access to ${request.datasetTitle}. They can send a new request later.`}
      submitLabel="Reject request"
      request={request}
      onSubmit={reject}
    />
  );
}

function Revoke({ request }: { request: OwnerRequest }) {
  const { revoke } = useDecision(request.id);
  return (
    <ReasonDialog
      action="Revoke access"
      title="Revoke this approval?"
      effect={`loses access to ${request.datasetTitle} at once, and training that uses it stops.`}
      submitLabel="Revoke access"
      request={request}
      onSubmit={revoke}
    />
  );
}

type ReasonDialogProps = {
  action: string;
  title: string;
  effect: string;
  submitLabel: string;
  request: OwnerRequest;
  onSubmit: (reason: string) => Promise<void>;
};

function ReasonDialog(props: ReasonDialogProps) {
  return (
    <FormDialog
      trigger={<Button>{props.action}</Button>}
      title={props.title}
      description={
        <>
          <strong className="font-mono text-ink">{props.request.researcherPseudonym}</strong>{" "}
          {props.effect}
        </>
      }
    >
      {(close) => (
        <Form
          schema={z.object({ reason: sharedReason })}
          defaults={{ reason: "" }}
          submitLabel={props.submitLabel}
          submitLook="danger"
          actions={<Button onClick={close}>Go back</Button>}
          onSubmit={async ({ reason }) => {
            await props.onSubmit(reason);
            close();
          }}
        >
          <TextArea
            name="reason"
            label="Reason"
            rows={4}
            hint="20 to 500 characters. The researcher will read it."
          />
        </Form>
      )}
    </FormDialog>
  );
}
