import type { Metadata } from "next";

import { CreateAccount } from "@/features/session/account-forms";

export const metadata: Metadata = { title: "Create account" };

export default function Page() {
  return <CreateAccount />;
}
