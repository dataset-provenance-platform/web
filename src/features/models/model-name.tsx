import Link from "next/link";

import type { ModelReference } from "@/lib/api/types";

/** An own model in the history of a job. The page of a deleted model does not exist any more. */
export function ModelName({ model }: { model: ModelReference }) {
  if (model.isDeleted) return <>{model.name} (deleted)</>;
  return (
    <Link href={`/models/${model.id}`} className="text-blue underline underline-offset-4">
      {model.name}
    </Link>
  );
}
