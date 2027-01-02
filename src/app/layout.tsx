import type { Metadata } from "next";
import { headers } from "next/headers";
import type { ReactNode } from "react";

import { Providers } from "@/components/providers";

import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Dataset Provenance", template: "%s · Dataset Provenance" },
  description:
    "Register Ethiopian datasets, license them, and train models on them without copying the data.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Reading the request headers renders every page per request, so Next.js can stamp the
  // Content-Security-Policy nonce (set in `src/proxy.ts`) onto its own scripts. Without this the
  // pages would be built once with no nonce and the policy would block their scripts.
  await headers();

  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
