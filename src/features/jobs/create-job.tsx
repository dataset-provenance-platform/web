"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";

import { ButtonLink } from "@/components/ui/button";
import { Choices, Form, FormPart, SelectField, TextField } from "@/components/ui/form";
import { Empty, Notice, PageHead } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { DatasetMark } from "@/components/ui/tiles";
import { TRAINING_MODES } from "@/features/requests/request-form";
import { api, unwrap } from "@/lib/api/client";
import type { ResearcherRequest, Template, TrainingMode } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";

import { jobSchema, parameterLabels, parametersOf, usableModels } from "./parameters";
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
  return (
    <Form
      className="max-w-none"
      schema={jobSchema(mode, templates, requests)}
      defaults={{
        requestIds: isFederated ? (chosen ? [chosen] : []) : (chosen ?? ""),
        templateId: templates[0]?.id,
        modelId: "",
        hyperparameters: Object.fromEntries(
          parametersOf(mode).map((name) => [name, templates[0]?.bounds[name]?.default ?? ""]),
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
          <FormPart
            title="Classifier"
            about="Use a model that is installed on every node, or one that you designed."
          >
            <Choices
              name="templateId"
              label="Model"
              options={templates.map((item) => ({
                value: item.id,
                label: item.needsModel ? item.name : `${item.name}, version ${item.version}`,
                description: item.description,
              }))}
            />
            <OwnModelField requests={requests} templates={templates} />
          </FormPart>
          <FormPart title="Settings" about="The suggested values work for most datasets.">
            <Settings mode={mode} templates={templates} />
          </FormPart>
        </div>
        <Plan requests={requests} templates={templates} isFederated={isFederated} />
      </div>
    </Form>
  );
}

type JobValues = {
  requestIds: string | string[];
  templateId: string;
  modelId: string;
  hyperparameters: Record<string, string | number>;
};

/** The template and the requests that are chosen in the form now. */
function useChosen({ requests, templates }: Pick<ModeFormProps, "requests" | "templates">) {
  const { control } = useFormContext<JobValues>();
  const [ids, templateId, modelId] = useWatch({
    control,
    name: ["requestIds", "templateId", "modelId"],
  });
  const chosen = requests.filter((item) => [ids].flat().includes(item.id));
  const models = usableModels(chosen);
  return {
    chosen,
    models,
    template: templates.find((item) => item.id === templateId),
    model: models.find((item) => item.id === modelId),
  };
}

/** The own models that every owner of the chosen data allowed (OM-12). */
function OwnModelField(props: Pick<ModeFormProps, "requests" | "templates">) {
  const { chosen, models, template } = useChosen(props);
  if (!template?.needsModel) return null;
  if (chosen.length > 0 && models.length === 0) {
    const [request] = chosen;
    return (
      <div className="mb-7">
        <Notice tone="wait" title="No own model may train here yet">
          The owner of every chosen dataset has to allow the model, and the blockchain has to
          confirm it.{" "}
          <Link
            href={`/requests/${request!.id}`}
            className="text-blue underline underline-offset-4"
          >
            Ask on the page of your request
          </Link>
          .
        </Notice>
      </div>
    );
  }
  return (
    <SelectField
      name="modelId"
      label="Your model"
      hint={
        chosen.length === 0
          ? "Choose the data first."
          : "Only models that the owner of every chosen dataset allowed."
      }
      options={models.map(({ id, name }) => ({ value: id, label: name }))}
    />
  );
}

/** Each model has its own suggested values. Values that were typed in stay. */
function Settings({ mode, templates }: Pick<ModeFormProps, "mode" | "templates">) {
  const { control, getFieldState, resetField } = useFormContext<JobValues>();
  const templateId = useWatch({ control, name: "templateId" });
  const bounds = templates.find((item) => item.id === templateId)?.bounds;

  useEffect(() => {
    for (const name of parametersOf(mode)) {
      const field = `hyperparameters.${name}` as const;
      const suggested = bounds?.[name]?.default;
      if (suggested !== undefined && !getFieldState(field).isDirty) {
        resetField(field, { defaultValue: suggested });
      }
    }
  }, [mode, bounds, getFieldState, resetField]);

  return (
    <div className="grid gap-x-6 md:grid-cols-2">
      {parametersOf(mode).map((name) => (
        <TextField
          key={name}
          name={`hyperparameters.${name}`}
          label={parameterLabels[name].label}
          hint={`${parameterLabels[name].hint} ${bounds?.[name]?.minimum} to ${bounds?.[name]?.maximum}.`}
          type="number"
          step={name === "learningRate" ? "any" : 1}
        />
      ))}
    </div>
  );
}

/** What will be trained, following the choices in the form. */
function Plan({
  requests,
  templates,
  isFederated,
}: Pick<ModeFormProps, "requests" | "templates"> & { isFederated: boolean }) {
  const { chosen, template, model } = useChosen({ requests, templates });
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
      {template && (
        <p className="mt-3 text-sm break-words text-muted">
          {template.needsModel && model ? model.name : template.name}
        </p>
      )}
    </aside>
  );
}
