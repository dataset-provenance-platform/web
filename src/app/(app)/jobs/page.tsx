import type { Metadata } from "next";

import { JobList } from "@/features/jobs/job-list";

export const metadata: Metadata = { title: "Training jobs" };

export default function Page() {
  return <JobList />;
}
