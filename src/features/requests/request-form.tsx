"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { z } from "zod";

import { ButtonLink } from "@/components/ui/button";
import { CheckField, Choices, Form, SelectField, TextArea, TextField } from "@/components/ui/form";
import { Notice, PageHead, Panel } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { DatasetMark } from "@/components/ui/tiles";
import { useCatalogDataset } from "@/features/catalog/dataset-page";
import { LicenseDetails } from "@/features/catalog/license";
import { ModelChoice } from "@/features/models/model-choice";
import { api, unwrap } from "@/lib/api/client";
import type { CatalogDataset } from "@/lib/api/types";
import { sharedText, wholeNumber } from "@/lib/rules";

export const TRAINING_MODES = [
  {
    value: "Compute-to-Data",
    label: "Compute-to-Data",
    description: "One dataset. The training runs on the owner's node.",
  },
  {
    value: "Federated Learning",
    label: "Federated Learning",
    description: "Three to five datasets. Each node trains, and only model updates are combined.",
  },
] as const;

const CATEGORIES = [
  "Undergraduate project",
  "Postgraduate thesis",
  "Staff research",
  "Other academic research",
] as const;

const request = z
  .object({
    intendedUse: sharedText(100, 2_000),
    category: z.enum(CATEGORIES, "Choose a category."),
    trainingMode: z.enum(["Compute-to-Data", "Federated Learning"], "Choose a training mode."),
    model: z.enum(["installed", "own"]),
    modelId: z.string().optional(),
    requestedDays: wholeNumber(7, 90),
    acceptLicense: z.boolean().refine(Boolean, "Accept the license to send the request."),
  })
  .refine(({ model, modelId }) => model === "installed" || modelId, {
    path: ["modelId"],
    error: "Choose one of your models.",
  })
  .transform(({ model, modelId, ...values }) => ({
    ...values,
    modelId: model === "own" ? modelId : null,
  }));

/** Asks for access to a dataset after accepting its license (FR-052 to FR-055). */
export function RequestAccess({ datasetId }: { datasetId: string }) {
  const dataset = useCatalogDataset(datasetId);
  return (
    <QueryView query={dataset}>
      {(data) => (
        <>
          <PageHead
            title="Request access"
            lead={<span className="font-serif text-[22px] text-ink">{data.title}</span>}
            picture={<DatasetMark id={datasetId} className="size-36 xl:size-44" />}
            facts={
              <span className="text-sm text-muted">
                The owner, {data.ownerPseudonym}, decides. You are shown as a pseudonym too.
              </span>
            }
            back={{ href: `/catalog/${datasetId}`, label: "Dataset" }}
          />
          {data.canRequest ? (
            <RequestForm dataset={data} />
          ) : (
            <Notice title="You cannot request this dataset now">{data.openRequest?.reason}</Notice>
          )}
        </>
      )}
    </QueryView>
  );
}

function RequestForm({ dataset }: { dataset: CatalogDataset }) {
  const router = useRouter();
  const client = useQueryClient();
  return (
    <div className="grid items-start gap-x-12 gap-y-10 xl:grid-cols-[minmax(0,1fr)_23rem]">
      <Form
        schema={request}
        defaults={{
          intendedUse: "",
          model: "installed",
          modelId: "",
          requestedDays: 30,
          acceptLicense: false,
        }}
        submitLabel="Send request"
        actions={<ButtonLink href={`/catalog/${dataset.id}`}>Cancel</ButtonLink>}
        onSubmit={async (values) => {
          const sent = await unwrap(
            api.POST("/api/requests", {
              body: {
                ...values,
                datasetId: dataset.id,
                licenseReference: dataset.license.licenseReference,
              },
            }),
          );
          await client.invalidateQueries({ queryKey: ["requests"] });
          await client.invalidateQueries({ queryKey: ["catalog"] });
          router.push(`/requests/${sent.id}`);
        }}
      >
        <TextArea
          name="intendedUse"
          label="Intended use"
          rows={7}
          hint="100 to 2,000 characters. The owner reads this and sees your pseudonym, not your name."
        />
        <SelectField
          name="category"
          label="Research category"
          options={CATEGORIES.map((value) => ({ value, label: value }))}
        />
        <Choices name="trainingMode" label="Training mode" options={[...TRAINING_MODES]} />
        <ModelChoice />
        <TextField
          name="requestedDays"
          label="Days of access"
          type="number"
          min={7}
          max={90}
          hint="7 to 90 days, counted from the approval. The owner can approve fewer."
          className="max-w-32"
        />
        <CheckField
          name="acceptLicense"
          label={`I accept the ${dataset.license.name} license shown on this page.`}
          hint="Your acceptance is saved with the exact license version."
        />
      </Form>
      <Panel title="License">
        <LicenseDetails license={dataset.license} open />
      </Panel>
    </div>
  );
}
