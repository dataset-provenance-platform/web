import type { Metadata } from "next";

import { User } from "@/features/admin/users";

export const metadata: Metadata = { title: "User" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <User id={id} />;
}
