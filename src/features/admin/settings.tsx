"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/ui/dialog";
import { CheckField, Form, TextField } from "@/components/ui/form";
import { Notice, PageHead, Panel } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { State } from "@/components/ui/state";
import { Table } from "@/components/ui/table";
import { api, unwrap } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { text, wholeNumber } from "@/lib/rules";

type SubjectArea = components["schemas"]["SubjectAreaView"];

/** The longest job runtime and the subject-area list (FR-115). */
export function Settings() {
  const client = useQueryClient();
  const settings = useQuery({
    queryKey: ["settings"],
    queryFn: () => unwrap(api.GET("/api/admin/settings")),
  });
  const areas = useQuery({
    queryKey: ["subject-areas", "all"],
    queryFn: () => unwrap(api.GET("/api/admin/subject-areas")),
  });
  const [saved, setSaved] = useState(false);
  return (
    <>
      <PageHead title="Settings" />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Panel title="Training">
          <QueryView query={settings}>
            {(data) => (
              <>
                <Form
                  schema={z.object({ maxRuntimeMinutes: wholeNumber(10, 240) })}
                  defaults={data}
                  submitLabel="Save"
                  onSubmit={async (body) => {
                    setSaved(false);
                    const result = await unwrap(api.PUT("/api/admin/settings", { body }));
                    client.setQueryData(["settings"], result);
                    setSaved(true);
                  }}
                >
                  <TextField
                    name="maxRuntimeMinutes"
                    label="Longest runtime of a job, in minutes"
                    type="number"
                    min={10}
                    max={240}
                    hint="10 to 240. A job that runs longer is stopped and set to Failed."
                    className="max-w-32"
                  />
                </Form>
                <div aria-live="polite" className="mt-4 max-w-2xl">
                  {saved && <Notice tone="good">Saved. New jobs use this limit.</Notice>}
                </div>
              </>
            )}
          </QueryView>
        </Panel>
        <Panel
          title="Subject areas"
          lead="Owners choose one of these for a dataset."
          actions={<AreaDialog />}
        >
          <QueryView query={areas}>
            {(data) => (
              <Table
                bare
                label="Subject areas"
                rows={data}
                rowKey={(row) => row.code}
                empty="No subject areas yet."
                columns={[
                  {
                    title: "Name",
                    cell: (row) => <span className="font-serif text-[18px]">{row.name}</span>,
                  },
                  { title: "Code", cell: (row) => row.code },
                  {
                    title: "State",
                    cell: (row) => <State>{row.active ? "Active" : "Hidden"}</State>,
                  },
                  { title: "Actions", cell: (row) => <AreaDialog area={row} /> },
                ]}
              />
            )}
          </QueryView>
        </Panel>
      </div>
    </>
  );
}

const newArea = z.object({
  code: z
    .string()
    .trim()
    .regex(
      /^[a-z][a-z0-9-]{1,39}$/,
      "Use 2 to 40 lowercase letters, digits and hyphens, such as news-media.",
    ),
  name: text(2, 100),
  active: z.boolean(),
});

/** Adds a subject area, or changes the name and state of an existing one. */
function AreaDialog({ area }: { area?: SubjectArea }) {
  const client = useQueryClient();
  return (
    <FormDialog
      trigger={
        area ? (
          <Button small aria-label={`Edit ${area.name}`}>
            Edit
          </Button>
        ) : (
          <Button>Add</Button>
        )
      }
      title={area ? "Edit subject area" : "Add a subject area"}
      description={
        area
          ? "Datasets that already use it keep it."
          : "Owners can choose it when they register a dataset."
      }
    >
      {(close) => (
        <Form
          schema={newArea}
          defaults={area ?? { code: "", name: "", active: true }}
          submitLabel="Save"
          actions={<Button onClick={close}>Go back</Button>}
          onSubmit={async ({ code, name, active }) => {
            await unwrap(
              area
                ? api.PUT("/api/admin/subject-areas/{code}", {
                    params: { path: { code } },
                    body: { name, active },
                  })
                : api.POST("/api/admin/subject-areas", { body: { code, name } }),
            );
            await client.invalidateQueries({ queryKey: ["subject-areas"] });
            close();
          }}
        >
          <TextField name="name" label="Name" />
          {area ? (
            <CheckField
              name="active"
              label="Active"
              hint="Only active subject areas can be chosen for a dataset."
            />
          ) : (
            <TextField name="code" label="Code" className="max-w-72 font-mono" />
          )}
        </Form>
      )}
    </FormDialog>
  );
}
