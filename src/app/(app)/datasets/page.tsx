import type { Metadata } from "next";

import { OwnDatasets } from "@/features/datasets/own-datasets";

export const metadata: Metadata = { title: "My datasets" };

export default function Page() {
  return <OwnDatasets />;
}
