"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { ApiError } from "@/lib/api/client";

import { Button, ButtonLink } from "./button";
import { Notice } from "./page";

export function ErrorNotice({ error }: { error: Error }) {
  const reference = error instanceof ApiError && error.status >= 500 ? error.reference : undefined;
  return (
    <Notice tone="bad" title={error.message}>
      {reference && (
        <p className="text-[15px]">
          Reference for an Administrator: <span className="font-mono text-sm">{reference}</span>
        </p>
      )}
    </Notice>
  );
}

/** Asking again does not bring these back. */
const isGone = (error: Error) => error instanceof ApiError && [404, 410].includes(error.status);

function Missing({ title }: { title: string }) {
  const router = useRouter();
  return (
    <section role="alert" className="rounded-card bg-pale p-8 xl:p-12">
      <h1 className="max-w-[20ch] text-[clamp(32px,3.6vw,48px)]">{title.replace(/\.$/, "")}</h1>
      <p className="mt-4 max-w-[56ch] text-muted">
        It may have been withdrawn, or the address is not correct.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button look="primary" onClick={() => router.back()}>
          Go back
        </Button>
        <ButtonLink href="/dashboard">Dashboard</ButtonLink>
      </div>
    </section>
  );
}

/** Loading, failed or ready: the three states of everything that is read from the backend. */
export function QueryView<T>({
  query,
  children,
}: {
  query: UseQueryResult<T, Error>;
  children: (data: T) => ReactNode;
}) {
  if (query.data !== undefined) {
    return (
      <>
        {query.isError && (
          <div className="mb-4">
            <Notice tone="wait">This may be out of date. {query.error.message}</Notice>
          </div>
        )}
        {children(query.data)}
      </>
    );
  }
  if (query.isError) {
    if (isGone(query.error)) return <Missing title={query.error.message} />;
    return (
      <div className="flex flex-col items-start gap-4">
        <ErrorNotice error={query.error} />
        <Button onClick={() => void query.refetch()}>Try again</Button>
      </div>
    );
  }
  return (
    <p role="status" className="py-10 text-muted">
      Loading…
    </p>
  );
}
