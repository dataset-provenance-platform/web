"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/ui/dialog";
import { FilterBar, filterInput, FilterSelect } from "@/components/ui/filter";
import { Form, TextArea, PasswordField, TextField } from "@/components/ui/form";
import { Notice, PageHead } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { State } from "@/components/ui/state";
import { Pagination, RowTitle, Table } from "@/components/ui/table";
import { IdentityCard } from "@/features/session/identity-card";
import { useSession } from "@/features/session/session";
import { api, unwrap } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import type { Account, Role } from "@/lib/api/types";
import { formatDate, formatDateTime, NONE } from "@/lib/format";
import { checkPasswordIdentity, email, newPassword, reason, text } from "@/lib/rules";
import { useUrlState } from "@/lib/use-url-state";

type AccountState = components["schemas"]["AccountState"];

const ROLES: Role[] = ["Dataset Owner", "Researcher", "Administrator"];
const STATES: AccountState[] = ["Active", "Locked", "Suspended"];
const asOptions = (values: string[]) => values.map((value) => ({ value, label: value }));

/** Search over all accounts (FR-111). */
export function Users() {
  const url = useUrlState();
  const query = {
    page: url.page,
    search: url.get("search"),
    role: url.get("role") as Role | undefined,
    state: url.get("state") as AccountState | undefined,
  };
  const users = useQuery({
    queryKey: ["users", query],
    queryFn: () => unwrap(api.GET("/api/admin/users", { params: { query } })),
    placeholderData: keepPreviousData,
  });
  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    url.set({ search: String(new FormData(event.currentTarget).get("search")).trim() });
  };
  return (
    <>
      <PageHead
        title="Users"
        lead="Names and email addresses are visible to Administrators only."
        actions={<CreateAdministrator />}
      />
      <FilterBar className="xl:grid-cols-[minmax(0,1fr)_12rem_12rem]">
        <form role="search" onSubmit={search} key={query.search} className="flex items-end gap-3">
          <label className="min-w-0 flex-1 text-sm text-muted">
            Name, email address or pseudonym
            <input
              name="search"
              type="search"
              maxLength={100}
              defaultValue={query.search}
              className={`${filterInput} mt-1.5 text-[15px] text-ink`}
            />
          </label>
          <Button type="submit">Search</Button>
        </form>
        <FilterSelect
          label="Role"
          value={query.role}
          options={asOptions(ROLES)}
          onChange={(role) => url.set({ role })}
        />
        <FilterSelect
          label="State"
          value={query.state}
          options={asOptions(STATES)}
          onChange={(state) => url.set({ state })}
        />
      </FilterBar>
      <QueryView query={users}>
        {(data) => (
          <>
            <Table
              label="Users"
              rows={data.items}
              rowKey={(row) => row.id}
              empty="No user meets these filters."
              columns={[
                {
                  title: "Name",
                  cell: (row) => (
                    <RowTitle href={`/admin/users/${row.id}`} note={row.email}>
                      {row.fullName}
                    </RowTitle>
                  ),
                },
                { title: "Pseudonym", cell: (row) => row.pseudonym },
                { title: "Role", cell: (row) => row.role },
                { title: "State", cell: (row) => <State>{row.state}</State> },
                { title: "Created", wide: true, cell: (row) => formatDate(row.createdAt) },
              ]}
            />
            <Pagination {...data} onChange={(page) => url.set({ page })} />
          </>
        )}
      </QueryView>
    </>
  );
}

