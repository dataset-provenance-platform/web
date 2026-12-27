import type { Metadata } from "next";

import { AllDatasetJobs } from "@/features/datasets/dataset-jobs";

export const metadata: Metadata = { title: "Training on my data" };

export default function Page() {
  return <AllDatasetJobs />;
}
