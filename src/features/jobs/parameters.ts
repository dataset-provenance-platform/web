import { z } from "zod";

import type { Template, TrainingMode } from "@/lib/api/types";

/** The settings of a training template, in the order they are shown. */
const PARAMETERS = {
  "Compute-to-Data": ["epochs", "learningRate", "batchSize"],
  "Federated Learning": ["rounds", "localEpochs", "learningRate", "batchSize"],
} as const satisfies Record<TrainingMode, readonly string[]>;

export type Parameter = (typeof PARAMETERS)[TrainingMode][number];

export const parameterLabels: Record<Parameter, { label: string; hint: string }> = {
  epochs: { label: "Epochs", hint: "How often the model sees all training examples." },
  rounds: { label: "Rounds", hint: "How often the nodes' updates are combined." },
  localEpochs: { label: "Epochs per round", hint: "Training on each node between two rounds." },
  learningRate: { label: "Learning rate", hint: "The size of each correction." },
  batchSize: { label: "Batch size", hint: "Examples used for one correction." },
};

export const parametersOf = (mode: TrainingMode): readonly Parameter[] => PARAMETERS[mode];

export const parameterLabel = (name: string) =>
  name in parameterLabels ? parameterLabels[name as Parameter].label : name;

/** The template's bounds as field rules (FR-079b). The backend applies them again. */
export function jobSchema(mode: TrainingMode, templates: Template[]) {
  const [least, most] = mode === "Federated Learning" ? [3, 5] : [1, 1];
  const howMany =
    most === 1 ? "Choose one approved request." : `Choose ${least} to ${most} approved requests.`;
  return z
    .object({
      requestIds: z
        .union([z.string(), z.array(z.string())])
        .nullish()
        .transform((chosen) => [chosen ?? []].flat().filter(Boolean))
        .refine((chosen) => chosen.length >= least && chosen.length <= most, howMany),
      templateId: z.string("Choose a template.").min(1, "Choose a template."),
      hyperparameters: z.record(z.string(), z.coerce.number<string | number>()),
    })
    .superRefine((form, context) => {
      const template = templates.find((item) => item.id === form.templateId);
      if (!template) return;
      for (const name of parametersOf(mode)) {
        const { minimum = 0, maximum = 0 } = template.bounds[name] ?? {};
        const value = form.hyperparameters[name];
        const isWhole = name !== "learningRate";
        if (
          value === undefined ||
          !(value >= minimum && value <= maximum) ||
          (isWhole && !Number.isInteger(value))
        ) {
          context.addIssue({
            code: "custom",
            path: ["hyperparameters", name],
            message: `Enter ${isWhole ? "a whole number" : "a number"} from ${minimum} to ${maximum}.`,
          });
        }
      }
    });
}
