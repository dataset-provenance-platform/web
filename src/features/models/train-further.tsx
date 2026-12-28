"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/ui/dialog";
import { Form, TextArea, TextField } from "@/components/ui/form";
import { api, unwrap } from "@/lib/api/client";

import { naming } from "./new-model";

/** Makes a new model that goes on from the weights of a result (OM-18). */
export function TrainFurther({ jobId, name }: { jobId: string; name: string }) {
  const router = useRouter();
  const client = useQueryClient();
  return (
    <FormDialog
      trigger={<Button>Train it further</Button>}
      title="Train this result further"
      description={
        <>
          Saves the trained <strong className="text-ink">{name}</strong> as a new model that starts
          where this job ended. The owner of each dataset decides about it again, because it has
          learned something since.
        </>
      }
    >
      {(close) => (
        <Form
          schema={z.object(naming)}
          defaults={{ name: "", purpose: "" }}
          submitLabel="Save as new model"
          actions={<Button onClick={close}>Go back</Button>}
          onSubmit={async (values) => {
            const model = await unwrap(
              api.POST("/api/models/from-result", { body: { ...values, jobId } }),
            );
            await client.invalidateQueries({ queryKey: ["models", "mine"] });
            router.push(`/models/${model.id}`);
          }}
        >
          <TextField name="name" label="Name of the new model" hint="3 to 80 characters." />
          <TextArea
            name="purpose"
            label="What it is for"
            rows={4}
            hint="20 to 500 characters. A data owner reads this."
          />
        </Form>
      )}
    </FormDialog>
  );
}
