import type { Metadata } from "next";

import { EditDataset } from "@/features/datasets/dataset-form";

export const metadata: Metadata = { title: "Edit dataset" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditDataset id={id} />;
}
