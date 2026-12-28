"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useFormContext, useWatch } from "react-hook-form";
import { z } from "zod";

import { Button, ButtonLink } from "@/components/ui/button";
import { FormDialog } from "@/components/ui/dialog";
import { Choices, Form, TextArea, TextField } from "@/components/ui/form";
import { Panel } from "@/components/ui/page";
import { ErrorNotice, QueryView } from "@/components/ui/query-view";
import { IncomingModels } from "@/features/models/request-models";
import { api, unwrap } from "@/lib/api/client";
import type { ModelFacts, OwnerRequest } from "@/lib/api/types";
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
            <div className="grid gap-6">
              <IncomingModels models={data.models} />
              <RequestFacts request={data} person={["Researcher", data.researcherPseudonym]} />
            </div>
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
              {data.state === "Approved" && waitingModel(data) && (
                <Panel
                  title="Your decision"
                  lead="Only about the model. The access that you approved stays as it is."
                  className="border-ink"
                >
                  <DecideModel request={data} model={waitingModel(data)!} />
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

const waitingModel = (request: OwnerRequest) =>
  request.models.find((item) => item.state === "Pending")?.model;

function useDecision(id: string) {
  const client = useQueryClient();
  const path = { request_id: id };
  const refresh = () => client.invalidateQueries({ queryKey: ["requests"] });
  return {
    approve: async (terms: Approval) => {
      await unwrap(
        api.POST("/api/requests/incoming/{request_id}/decision", {
          params: { path },
          body: { decision: "Approve", ...terms },
        }),
      );
      await refresh();
    },
    decideModel: async (modelId: string, reason?: string) => {
      await unwrap(
        api.POST("/api/requests/incoming/{request_id}/models/{model_id}/decision", {
          params: { path: { ...path, model_id: modelId } },
          body: { decision: reason ? "Reject" : "Approve", reason },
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

type Approval = { approvedDays: number; allowModel?: boolean; modelReason?: string };

/** Days of access, and a yes or no to the model when the request names one (OM-09). */
function approval(request: OwnerRequest) {
  const access = z.object({ approvedDays: wholeNumber(7, request.requestedDays) });
  if (!waitingModel(request)) return access;
  return access
    .extend({
      model: z.enum(["yes", "no"], "Decide about the model as well."),
      modelReason: z.string(),
    })
    .superRefine(({ model, modelReason }, context) => {
      const checked = sharedReason.safeParse(modelReason);
      if (model === "yes" || checked.success) return;
      const { message } = checked.error.issues[0]!;
      context.addIssue({ code: "custom", path: ["modelReason"], message });
    })
    .transform(({ model, modelReason, approvedDays }) =>
      model === "yes"
        ? { approvedDays, allowModel: true }
        : { approvedDays, allowModel: false, modelReason: modelReason.trim() },
    );
}

function Approve({ request }: { request: OwnerRequest }) {
  const { approve } = useDecision(request.id);
  const model = waitingModel(request);
  return (
    <Form<Record<string, unknown>, Approval>
      schema={approval(request)}
      defaults={{ approvedDays: request.requestedDays, modelReason: "" }}
      submitLabel="Approve access"
      onSubmit={approve}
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
      {model && <ModelAnswer model={model} />}
    </Form>
  );
}

function ModelAnswer({ model }: { model: ModelFacts }) {
  const { control } = useFormContext<{ model?: string }>();
  const isRefused = useWatch({ control, name: "model" }) === "no";
  return (
    <>
      <Choices
        name="model"
        label={`May they train “${model.name}”?`}
        options={[
          { value: "yes", label: "Yes, allow this model" },
          { value: "no", label: "No, only the installed models" },
        ]}
      />
      {isRefused && (
        <TextArea
          name="modelReason"
          label="Reason"
          rows={4}
          hint="20 to 500 characters. The researcher will read it."
        />
      )}
    </>
  );
}

/** A later question about another model, under an access that is already approved (OM-10). */
function DecideModel({ request, model }: { request: OwnerRequest; model: ModelFacts }) {
  const { decideModel } = useDecision(request.id);
  const allow = useMutation({ mutationFn: () => decideModel(model.id) });
  return (
    <div className="grid gap-5">
      <Button look="primary" busy={allow.isPending} onClick={() => allow.mutate()}>
        Allow this model
      </Button>
      {allow.error && <ErrorNotice error={allow.error} />}
      <div className="flex items-center justify-between gap-4 border-t border-line pt-5 text-sm text-muted">
        Or refuse with a reason
        <ReasonDialog
          action="Refuse"
          title="Refuse this model?"
          effect={`may not train “${model.name}” on ${request.datasetTitle}. Their access and the installed models stay.`}
          submitLabel="Refuse model"
          request={request}
          onSubmit={(reason) => decideModel(model.id, reason)}
        />
      </div>
    </div>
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
