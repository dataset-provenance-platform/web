import type { Metadata } from "next";

import { NewModel } from "@/features/models/new-model";

export const metadata: Metadata = { title: "Design a model" };

export default function Page() {
  return <NewModel />;
}
