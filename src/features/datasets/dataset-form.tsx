"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { z } from "zod";

import { ButtonLink } from "@/components/ui/button";
import { Choices, Form, FormPart, SelectField, TextArea, TextField } from "@/components/ui/form";
import { Facts, Notice, PageHead } from "@/components/ui/page";
import { ErrorNotice, QueryView } from "@/components/ui/query-view";
import { DatasetMark } from "@/components/ui/tiles";
import { api, unwrap } from "@/lib/api/client";
import type { Dataset } from "@/lib/api/types";
import { formatBytes, formatNumber } from "@/lib/format";
import { optionalSharedText, sharedText, text } from "@/lib/rules";

import {
  useNodeDatasets,
  useOfferedLicenses,
  useOwnDataset,
  useOwnNodes,
  useSubjectAreas,
} from "./queries";

const LANGUAGES = ["Amharic", "Afaan Oromo", "Tigrinya", "Somali", "English", "Other"] as const;

const fields = {
  datasetHandle: z.string().min(1, "Choose a dataset file."),
  title: sharedText(5, 200),
  description: sharedText(50, 5_000),
  languages: z.array(z.enum(LANGUAGES)).min(1, "Choose at least one language."),
  subjectCode: z.string().min(1, "Choose a subject area."),
  provenanceNotes: sharedText(20, 2_000),
  declaredOwnerName: text(2, 150),
  licenseTemplateId: z.string().min(1, "Choose a license."),
  additionalConditions: optionalSharedText(1_000),
};

const registration = z.object({ nodeId: z.string().min(1, "Choose a node."), ...fields });
const edit = z.object({ ...fields, versionNote: sharedText(5, 500) });

/** Registers a dataset; its files stay on the owner's node (FR-019 to FR-024). */
export function RegisterDataset() {
  const router = useRouter();
  const client = useQueryClient();
  const nodes = useOwnNodes();
  return (
    <>
      <PageHead
        title="Register a dataset"
        lead="You describe the dataset here. Its files stay encrypted on your node."
        back={{ href: "/datasets", label: "My datasets" }}
      />
      <QueryView query={nodes}>
        {(owned) =>
          owned.length === 0 ? (
            <Notice title="You have no node yet">
              A dataset is held on a data-owner node. Ask an Administrator to register a node for
              your pseudonym.
            </Notice>
          ) : (
            <Form
              className="max-w-none"
              schema={registration}
              defaults={{
                nodeId: owned.length === 1 ? owned[0]?.id : "",
                datasetHandle: "",
                title: "",
                description: "",
                languages: [],
                subjectCode: "",
                provenanceNotes: "",
                declaredOwnerName: "",
                licenseTemplateId: "",
                additionalConditions: "",
              }}
              submitLabel="Register dataset"
              actions={<ButtonLink href="/datasets">Cancel</ButtonLink>}
              onSubmit={async (values) => {
                const saved = await unwrap(
                  api.POST("/api/datasets", {
                    body: {
                      ...values,
                      taskType: "Text classification",
                      additionalConditions: values.additionalConditions || null,
                    },
                  }),
                );
                await client.invalidateQueries({ queryKey: ["datasets"] });
                router.push(`/datasets/${saved.id}`);
              }}
            >
              <WithPreview>
                <FormPart
                  title="The file"
                  about="It stays encrypted on your node. The platform reads only its facts."
                >
                  <SelectField
                    name="nodeId"
                    label="Node"
                    hint="The computer that holds the files."
                    options={owned.map((node) => ({
                      value: node.id,
                      label: `${node.name} (${node.state})`,
                    }))}
                  />
                  <DatasetFile />
                </FormPart>
                <DatasetFields />
              </WithPreview>
            </Form>
          )
        }
      </QueryView>
    </>
  );
}

/** Saves changes as a new version. The earlier versions stay as they are (FR-025). */
export function EditDataset({ id }: { id: string }) {
  const dataset = useOwnDataset(id);
  return <QueryView query={dataset}>{(data) => <EditForm dataset={data} />}</QueryView>;
}

function EditForm({ dataset }: { dataset: Dataset }) {
  const router = useRouter();
  const client = useQueryClient();
  const licenses = useOfferedLicenses();
  const page = `/datasets/${dataset.id}`;
  const current = dataset.versions.find((item) => item.versionNo === dataset.currentVersionNo);
  if (!current) return null;
  return (
    <>
      <PageHead
        title="Edit dataset"
        lead={`Saving creates version ${dataset.versions.length + 1}. Version ${current.versionNo} stays readable and unchanged.`}
        back={{ href: page, label: current.title }}
      />
      <QueryView query={licenses}>
        {(offered) => (
          <Form
            className="max-w-none"
            schema={edit}
            defaults={{
              datasetHandle: current.datasetHandle,
              title: current.title,
              description: current.description,
              languages: current.languages as (typeof LANGUAGES)[number][],
              subjectCode: current.subjectCode,
              provenanceNotes: current.provenanceNotes,
              declaredOwnerName: current.declaredOwnerName,
              // A retired license cannot be chosen again.
              licenseTemplateId:
                offered.find((item) => item.id === current.license.templateVersionId)?.id ?? "",
              additionalConditions: current.license.additionalConditions ?? "",
              versionNote: "",
            }}
            submitLabel="Save as new version"
            actions={<ButtonLink href={page}>Cancel</ButtonLink>}
            onSubmit={async (values) => {
              await unwrap(
                api.POST("/api/datasets/{dataset_id}/versions", {
                  params: { path: { dataset_id: dataset.id } },
                  body: {
                    ...values,
                    taskType: "Text classification",
                    additionalConditions: values.additionalConditions || null,
                  },
                }),
              );
              await client.invalidateQueries({ queryKey: ["datasets"] });
              router.push(page);
            }}
          >
            <WithPreview datasetId={dataset.id}>
              <FormPart
                title="The change"
                about="Researchers see your note next to the new version."
              >
                <TextArea name="versionNote" label="What changed" rows={3} />
              </FormPart>
              <FormPart
                title="The file"
                about="It stays encrypted on your node. The platform reads only its facts."
              >
                <DatasetFile nodeId={dataset.nodeId} />
              </FormPart>
              <DatasetFields
                currentSubject={{ code: current.subjectCode, name: current.subjectArea }}
              />
            </WithPreview>
          </Form>
        )}
      </QueryView>
    </>
  );
}

