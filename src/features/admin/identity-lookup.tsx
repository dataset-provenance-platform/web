"use client";

import { useState } from "react";
import { z } from "zod";

import { Form, TextArea, TextField } from "@/components/ui/form";
import { Empty, PageHead, Panel } from "@/components/ui/page";
import { State } from "@/components/ui/state";
import { IdentityCard } from "@/features/session/identity-card";
import { api, unwrap } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { formatDateTime, NONE } from "@/lib/format";
import { reason } from "@/lib/rules";

const lookup = z.object({
  pseudonym: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^(OWN|RES|ADM)-[A-Z0-9]{6}$/, "Enter a pseudonym such as OWN-4F7K2M."),
  reason,
});

/** Finds the account behind a pseudonym, for a stated reason (FR-017). */
export function IdentityLookup() {
  // Kept only on this page: the answer is personal data and must not stay in a cache.
  const [found, setFound] = useState<components["schemas"]["IdentityView"] | null>(null);
  return (
    <>
      <PageHead
        title="Identity lookup"
        lead="Every lookup is written to the audit log with your pseudonym, the reason and the time."
      />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Panel title="Who is it?">
          <Form
            schema={lookup}
            defaults={{ pseudonym: "", reason: "" }}
            submitLabel="Look up"
            onSubmit={async (body) => {
              setFound(null);
              setFound(await unwrap(api.POST("/api/admin/identity-lookup", { body })));
            }}
          >
            <TextField name="pseudonym" label="Pseudonym" className="max-w-52 uppercase" />
            <TextArea name="reason" label="Reason" rows={4} hint="20 to 500 characters." />
          </Form>
        </Panel>
        <div aria-live="polite">
          {found ? (
            <IdentityCard
              account={found}
              facts={[
                ["Name", found.fullName],
                ["Email", found.email],
                ["Institution", found.institution || NONE],
                ["State", <State key="s">{found.state}</State>],
                ["Created", formatDateTime(found.createdAt)],
              ]}
            />
          ) : (
            <Empty>The account appears here.</Empty>
          )}
        </div>
      </div>
    </>
  );
}
