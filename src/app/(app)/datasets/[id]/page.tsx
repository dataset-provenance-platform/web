import type { Metadata } from "next";

import { OwnDataset } from "@/features/datasets/own-dataset";

export const metadata: Metadata = { title: "Dataset" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OwnDataset id={id} />;
}
