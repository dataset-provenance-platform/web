import type { Metadata } from "next";

import { SignIn } from "@/features/session/account-forms";

export const metadata: Metadata = { title: "Sign in" };

export default function Page() {
  return <SignIn />;
}
