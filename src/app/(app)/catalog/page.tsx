import type { Metadata } from "next";

import { Catalog } from "@/features/catalog/catalog";

export const metadata: Metadata = { title: "Catalog" };

export default function Page() {
  return <Catalog />;
}
