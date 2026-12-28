"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import type { ReactNode } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { ChainState } from "@/components/ui/chain-state";
import { Confirm, FormDialog } from "@/components/ui/dialog";
import { Form, SelectField } from "@/components/ui/form";
import { Hash } from "@/components/ui/hash";
import { Facts, Panel, Prose } from "@/components/ui/page";
import { State } from "@/components/ui/state";
import { ModelMark } from "@/components/ui/tiles";
import { api, unwrap } from "@/lib/api/client";
import type { ModelFacts, RequestModel, ResearcherRequest } from "@/lib/api/types";
import { formatDateTime, formatNumber } from "@/lib/format";

import { useModels } from "./queries";

/** The researcher's own models under one access request (OM-09, OM-10). */
export function OwnRequestModels({ request }: { request: ResearcherRequest }) {
  const isApproved = request.state === "Approved";
  const isWaiting = request.models.some((item) => item.state === "Pending");
  if (request.models.length === 0 && !isApproved) return null;
  return (
    <Panel
      title="Your own models"
      lead={
        isApproved
          ? "The installed models are always allowed. The owner decides about each model of your own."
          : undefined
      }
      actions={isApproved && !isWaiting && <AskForModel request={request} />}
    >
      {request.models.length === 0 ? (
        <p className="text-muted">You have not asked to train a model of your own here.</p>
      ) : (
        <ul className="-my-5">
          {request.models.map((item) => (
            <li
              key={`${item.model.id}-${item.askedAt}`}
              className="border-b border-line py-5 last:border-b-0"
            >
              <Decision
                item={item}
                name={
                  <Link
                    href={`/models/${item.model.id}`}
                    className="decoration-1 underline-offset-4 hover:underline"
                  >
                    {item.model.name}
                  </Link>
                }
              />
              {isApproved && item.state === "Pending" && (
                <div className="mt-4">
                  <WithdrawModel request={request} model={item.model} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/** One model with the owner's decision about it. */
function Decision({ item, name }: { item: RequestModel; name: ReactNode }) {
  return (
    <div className="flex items-start gap-4">
      <ModelMark fingerprint={item.model.fingerprint} className="size-12" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <span className="font-serif text-[21px] leading-snug break-words">{name}</span>
          <State>{item.state}</State>
        </div>
        <p className="mt-1 text-[13px] text-muted">
          {item.decidedAt
            ? `Decided ${formatDateTime(item.decidedAt)}`
            : `Asked ${formatDateTime(item.askedAt)}`}
        </p>
        {item.reason && <Prose className="mt-3">{item.reason}</Prose>}
        {item.chain && (
          <div className="mt-3">
            <ChainState chain={item.chain} />
          </div>
        )}
      </div>
    </div>
  );
}

function AskForModel({ request }: { request: ResearcherRequest }) {
  const client = useQueryClient();
  const models = useModels();
  const allowed = new Set(
    request.models.filter((item) => item.state === "Approved").map((item) => item.model.id),
  );
  const open = (models.data ?? []).filter((model) => !allowed.has(model.id));
  return (
    <FormDialog
      trigger={<Button small>Ask to use a model</Button>}
      title="Ask to train your own model"
      description={
        <>
          The owner of <strong className="text-ink">{request.datasetTitle}</strong> sees the name,
          the purpose and the size of the model, never its design.
        </>
      }
    >
      {(close) => (
        <Form
          schema={z.object({ modelId: z.string().min(1, "Choose one of your models.") })}
          defaults={{ modelId: "" }}
          submitLabel="Send question"
          actions={<Button onClick={close}>Go back</Button>}
          onSubmit={async (body) => {
            await unwrap(
              api.POST("/api/requests/mine/{request_id}/models", {
                params: { path: { request_id: request.id } },
                body,
              }),
            );
            await client.invalidateQueries({ queryKey: ["requests"] });
            close();
          }}
        >
          <SelectField
            name="modelId"
            label="Your model"
            hint={
              open.length === 0 ? (
                <Link href="/models/new" className="text-blue underline underline-offset-4">
                  Design a model first
                </Link>
              ) : undefined
            }
            options={open.map(({ id, name }) => ({ value: id, label: name }))}
          />
        </Form>
      )}
    </FormDialog>
  );
}

function WithdrawModel({ request, model }: { request: ResearcherRequest; model: ModelFacts }) {
  const client = useQueryClient();
  return (
    <Confirm
      trigger={<Button small>Withdraw question</Button>}
      title="Withdraw this question?"
      confirmLabel="Withdraw question"
      onConfirm={async () => {
        await unwrap(
          api.POST("/api/requests/mine/{request_id}/models/{model_id}/withdraw", {
            params: { path: { request_id: request.id, model_id: model.id } },
          }),
        );
        await client.invalidateQueries({ queryKey: ["requests"] });
      }}
    >
      The owner will not decide about <strong className="text-ink">{model.name}</strong>. Your
      access to the dataset stays.
    </Confirm>
  );
}

const START: Record<ModelFacts["startsFrom"], string> = {
  "Random values": "Random values. It has learned nothing yet.",
  "Weights of the researcher": "Weights that the researcher trained before and sent along.",
  "An earlier result": "The result of an earlier training job on this platform.",
};

/** What an owner is told about a researcher's model, and earlier decisions (OM-08). */
export function IncomingModels({ models }: { models: RequestModel[] }) {
  if (models.length === 0) return null;
  const [waiting, decided] = [
    models.find((item) => item.state === "Pending"),
    models.filter((item) => item.state !== "Pending"),
  ];
  return (
    <>
      {waiting && (
        <Panel title="The researcher’s own model" lead="They ask to train it on this dataset.">
          <div className="flex items-start gap-5">
            <ModelMark fingerprint={waiting.model.fingerprint} className="size-20" />
            <div className="min-w-0">
              <p className="font-serif text-[24px] leading-snug break-words">
                {waiting.model.name}
              </p>
              <Prose className="mt-2">{waiting.model.purpose}</Prose>
            </div>
          </div>
          <div className="mt-8">
            <Facts
              items={[
                ["Starts from", START[waiting.model.startsFrom]],
                [
                  "Size",
                  `${waiting.model.layerCount} layers that learn ${formatNumber(waiting.model.learnedNumbers)} numbers`,
                ],
                [
                  "Fingerprint",
                  <Hash key="f" value={waiting.model.fingerprint} label="model fingerprint" />,
                ],
              ]}
            />
          </div>
          <div className="mt-6 border-t border-line pt-5 text-sm text-muted">
            <p>
              The model is a list of known layers with numbers, never a program. Your node checks
              it, builds it itself and trains it beside your data.
            </p>
            <p className="mt-3">
              A larger model can remember more of single examples. Ask yourself whether the size
              fits the purpose. You can refuse the model and still approve the access.
            </p>
          </div>
        </Panel>
      )}
      {decided.length > 0 && (
        <Panel title="Decided models" tone="soft">
          <ul className="-my-5">
            {decided.map((item) => (
              <li
                key={`${item.model.id}-${item.askedAt}`}
                className="border-b border-line py-5 last:border-b-0"
              >
                <Decision item={item} name={item.model.name} />
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}
