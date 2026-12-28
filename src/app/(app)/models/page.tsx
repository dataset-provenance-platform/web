import type { Metadata } from "next";

import { ModelList } from "@/features/models/model-list";

export const metadata: Metadata = { title: "My models" };

export default function Page() {
  return <ModelList />;
}
