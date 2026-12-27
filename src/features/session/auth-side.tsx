import type { ReactNode } from "react";

import { PseudonymTiles, TileField } from "@/components/ui/tiles";
import type { Role } from "@/lib/api/types";
import { cn } from "@/lib/cn";

/** The right half of the pages before sign-in, on wide windows. It stays while the form scrolls. */
export function AuthSide({ children }: { children: ReactNode }) {
  return (
    <aside className="fixed inset-y-4 right-4 flex w-[calc(50%-1rem)] flex-col overflow-hidden rounded-card bg-pale max-lg:hidden">
      <TileField className="min-h-0 w-full flex-1 [mask-image:linear-gradient(to_bottom,#000_45%,transparent)]" />
      <div className="p-10 xl:p-14">{children}</div>
    </aside>
  );
}

const PREFIX: Partial<Record<Role, string>> = { "Dataset Owner": "OWN", Researcher: "RES" };

type IdentityPreviewProps = {
  role?: Role;
  /** Known after the account is created. */
  pseudonym?: string;
  hidden: [label: string, value?: string][];
};

/** What other users will see of a new account, and what they will not. */
export function IdentityPreview({ role, pseudonym, hidden }: IdentityPreviewProps) {
  const expected = `${(role && PREFIX[role]) ?? "   "}-      `;
  return (
    <>
      <p className="mb-4 text-sm text-muted">What others will see</p>
      <PseudonymTiles text={pseudonym ?? expected} />
      <p className="mt-10 mb-2 text-sm text-muted">What stays hidden</p>
      <dl>
        {hidden.map(([label, value]) => (
          <div
            key={label}
            className="flex items-center justify-between gap-6 border-b border-field/40 py-3 last:border-b-0"
          >
            <dt>{label}</dt>
            <dd
              className={cn(
                "rounded-[3px] border border-ink px-2.5 text-sm leading-6 transition-[min-width]",
                value && "bg-ink text-white",
              )}
              // The bar grows with the typed text, but never shows it.
              style={{ minWidth: `${Math.min(value?.length ?? 0, 26)}ch` }}
            >
              Hidden
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}
