import type { Metadata } from "next";

import { OwnRequest } from "@/features/requests/own-request";

export const metadata: Metadata = { title: "Access request" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OwnRequest id={id} />;
}
