"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button, ButtonLink, DownloadLink } from "@/components/ui/button";
import { ChainState } from "@/components/ui/chain-state";
import { Confirm } from "@/components/ui/dialog";
import { Hash } from "@/components/ui/hash";
import { Facts, PageHead, Panel, Prose } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { State } from "@/components/ui/state";
import { ModelMark } from "@/components/ui/tiles";
import { api, unwrap } from "@/lib/api/client";
import type { OwnModel } from "@/lib/api/types";
import { formatDateTime, formatNumber } from "@/lib/format";

import { useDesignOptions, useModel } from "./queries";
import { Meter, Stack } from "./stack";

/** One own model: its design, where it may train, and its files. */
export function ModelPage({ id }: { id: string }) {
  const model = useModel(id);
  return (
    <QueryView query={model}>
      {(data) => (
        <>
          <PageHead
            title={data.name}
            back={{ href: "/models", label: "My models" }}
            picture={<ModelMark fingerprint={data.fingerprint} className="size-36 xl:size-44" />}
            facts={
              <span className="text-sm text-muted">Saved {formatDateTime(data.createdAt)}</span>
            }
            actions={
              <>
                <ButtonLink href={`/models/new?from=${id}`} look="primary">
                  Make a changed copy
                </ButtonLink>
                <DownloadLink href={`/api/models/${id}/code`}>PyTorch code</DownloadLink>
                <DownloadLink href={`/api/models/${id}/design`}>Design file</DownloadLink>
                {!data.keptBecause && <DeleteModel model={data} />}
              </>
            }
          />
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_23rem]">
            <div className="grid gap-6">
              <Panel title="What it is for">
                <Prose>{data.purpose}</Prose>
              </Panel>
              <Uses model={data} />
              <Panel title="Details">
                <Facts
                  items={[
                    ["Starts from", data.startsFrom],
                    ...(data.labelNames
                      ? [["Knows the labels", data.labelNames.join(", ")] as [string, string]]
                      : []),
                    ["Layers", data.layerCount],
                    ["Numbers it learns", formatNumber(data.learnedNumbers)],
                    [
                      "Fingerprint",
                      <Hash key="f" value={data.fingerprint} label="model fingerprint" />,
                    ],
                  ]}
                />
                <p className="mt-6 text-sm text-muted">
                  Owners approve this fingerprint, and the blockchain keeps it. It proves which
                  model was trained without showing the design to anyone.
                </p>
                {data.keptBecause && (
                  <p className="mt-4 border-t border-line pt-4 text-sm text-muted">
                    You cannot delete this model now. {data.keptBecause}
                  </p>
                )}
              </Panel>
            </div>
            <Design model={data} />
          </div>
        </>
      )}
    </QueryView>
  );
}

function Design({ model }: { model: OwnModel }) {
  const options = useDesignOptions();
  const { check, design } = model;
  return (
    <Panel title="Design" tone="pale" className="max-xl:order-first">
      <QueryView query={options}>
        {(known) => <Stack design={design} options={known} check={check} />}
      </QueryView>
      <div className="mt-7 grid gap-4 border-t border-field/40 pt-6">
        <Meter
          label="Numbers it learns"
          value={check.learnedNumbers}
          limit={check.maxLearnedNumbers}
        />
        <Meter
          label="Values per text"
          value={check.intermediateValues}
          limit={check.maxIntermediateValues}
        />
      </div>
    </Panel>
  );
}

function Uses({ model }: { model: OwnModel }) {
  return (
    <Panel
      title="Where it may train"
      lead="Each owner decides about this exact model for their own dataset."
      actions={
        <ButtonLink href="/catalog" small>
          Find a dataset
        </ButtonLink>
      }
    >
      {model.uses.length === 0 ? (
        <p className="text-muted">
          Nobody was asked yet. Name this model when you request access to a dataset, or on the page
          of an access request that is already approved.
        </p>
      ) : (
        <ul className="-my-4">
          {model.uses.map((use) => (
            <li
              key={`${use.requestId}-${use.askedAt}`}
              className="border-b border-line py-4 last:border-b-0"
            >
              <div className="flex items-start justify-between gap-4">
                <Link
                  href={`/requests/${use.requestId}`}
                  className="font-serif text-[19px] leading-snug decoration-1 underline-offset-4 hover:underline"
                >
                  {use.datasetTitle}
                </Link>
                <State>{use.state}</State>
              </div>
              {use.requestState !== "Approved" && (
                <p className="mt-1 text-[13px] text-muted">
                  The access request is {use.requestState}.
                </p>
              )}
              {use.reason && <p className="mt-1 text-sm break-words">{use.reason}</p>}
              {use.chain && (
                <div className="mt-3">
                  <ChainState chain={use.chain} short />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function DeleteModel({ model }: { model: OwnModel }) {
  const client = useQueryClient();
  const router = useRouter();
  return (
    <Confirm
      trigger={<Button>Delete</Button>}
      title="Delete this model?"
      confirmLabel="Delete model"
      onConfirm={async () => {
        await unwrap(
          api.POST("/api/models/{model_id}/delete", { params: { path: { model_id: model.id } } }),
        );
        router.push("/models");
        await client.invalidateQueries({ queryKey: ["models", "mine"] });
      }}
    >
      The design and the weights of <strong className="text-ink">{model.name}</strong> are erased
      and cannot be brought back. Its name and fingerprint stay in the history of your jobs, and
      results that you already have stay available.
    </Confirm>
  );
}
