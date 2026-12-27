import type { Metadata } from "next";

import { Nodes } from "@/features/admin/nodes";

export const metadata: Metadata = { title: "Data-owner nodes" };

export default function Page() {
  return <Nodes />;
}
