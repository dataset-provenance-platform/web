import type { Metadata } from "next";

import { OwnRequests } from "@/features/requests/request-lists";

export const metadata: Metadata = { title: "My requests" };

export default function Page() {
  return <OwnRequests />;
}
