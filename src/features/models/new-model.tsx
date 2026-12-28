"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { z } from "zod";

import { ButtonLink } from "@/components/ui/button";
import { FileField, Form, FormPart, TextArea, TextField } from "@/components/ui/form";
import { Notice, PageHead } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { api, unwrap } from "@/lib/api/client";
import type { DesignOptions, OwnModel } from "@/lib/api/types";
import { sharedText } from "@/lib/rules";

import { type DesignValues, toDesign, toValues } from "./design";
import { Designer } from "./designer";
import { useDesignOptions, useModel } from "./queries";

export const naming = { name: sharedText(3, 80), purpose: sharedText(20, 500) };

const schema = z.object({
  ...naming,
  design: z.custom<DesignValues>(),
  startingWeights: z.string().nullable(),
});

/** Designs a model layer by layer (OM-01 to OM-06). */
export function NewModel() {
  const from = useSearchParams().get("from");
  const options = useDesignOptions();
  return (
    <>
      <PageHead
        title="Design a model"
        lead="Stack the layers of your own text classifier. The design is a list of known layers, not program code, so a data owner's node can build and train it safely."
        back={{ href: "/models", label: "My models" }}
      />
      <QueryView query={options}>
        {(known) =>
          from ? <Copy id={from} options={known} /> : <ModelForm key="new" options={known} />
        }
      </QueryView>
    </>
  );
}

function Copy({ id, options }: { id: string; options: DesignOptions }) {
  const model = useModel(id);
  return (
    <QueryView query={model}>
      {(original) => <ModelForm options={options} original={original} />}
    </QueryView>
  );
}

function ModelForm({ options, original }: { options: DesignOptions; original?: OwnModel }) {
  const router = useRouter();
  const client = useQueryClient();
  return (
    <Form
      className="max-w-none"
      schema={schema}
      defaults={{
        name: "",
        purpose: original?.purpose ?? "",
        design: toValues(original?.design ?? options.startingDesigns[0]!.design, options),
        startingWeights: null,
      }}
      submitLabel="Save model"
      actions={<ButtonLink href="/models">Cancel</ButtonLink>}
      onSubmit={async ({ design, ...values }) => {
        const model = await unwrap(
          api.POST("/api/models", { body: { ...values, design: toDesign(design, options) } }),
        );
        await client.invalidateQueries({ queryKey: ["models", "mine"] });
        router.push(`/models/${model.id}`);
      }}
    >
      {original && (
        <div className="mb-10">
          <Notice title={`Starts from the design of “${original.name}”`}>
            A saved model never changes, because owners approve one exact model. This becomes a new
            one. Its weights are not copied.
          </Notice>
        </div>
      )}
      <Designer options={options}>
        <FormPart
          title="Starting weights"
          about="Leave this empty to start from random values, as most models do."
        >
          <FileField
            name="startingWeights"
            label="Trained weights"
            optional
            accept=".npz"
            hint="Did you already train this design yourself? Download its PyTorch code, load your weights into it and call save(). Choose the .npz file that it writes."
          />
        </FormPart>
        <FormPart
          title="Name"
          about="A data owner reads both when you ask to train this model. The design is not shown to them."
        >
          <TextField name="name" label="Name of the model" hint="3 to 80 characters." />
          <TextArea
            name="purpose"
            label="What it is for"
            rows={4}
            hint="20 to 500 characters, without names or contact details."
          />
        </FormPart>
      </Designer>
    </Form>
  );
}
