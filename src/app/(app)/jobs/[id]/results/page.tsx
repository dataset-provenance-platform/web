import type { Metadata } from "next";

import { JobResults } from "@/features/jobs/job-results";

export const metadata: Metadata = { title: "Results" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <JobResults id={id} />;
}