/** The file on the node. Its facts are read from the node and cannot be typed in. */
function DatasetFile({ nodeId }: { nodeId?: string }) {
  const { control } = useFormContext<{ nodeId?: string; datasetHandle: string }>();
  const [chosenNode, handle] = useWatch({ control, name: ["nodeId", "datasetHandle"] });
  const files = useNodeDatasets(nodeId ?? chosenNode ?? "");
  const file = files.data?.find((item) => item.handle === handle);
  return (
    <>
      {files.error && (
        <div className="mb-6">
          <ErrorNotice error={files.error} />
        </div>
      )}
      <SelectField
        name="datasetHandle"
        label="Dataset file"
        hint="Files that your node reports."
        placeholder={files.isFetching ? "Reading from the node…" : "Choose one"}
        options={(files.data ?? []).map((item) => ({ value: item.handle, label: item.handle }))}
      />
      {file && (
        <div className="mb-7 rounded-[20px] bg-pale px-6 py-5">
          <Facts
            items={[
              ["Format", `${file.fileFormat}, ${formatBytes(file.fileSizeBytes)}`],
              ["Examples", formatNumber(file.exampleCount)],
              ["Labels", file.labelNames.join(", ")],
            ]}
          />
        </div>
      )}
    </>
  );
}

function DatasetFields({ currentSubject }: { currentSubject?: { code: string; name: string } }) {
  const subjects = useSubjectAreas();
  const licenses = useOfferedLicenses();
  const active = subjects.data ?? [];
  const options =
    currentSubject && !active.some((item) => item.code === currentSubject.code)
      ? [...active, currentSubject]
      : active;
  return (
    <>
      <FormPart title="Description" about="What researchers read in the catalog before they ask.">
        <TextField name="title" label="Title" maxLength={200} />
        <TextArea
          name="description"
          label="Description"
          hint="50 to 5,000 characters. What the texts are and how they were labeled."
          rows={6}
        />
        <Choices
          name="languages"
          label="Languages"
          multiple
          options={LANGUAGES.map((value) => ({ value, label: value }))}
        />
        <SelectField
          name="subjectCode"
          label="Subject area"
          options={options.map((item) => ({ value: item.code, label: item.name }))}
        />
      </FormPart>
      <FormPart title="Origin" about="Where the data comes from and whose it is.">
        <TextArea
          name="provenanceNotes"
          label="Origin of the data"
          hint="Where and when the data was collected, and how it was changed."
        />
        <TextField
          name="declaredOwnerName"
          label="Declared owner"
          hint="The person or institution that owns the data. Used to find duplicates and never shown to researchers."
        />
      </FormPart>
      <FormPart title="Terms" about="Every researcher accepts these before asking for access.">
        <Choices
          name="licenseTemplateId"
          label="License"
          options={(licenses.data ?? []).map((item) => ({
            value: item.id,
            label: `${item.name} (${item.code})`,
            description: item.summary,
          }))}
        />
        <TextArea
          name="additionalConditions"
          label="Additional conditions"
          optional
          rows={3}
          hint="Added to the license. Researchers accept them with it."
        />
      </FormPart>
    </>
  );
}

// Only letters: the dataset gets its own picture together with its ID.
const NO_ID = "f".repeat(32);

/** The form beside the catalog card that it produces, which follows the typing. */
function WithPreview({ datasetId, children }: { datasetId?: string; children: ReactNode }) {
  const { control } = useFormContext<z.input<typeof registration>>();
  const [title, description, languages, licenseId] = useWatch({
    control,
    name: ["title", "description", "languages", "licenseTemplateId"],
  });
  const license = useOfferedLicenses().data?.find((item) => item.id === licenseId);
  return (
    <div className="grid items-start gap-x-12 xl:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="mb-8 max-w-4xl">{children}</div>
      <aside aria-label="Preview" className="sticky top-24 rounded-card bg-pale p-7 max-xl:hidden">
        <p className="text-sm text-muted">What researchers will see</p>
        <DatasetMark id={datasetId ?? NO_ID} className="mt-6 size-24" />
        <p className="mt-5 font-serif text-[26px] leading-tight tracking-tight break-words">
          {title || <span className="text-muted">Your title</span>}
        </p>
        <p className="mt-2 line-clamp-5 text-sm break-words text-muted">
          {description || "Your description"}
        </p>
        <p className="mt-6 border-t border-field/40 pt-4 text-[13px]">
          {languages.join(", ") || "Languages"}
          <span className="block text-muted">{license?.name ?? "License"}</span>
        </p>
      </aside>
    </div>
  );
}
