import type { Metadata } from "next";

import { EvaluationPage } from "@/features/admin/evaluation";

export const metadata: Metadata = { title: "Evaluation" };

export default function Page() {
  return <EvaluationPage />;
}
