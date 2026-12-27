import type { Metadata } from "next";

import { Provenance } from "@/features/provenance/provenance";

export const metadata: Metadata = { title: "Provenance" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Provenance datasetId={id} />;
}
