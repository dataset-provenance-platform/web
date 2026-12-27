"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";

import { Form, PasswordField } from "@/components/ui/form";
import { Notice, PageHead, Panel } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { api, unwrap } from "@/lib/api/client";
import { formatDate, NONE } from "@/lib/format";
import { newPassword } from "@/lib/rules";

import { IdentityCard } from "./identity-card";

const change = z.object({
  currentPassword: z.string().min(1, "Enter your current password."),
  newPassword,
});

export function Profile() {
  const profile = useQuery({
    queryKey: ["profile"],
    queryFn: () => unwrap(api.GET("/api/profile")),
  });
  const [changes, setChanges] = useState(0);
  return (
    <>
      <PageHead title="Profile" lead="Other users see your pseudonym only." />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <QueryView query={profile}>
          {(data) => (
            <IdentityCard
              account={data}
              facts={[
                ["Full name", data.fullName],
                ["Email address", data.email],
                ["Institution", data.institution ?? NONE],
                ["Member since", formatDate(data.createdAt)],
              ]}
            />
          )}
        </QueryView>
        <Panel title="Change password">
          {changes > 0 && (
            <div className="mb-6 max-w-2xl">
              <Notice tone="good">
                Your password was changed. Your other sessions were ended.
              </Notice>
            </div>
          )}
          <Form
            key={changes}
            schema={change}
            defaults={{ currentPassword: "", newPassword: "" }}
            submitLabel="Change password"
            onSubmit={async (body) => {
              await unwrap(api.POST("/api/profile/password", { body }));
              setChanges((count) => count + 1);
            }}
          >
            <PasswordField
              name="currentPassword"
              label="Current password"
              called="current password"
              autoComplete="current-password"
            />
            <PasswordField
              name="newPassword"
              label="New password"
              called="new password"
              autoComplete="new-password"
              hint="8 to 64 characters, with at least one letter and one digit."
            />
          </Form>
        </Panel>
      </div>
    </>
  );
}
