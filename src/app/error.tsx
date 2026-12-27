"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto grid max-w-xl justify-items-start gap-5 px-6 py-20">
      <h1 className="text-[44px]">Something went wrong on this page</h1>
      <p className="text-muted">Nothing was changed. Try to open the page again.</p>
      <Button onClick={reset}>Try again</Button>
    </main>
  );
}
