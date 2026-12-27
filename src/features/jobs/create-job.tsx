"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";

import { ButtonLink } from "@/components/ui/button";
import { Choices, Form, FormPart, TextField } from "@/components/ui/form";
import { Empty, PageHead } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { DatasetMark } from "@/components/ui/tiles";
import { TRAINING_MODES } from "@/features/requests/request-form";
import { api, unwrap } from "@/lib/api/client";
import type { ResearcherRequest, Template, TrainingMode } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";

import { jobSchema, parameterLabels, parametersOf } from "./parameters";
import { useTemplates, useUsableRequests } from "./queries";

/** Starts training on approved datasets (FR-077 to FR-079). */
export function CreateJob() {
  const requests = useUsableRequests();
  const templates = useTemplates();
  return (
    <>
      <PageHead
        title="Create training job"
        lead="The training runs where the data is. You receive the model and its metrics, never the data."
        back={{ href: "/jobs", label: "Training jobs" }}
      />
      <QueryView query={requests}>
        {(usable) => (
          <QueryView query={templates}>
            {(installed) => <JobForm requests={usable} templates={installed} />}
          </QueryView>
        )}
      </QueryView>
    </>
  );
}

function JobForm({
  requests,
  templates,
}: {
  requests: ResearcherRequest[];
  templates: Template[];
}) {
  const linkedId = useSearchParams().get("request");
  const linked = requests.find((item) => item.id === linkedId);
  const [mode, setMode] = useState<TrainingMode>(linked?.trainingMode ?? "Compute-to-Data");
  const matching = requests.filter((item) => item.trainingMode === mode);
  const minimum = mode === "Federated Learning" ? 3 : 1;
  return (
    <>
      <fieldset className="mb-10">
        <legend className="mb-3 font-serif text-[26px]">Training mode</legend>
        <div className="grid gap-4 md:grid-cols-2">
          {TRAINING_MODES.map((option) => (
            <label
              key={option.value}
              className={cn(
                "flex items-start gap-4 rounded-card border border-line p-6",
                "hover:border-ink has-checked:border-blue has-checked:bg-pale",
              )}
            >
              <input
                type="radio"
                name="mode"
                checked={mode === option.value}
                onChange={() => setMode(option.value)}
                className="mt-1 size-4 shrink-0 accent-blue"
              />
              <span>
                <span className="font-serif text-[22px] leading-tight">{option.label}</span>
                <span className="mt-1.5 block text-sm text-muted">{option.description}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {matching.length < minimum ? (
        <div>
          <Empty>
            {minimum === 1
              ? "You have no approved request for Compute-to-Data."
              : `Federated Learning needs at least three approved requests. You have ${matching.length}.`}{" "}
            An approval can be used once the blockchain has confirmed it.
          </Empty>
          <div className="mt-5">
            <ButtonLink href="/catalog">Find a dataset</ButtonLink>
          </div>
        </div>
      ) : (
        <ModeForm
          key={mode}
          mode={mode}
          requests={matching}
          templates={templates.filter((item) => item.modes.includes(mode))}
          chosen={linked?.trainingMode === mode ? linked.id : undefined}
        />
      )}
    </>
  );
}

type ModeFormProps = {
  mode: TrainingMode;
  requests: ResearcherRequest[];
  templates: Template[];
  chosen?: string;
};

function ModeForm({ mode, requests, templates, chosen }: ModeFormProps) {
  const router = useRouter();
  const client = useQueryClient();
  const isFederated = mode === "Federated Learning";
  const parameters = parametersOf(mode);
  const bounds = templates[0]?.bounds ?? {};
  return (
    <Form
      className="max-w-none"
      schema={jobSchema(mode, templates)}
      defaults={{
        requestIds: isFederated ? (chosen ? [chosen] : []) : (chosen ?? ""),
        templateId: templates[0]?.id,
        hyperparameters: Object.fromEntries(
          parameters.map((name) => [name, bounds[name]?.default ?? ""]),
        ),
      }}
      submitLabel="Start training"
      actions={<ButtonLink href="/jobs">Cancel</ButtonLink>}
      onSubmit={async (values) => {
        const job = await unwrap(api.POST("/api/jobs", { body: { mode, ...values } }));
        await client.invalidateQueries({ queryKey: ["jobs"] });
        router.push(`/jobs/${job.id}`);
      }}
    >
      <div className="grid items-start gap-x-12 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="mb-8">
          <FormPart title="Data" about="It stays on its node. The training goes to it.">
            <Choices
              name="requestIds"
              label={isFederated ? "Datasets (three to five)" : "Dataset"}
              hint={
                isFederated
                  ? "They must be on different nodes and have the same labels."
                  : "Your approved requests for this mode."
              }
              multiple={isFederated}
              cards
              options={requests.map((request) => ({
                value: request.id,
                label: request.datasetTitle,
                description: (
                  <>
                    {request.ownerPseudonym}, access until {formatDate(request.expiresAt)}. Labels:{" "}
                    {request.labelNames.join(", ")}
                  </>
                ),
              }))}
            />
          </FormPart>
          <FormPart title="Classifier" about="Installed on every node and checked before each run.">
            <Choices
              name="templateId"
              label="Model"
              options={templates.map((item) => ({
                value: item.id,
                label: `${item.name}, version ${item.version}`,
                description: item.description,
              }))}
            />
          </FormPart>
          <FormPart title="Settings" about="The suggested values work for most datasets.">
            <div className="grid gap-x-6 md:grid-cols-2">
              {parameters.map((name) => (
                <TextField
                  key={name}
                  name={`hyperparameters.${name}`}
                  label={parameterLabels[name].label}
                  hint={`${parameterLabels[name].hint} ${bounds[name]?.minimum} to ${bounds[name]?.maximum}.`}
                  type="number"
                  step={name === "learningRate" ? "any" : 1}
                />
              ))}
            </div>
          </FormPart>
        </div>
        <Plan requests={requests} templates={templates} isFederated={isFederated} />
      </div>
    </Form>
  );
}

/** What will be trained, following the choices in the form. */
function Plan({
  requests,
  templates,
  isFederated,
}: Pick<ModeFormProps, "requests" | "templates"> & { isFederated: boolean }) {
  const { control } = useFormContext<{ requestIds: string | string[]; templateId: string }>();
  const [requestIds, templateId] = useWatch({ control, name: ["requestIds", "templateId"] });
  const chosen = requests.filter((item) => [requestIds].flat().includes(item.id));
  const model = templates.find((item) => item.id === templateId);
  return (
    <aside aria-label="Your job" className="sticky top-24 rounded-card bg-pale p-7 max-xl:hidden">
      <p className="text-sm text-muted">Your job</p>
      {chosen.length === 0 ? (
        <p className="mt-5 font-serif text-[22px] leading-snug">Choose the data to train on.</p>
      ) : (
        <ul className="mt-5 grid gap-4">
          {chosen.map((item) => (
            <li key={item.id} className="flex items-center gap-4">
              <DatasetMark id={item.datasetId} className="size-12" />
              <span className="min-w-0 font-serif text-[18px] leading-snug break-words">
                {item.datasetTitle}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 border-t border-field/40 pt-5 text-sm">
        {isFederated
          ? "Each node trains on its own data. Only model updates leave the nodes."
          : "The owner’s node trains the model. Only the finished model leaves it."}
      </p>
      {model && <p className="mt-3 text-sm text-muted">{model.name}</p>}
    </aside>
  );
}
