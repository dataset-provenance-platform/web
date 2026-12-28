"use client";

import Link from "next/link";

import { ButtonLink } from "@/components/ui/button";
import { PageHead } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { ModelMark } from "@/components/ui/tiles";
import { formatDate, formatNumber, plural } from "@/lib/format";

import { useModels } from "./queries";

/** The researcher's own models. The installed ones need no page: a job offers them. */
export function ModelList() {
  const models = useModels();
  return (
    <>
      <PageHead
        title="My models"
        lead="Your own designs, for when the installed models are not enough. Only you can open them. A data owner sees a name, a purpose and a size, and decides whether the model may train."
        actions={
          <ButtonLink href="/models/new" look="primary">
            Design a model
          </ButtonLink>
        }
      />
      <QueryView query={models}>
        {(data) =>
          data.length === 0 ? (
            <FirstModel />
          ) : (
            <ul className="grid gap-6 md:grid-cols-2 2xl:grid-cols-3">
              {data.map((model) => (
                <li
                  key={model.id}
                  className="relative flex flex-col rounded-card border border-line p-7 hover:border-ink"
                >
                  <ModelMark fingerprint={model.fingerprint} className="size-20" />
                  <h2 className="mt-6 text-[26px] break-words">
                    <Link href={`/models/${model.id}`} className="after:absolute after:inset-0">
                      {model.name}
                    </Link>
                  </h2>
                  <p className="mt-2 mb-6 line-clamp-3 break-words text-muted">{model.purpose}</p>
                  <p className="mt-auto border-t border-line pt-4 text-[13px] text-muted">
                    {plural(model.layerCount, "layer")}, {formatNumber(model.learnedNumbers)}{" "}
                    learned numbers, {formatDate(model.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )
        }
      </QueryView>
    </>
  );
}

const STEPS = [
  ["Design", "Choose the layers and their sizes. A check beside the design tells you what works."],
  ["Ask", "Name the model in an access request. The owner allows the data and the model."],
  ["Train", "The owner’s node builds the model, trains it beside the data and sends it back."],
  ["Use", "Download the trained model with its PyTorch code, or train it further."],
] as const;

function FirstModel() {
  return (
    <div className="rounded-card bg-pale p-8 xl:p-10">
      <h2 className="max-w-[24ch] text-[34px]">Your design, trained on data you never see</h2>
      <ol className="mt-10 grid gap-8 md:grid-cols-2 xl:grid-cols-4">
        {STEPS.map(([title, text], index) => (
          <li key={title} className="border-t border-ink pt-4">
            <span className="text-sm text-muted">{index + 1}</span>
            <h3 className="mt-3 text-[24px]">{title}</h3>
            <p className="mt-2 text-sm text-muted">{text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