/** One account, with suspending and reactivating (FR-112). */
export function User({ id }: { id: string }) {
  const { pseudonym } = useSession();
  const user = useQuery({
    queryKey: ["users", id],
    queryFn: () =>
      unwrap(api.GET("/api/admin/users/{account_id}", { params: { path: { account_id: id } } })),
  });
  return (
    <QueryView query={user}>
      {(data) => (
        <>
          <PageHead
            title={data.fullName}
            back={{ href: "/admin/users", label: "Users" }}
            facts={<State>{data.state}</State>}
            actions={
              data.state === "Suspended" ? (
                <ChangeState account={data} change="reactivate" />
              ) : (
                data.pseudonym !== pseudonym && <ChangeState account={data} change="suspend" />
              )
            }
          />
          <div className="grid max-w-3xl gap-6">
            {data.pseudonym === pseudonym && <Notice>This is your own account.</Notice>}
            {data.stateReason && (
              <Notice tone={data.state === "Active" ? "info" : "bad"} title="Reason">
                {data.stateReason}
              </Notice>
            )}
            <IdentityCard
              account={data}
              facts={[
                ["Email", data.email],
                ["Institution", data.institution || NONE],
                ["Created", formatDateTime(data.createdAt)],
                ...(data.lockedUntil
                  ? ([["Locked until", formatDateTime(data.lockedUntil)]] as [string, string][])
                  : []),
              ]}
            />
          </div>
        </>
      )}
    </QueryView>
  );
}

const consequences: Record<Role, string> = {
  "Dataset Owner":
    "is signed out at once. Their datasets leave the catalog until the account is active again.",
  Researcher:
    "is signed out at once. Their pending requests are withdrawn, their approvals are closed and their jobs are cancelled.",
  Administrator: "is signed out at once.",
};

function ChangeState({ account, change }: { account: Account; change: "suspend" | "reactivate" }) {
  const client = useQueryClient();
  const isSuspend = change === "suspend";
  const label = isSuspend ? "Suspend" : "Reactivate";
  return (
    <FormDialog
      trigger={<Button>{label}</Button>}
      title={`${label} this account?`}
      description={
        <>
          <strong className="text-ink">
            {account.fullName} ({account.pseudonym})
          </strong>{" "}
          {isSuspend ? consequences[account.role] : "can sign in again."}
        </>
      }
    >
      {(close) => (
        <Form
          schema={z.object({ reason })}
          defaults={{ reason: "" }}
          submitLabel={`${label} account`}
          submitLook={isSuspend ? "danger" : "primary"}
          actions={<Button onClick={close}>Go back</Button>}
          onSubmit={async (body) => {
            const params = { path: { account_id: account.id } };
            await unwrap(
              isSuspend
                ? api.POST("/api/admin/users/{account_id}/suspend", { params, body })
                : api.POST("/api/admin/users/{account_id}/reactivate", { params, body }),
            );
            await client.invalidateQueries({ queryKey: ["users"] });
            close();
          }}
        >
          <TextArea
            name="reason"
            label="Reason"
            rows={3}
            hint="20 to 500 characters, kept in the audit log."
          />
        </Form>
      )}
    </FormDialog>
  );
}

const administrator = z
  .object({
    fullName: text(2, 150),
    email,
    password: newPassword,
    institution: text(0, 200),
  })
  .superRefine(checkPasswordIdentity);

/** Administrator accounts can only be created here (FR-113). */
function CreateAdministrator() {
  const client = useQueryClient();
  return (
    <FormDialog
      trigger={<Button look="primary">Create Administrator</Button>}
      title="Create an Administrator"
      description="The new Administrator should change this password after the first sign-in."
    >
      {(close) => (
        <Form
          schema={administrator}
          defaults={{ fullName: "", email: "", password: "", institution: "" }}
          submitLabel="Create account"
          actions={<Button onClick={close}>Go back</Button>}
          onSubmit={async (values) => {
            await unwrap(
              api.POST("/api/admin/users", {
                body: { ...values, institution: values.institution || null },
              }),
            );
            await client.invalidateQueries({ queryKey: ["users"] });
            close();
          }}
        >
          <TextField name="fullName" label="Full name" autoComplete="off" />
          <TextField name="email" label="Email address" type="email" autoComplete="off" />
          <PasswordField
            name="password"
            label="First password"
            called="first password"
            autoComplete="new-password"
            hint="8 to 64 characters, with a letter and a digit."
          />
          <TextField name="institution" label="Institution" optional />
        </Form>
      )}
    </FormDialog>
  );
}
