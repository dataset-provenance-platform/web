import type { Metadata } from "next";

import { LicenseTemplates } from "@/features/admin/license-templates";

export const metadata: Metadata = { title: "License templates" };

export default function Page() {
  return <LicenseTemplates />;
}
