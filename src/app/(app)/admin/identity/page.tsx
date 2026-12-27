import type { Metadata } from "next";

import { IdentityLookup } from "@/features/admin/identity-lookup";

export const metadata: Metadata = { title: "Identity lookup" };

export default function Page() {
  return <IdentityLookup />;
}
