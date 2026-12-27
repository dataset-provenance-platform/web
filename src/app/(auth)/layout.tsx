import Link from "next/link";
import { type ReactNode, Suspense } from "react";

/** The form stands on the left. Each page puts its own AuthSide on the right. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="workspace flex min-h-screen flex-col bg-white lg:pr-[50%]">
      <header className="px-6 pt-7 lg:px-10">
        <Link href="/" className="font-serif text-[22px] font-medium tracking-tight">
          Dataset Provenance
        </Link>
      </header>
      <main className="mx-auto my-auto w-full max-w-[33rem] px-6 py-12">
        <Suspense>{children}</Suspense>
      </main>
    </div>
  );
}
