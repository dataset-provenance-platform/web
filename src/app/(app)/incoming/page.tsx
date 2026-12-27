import type { Metadata } from "next";

import { IncomingRequests } from "@/features/requests/request-lists";

export const metadata: Metadata = { title: "Incoming requests" };

export default function Page() {
  return <IncomingRequests />;
}
