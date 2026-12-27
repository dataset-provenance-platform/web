"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Confirm, FormDialog } from "@/components/ui/dialog";
import { Form, PasswordField, TextField } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { Empty, Facts, PageHead, Panel } from "@/components/ui/page";
import { ErrorNotice, QueryView } from "@/components/ui/query-view";
import { State } from "@/components/ui/state";
import { api, unwrap } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { formatBytes, formatDateTime, NONE } from "@/lib/format";
import { text } from "@/lib/rules";

type Node = components["schemas"]["NodeView"];

/** Data-owner nodes: register, test and deactivate (FR-114). */
export function Nodes() {
  const client = useQueryClient();
  const nodes = useQuery({
    queryKey: ["nodes", "all"],
    queryFn: () => unwrap(api.GET("/api/admin/nodes")),
    refetchInterval: 15_000,
  });
  const check = useMutation({
    mutationFn: (id: string) =>
      unwrap(api.POST("/api/admin/nodes/{node_id}/check", { params: { path: { node_id: id } } })),
    onSettled: () => client.invalidateQueries({ queryKey: ["nodes"] }),
  });
  return (
    <>
      <PageHead
        title="Data-owner nodes"
        lead="Each node holds the encrypted datasets of one owner and runs the training on them."
        actions={<RegisterNode />}
      />
      {check.error && (
        <div className="mb-5">
          <ErrorNotice error={check.error} />
        </div>
      )}
      <QueryView query={nodes}>
        {(data) =>
          data.length === 0 ? (
            <Empty>No node is registered yet.</Empty>
          ) : (
            <ul className="grid gap-6 xl:grid-cols-2">
              {data.map((item) => (
                <li key={item.id}>
                  <NodeCard node={item}>
                    <Button
                      small
                      aria-label={`Test ${item.name}`}
                      busy={check.isPending && check.variables === item.id}
                      onClick={() => check.mutate(item.id)}
                    >
                      Test
                    </Button>
                  </NodeCard>
                </li>
              ))}
            </ul>
          )
        }
      </QueryView>
    </>
  );
}

function NodeCard({ node, children }: { node: Node; children: ReactNode }) {
  return (
    <Panel tone={node.state === "Deactivated" ? "soft" : "plain"} className="h-full">
      <div className="mb-7 flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-md bg-pale text-blue">
          <Icon name="node" className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[24px]">{node.name}</h2>
          <p className="mt-1 text-[13px] break-all text-muted">{node.baseUrl}</p>
        </div>
        <State>{node.state}</State>
      </div>
      {node.lastError && <p className="mb-5 text-sm text-bad">{node.lastError}</p>}
      <Facts
        items={[
          ["Owner", node.ownerPseudonym],
          ["Last checked", formatDateTime(node.lastCheckedAt)],
          ["Version", node.agentVersion ?? NONE],
          ["Free disk", formatBytes(node.freeDiskBytes)],
        ]}
      />
      {node.state !== "Deactivated" && (
        <div className="mt-7 flex flex-wrap gap-3">
          {children}
          <Deactivate node={node} />
        </div>
      )}
    </Panel>
  );
}

const node = z.object({
  name: text(2, 100),
  baseUrl: text(8, 300).regex(
    /^https?:\/\/[^\s/?#]+/,
    "Enter an address such as https://node-1.example:7001.",
  ),
  apiKey: z.string().min(16, "Use 16 to 200 characters.").max(200, "Use 16 to 200 characters."),
  ownerPseudonym: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^OWN-[A-Z0-9]{6}$/, "Enter an owner's pseudonym such as OWN-4F7K2M."),
});

function RegisterNode() {
  const client = useQueryClient();
  return (
    <FormDialog
      trigger={<Button look="primary">Register a node</Button>}
      title="Register a node"
      description="The platform tests the connection at once. The node is saved even if it does not answer."
    >
      {(close) => (
        <Form
          schema={node}
          defaults={{ name: "", baseUrl: "", apiKey: "", ownerPseudonym: "" }}
          submitLabel="Register node"
          actions={<Button onClick={close}>Go back</Button>}
          onSubmit={async (body) => {
            await unwrap(api.POST("/api/admin/nodes", { body }));
            await client.invalidateQueries({ queryKey: ["nodes"] });
            close();
          }}
        >
          <TextField name="name" label="Name" />
          <TextField name="baseUrl" label="Address" type="url" />
          <PasswordField
            name="apiKey"
            label="API key"
            called="API key"
            autoComplete="off"
            hint="The key from the node's settings. It is stored encrypted and never shown again."
          />
          <TextField
            name="ownerPseudonym"
            label="Owner's pseudonym"
            className="max-w-52 font-mono uppercase"
          />
        </Form>
      )}
    </FormDialog>
  );
}

function Deactivate({ node }: { node: Node }) {
  const client = useQueryClient();
  return (
    <Confirm
      trigger={
        <Button small aria-label={`Deactivate ${node.name}`}>
          Deactivate
        </Button>
      }
      title="Deactivate this node?"
      confirmLabel="Deactivate node"
      onConfirm={async () => {
        await unwrap(
          api.POST("/api/admin/nodes/{node_id}/deactivate", {
            params: { path: { node_id: node.id } },
          }),
        );
        await client.invalidateQueries({ queryKey: ["nodes"] });
      }}
    >
      No more training jobs are sent to <strong className="text-ink">{node.name}</strong>.
    </Confirm>
  );
}
