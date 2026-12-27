import type { Metadata } from "next";

import { CreateJob } from "@/features/jobs/create-job";

export const metadata: Metadata = { title: "Create training job" };

export default function Page() {
  return <CreateJob />;
}
