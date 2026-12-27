import type { Metadata } from "next";

import { BlockchainRecords } from "@/features/admin/records";

export const metadata: Metadata = { title: "Blockchain records" };

export default function Page() {
  return <BlockchainRecords />;
}
