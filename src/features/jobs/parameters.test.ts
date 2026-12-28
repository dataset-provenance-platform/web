import { describe, expect, it } from "vitest";

import type { Template } from "@/lib/api/types";

import { jobSchema } from "./parameters";

const templates: Template[] = [
  {
    id: "text-cnn",
    name: "Text CNN",
    version: "1.0",
    description: "",
    modes: ["Compute-to-Data", "Federated Learning"],
    bounds: {
      epochs: { minimum: 1, maximum: 20, default: 8 },
      rounds: { minimum: 1, maximum: 10, default: 5 },
      localEpochs: { minimum: 1, maximum: 5, default: 2 },
      learningRate: { minimum: 0.0001, maximum: 0.1, default: 0.01 },
      batchSize: { minimum: 8, maximum: 128, default: 32 },
    },
    needsModel: false,
  },
];

const c2d = (changes = {}) =>
  jobSchema("Compute-to-Data", templates).safeParse({
    requestIds: "a",
    templateId: "text-cnn",
    hyperparameters: { epochs: "8", learningRate: "0.01", batchSize: "32" },
    ...changes,
  });

describe("the training job form", () => {
  it("accepts values inside the bounds and turns them into numbers", () => {
    expect(c2d().data).toEqual({
      requestIds: ["a"],
      templateId: "text-cnn",
      hyperparameters: { epochs: 8, learningRate: 0.01, batchSize: 32 },
    });
  });

  it.each([
    ["epochs", { epochs: 21, learningRate: 0.01, batchSize: 32 }],
    ["epochs", { epochs: 1.5, learningRate: 0.01, batchSize: 32 }],
    ["learningRate", { epochs: 8, learningRate: "", batchSize: 32 }],
  ])("shows a problem with %s beside that field", (name, hyperparameters) => {
    expect(c2d({ hyperparameters }).error?.issues[0]?.path).toEqual(["hyperparameters", name]);
  });

  it("needs three to five requests for federated learning and one otherwise", () => {
    const federated = (requestIds: string[]) =>
      jobSchema("Federated Learning", templates).safeParse({
        requestIds,
        templateId: "text-cnn",
        hyperparameters: { rounds: 5, localEpochs: 2, learningRate: 0.01, batchSize: 32 },
      }).success;
    expect(federated(["a", "b"])).toBe(false);
    expect(federated(["a", "b", "c"])).toBe(true);
    expect(federated(["a", "b", "c", "d", "e", "f"])).toBe(false);
    expect(c2d({ requestIds: null }).success).toBe(false);
  });
});
