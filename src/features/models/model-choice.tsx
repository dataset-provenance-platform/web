"use client";

import Link from "next/link";
import { useFormContext, useWatch } from "react-hook-form";

import { Choices, SelectField } from "@/components/ui/form";

import { useModels } from "./queries";

/** Which model an access request is about: the installed ones, or also one own model (OM-01). */
export function ModelChoice() {
  const { control } = useFormContext<{ model: string }>();
  const isOwn = useWatch({ control, name: "model" }) === "own";
  const models = useModels();
  const hasNone = models.data?.length === 0;
  return (
    <>
      <Choices
        name="model"
        label="Model"
        hint={
          hasNone && (
            <>
              To train a model of your own,{" "}
              <Link href="/models/new" className="text-blue underline underline-offset-4">
                design one
              </Link>{" "}
              first. You can also ask for it later, when your access is approved.
            </>
          )
        }
        options={[
          {
            value: "installed",
            label: "An installed model",
            description: "Ready to use on every node. You choose which one when you start a job.",
          },
          {
            value: "own",
            disabled: hasNone,
            label: "A model that I designed",
            description:
              "The owner sees its name, purpose and size, never its design, and decides about it too. You can still use the installed models.",
          },
        ]}
      />
      {isOwn && (
        <SelectField
          name="modelId"
          label="Your model"
          options={(models.data ?? []).map(({ id, name }) => ({ value: id, label: name }))}
        />
      )}
    </>
  );
}
