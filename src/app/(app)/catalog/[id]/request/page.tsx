import type { Metadata } from "next";

import { RequestAccess } from "@/features/requests/request-form";

export const metadata: Metadata = { title: "Request access" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RequestAccess datasetId={id} />;
}
