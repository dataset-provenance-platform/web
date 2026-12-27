import type { Metadata } from "next";

import { JobMonitor } from "@/features/jobs/job-monitor";

export const metadata: Metadata = { title: "Training job" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <JobMonitor id={id} />;
}
