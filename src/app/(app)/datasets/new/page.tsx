import type { Metadata } from "next";

import { RegisterDataset } from "@/features/datasets/dataset-form";

export const metadata: Metadata = { title: "Register a dataset" };

export default function Page() {
  return <RegisterDataset />;
}
