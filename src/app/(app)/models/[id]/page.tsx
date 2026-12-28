import type { Metadata } from "next";

import { ModelPage } from "@/features/models/model-page";

export const metadata: Metadata = { title: "Own model" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ModelPage id={id} />;
}
