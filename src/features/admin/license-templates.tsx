"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Confirm, FormDialog } from "@/components/ui/dialog";
import { CheckField, Form, TextArea, TextField } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { PageHead, Panel, Prose } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { State } from "@/components/ui/state";
import { api, unwrap } from "@/lib/api/client";
import type { LicenseTemplate } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import { text } from "@/lib/rules";

const terms = {
  name: text(3, 120),
  summary: text(10, 500),
  fullText: text(20, 10_000),
  attributionRequired: z.boolean(),
  publicationPermitted: z.boolean(),
  modelSharingPermitted: z.boolean(),
};
const newVersion = z.object(terms);
const newTemplate = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z][A-Z0-9-]{2,19}$/, "Use 3 to 20 letters, digits and hyphens, such as AR-ATTR."),
  ...terms,
});

/** License templates and their versions (FR-044 to FR-047). */
export function LicenseTemplates() {
  const templates = useQuery({
    queryKey: ["licenses", "all"],
    queryFn: () => unwrap(api.GET("/api/admin/licenses")),
  });
  return (
    <>
      <PageHead
        title="License templates"
        lead="Owners choose one of the active templates. Datasets keep the version that they chose."
        actions={<CreateTemplate />}
      />
      <QueryView query={templates}>
        {(data) => (
          <div className="grid items-start gap-6 xl:grid-cols-2">
            {data.map((template) => (
              <Template
                key={template.id}
                template={template}
                isLatest={
                  !data.some(
                    (item) => item.code === template.code && item.version > template.version,
                  )
                }
              />
            ))}
          </div>
        )}
      </QueryView>
    </>
  );
}

function Template({ template, isLatest }: { template: LicenseTemplate; isLatest: boolean }) {
  return (
    <Panel
      title={template.name}
      lead={`${template.code}, version ${template.version}, ${formatDate(template.createdAt)}`}
      actions={<State>{template.state}</State>}
      tone={template.state === "Active" ? "plain" : "soft"}
    >
      <p className="mb-6">{template.summary}</p>
      <ul className="grid gap-2">
        <Term allowed={template.attributionRequired}>
          {template.attributionRequired ? "Attribution is required" : "Attribution is not required"}
        </Term>
        <Term allowed={template.publicationPermitted}>
          {template.publicationPermitted ? "Results may be published" : "Results stay unpublished"}
        </Term>
        <Term allowed={template.modelSharingPermitted}>
          {template.modelSharingPermitted
            ? "The trained model may be shared"
            : "The trained model stays with the researcher"}
        </Term>
      </ul>
      <details className="group mt-6 border-y border-line py-3">
        <summary className="flex list-none items-center justify-between text-sm">
          Full license text
          <Icon name="add" className="size-4 transition-transform group-open:rotate-45" />
        </summary>
        <Prose className="mt-3 text-[17px]">{template.fullText}</Prose>
      </details>
      {(isLatest || template.state === "Active") && (
        <div className="mt-6 flex flex-wrap gap-3">
          {isLatest && <CreateVersion template={template} />}
          {template.state === "Active" && <Retire template={template} />}
        </div>
      )}
    </Panel>
  );
}

function Term({ allowed, children }: { allowed: boolean; children: ReactNode }) {
  return (
    <li
      className={cn(
        "flex items-center gap-3 rounded-md px-4 py-3 text-sm",
        allowed ? "bg-pale" : "border border-line",
      )}
    >
      <Icon
        name={allowed ? "check" : "add"}
        className={cn("size-[18px]", allowed ? "text-blue" : "rotate-45 text-muted")}
      />
      {children}
    </li>
  );
}

function TermFields({ code }: { code?: ReactNode }) {
  return (
    <>
      {code ? (
        <div className="grid gap-x-5 sm:grid-cols-[12rem_minmax(0,1fr)]">
          {code}
          <TextField name="name" label="Name" />
        </div>
      ) : (
        <TextField name="name" label="Name" />
      )}
      <TextArea name="summary" label="Summary in plain words" rows={3} />
      <TextArea name="fullText" label="Full text" rows={6} />
      <div className="mb-7 rounded-[20px] border border-line px-5 pt-5 -space-y-3">
        <CheckField name="attributionRequired" label="Attribution is required" />
        <CheckField name="publicationPermitted" label="Publishing results is permitted" />
        <CheckField name="modelSharingPermitted" label="Sharing the trained model is permitted" />
      </div>
    </>
  );
}

function CreateTemplate() {
  const client = useQueryClient();
  return (
    <FormDialog
      trigger={<Button look="primary">Create template</Button>}
      title="Create a license template"
      description="Owners can choose it as soon as it is saved."
    >
      {(close) => (
        <Form
          schema={newTemplate}
          defaults={{
            code: "",
            name: "",
            summary: "",
            fullText: "",
            attributionRequired: true,
            publicationPermitted: false,
            modelSharingPermitted: false,
          }}
          submitLabel="Create template"
          actions={<Button onClick={close}>Go back</Button>}
          onSubmit={async (body) => {
            await unwrap(api.POST("/api/admin/licenses", { body }));
            await client.invalidateQueries({ queryKey: ["licenses"] });
            close();
          }}
        >
          <TermFields code={<TextField name="code" label="Code" className="uppercase" />} />
        </Form>
      )}
    </FormDialog>
  );
}

function CreateVersion({ template }: { template: LicenseTemplate }) {
  const client = useQueryClient();
  return (
    <FormDialog
      trigger={<Button>Edit as new version</Button>}
      title={`New version of ${template.code}`}
      description={`Version ${template.version} stays as it is for the datasets that use it.`}
    >
      {(close) => (
        <Form
          schema={newVersion}
          defaults={{
            name: template.name,
            summary: template.summary,
            fullText: template.fullText,
            attributionRequired: template.attributionRequired,
            publicationPermitted: template.publicationPermitted,
            modelSharingPermitted: template.modelSharingPermitted,
          }}
          submitLabel={`Save version ${template.version + 1}`}
          actions={<Button onClick={close}>Go back</Button>}
          onSubmit={async (body) => {
            await unwrap(
              api.POST("/api/admin/licenses/{code}/versions", {
                params: { path: { code: template.code } },
                body,
              }),
            );
            await client.invalidateQueries({ queryKey: ["licenses"] });
            close();
          }}
        >
          <TermFields />
        </Form>
      )}
    </FormDialog>
  );
}

function Retire({ template }: { template: LicenseTemplate }) {
  const client = useQueryClient();
  return (
    <Confirm
      trigger={<Button>Retire</Button>}
      title="Retire this version?"
      confirmLabel="Retire version"
      onConfirm={async () => {
        await unwrap(
          api.POST("/api/admin/licenses/{template_version_id}/retire", {
            params: { path: { template_version_id: template.id } },
          }),
        );
        await client.invalidateQueries({ queryKey: ["licenses"] });
      }}
    >
      <strong className="text-ink">
        {template.name}, version {template.version}
      </strong>{" "}
      can no longer be chosen. Datasets that already use it keep it.
    </Confirm>
  );
}
