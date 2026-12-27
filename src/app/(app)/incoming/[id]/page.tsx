import type { Metadata } from "next";

import { ReviewRequest } from "@/features/requests/review-request";

export const metadata: Metadata = { title: "Review request" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ReviewRequest id={id} />;
}
