import type { ReactNode } from "react";

import { Facts } from "@/components/ui/page";
import { TileField } from "@/components/ui/tiles";
import type { Role } from "@/lib/api/types";

type IdentityCardProps = {
  account: { pseudonym: string; role: Role };
  facts: [string, ReactNode][];
};

/** A person's two sides: the pseudonym that everybody sees, and what stays hidden. */
export function IdentityCard({ account, facts }: IdentityCardProps) {
  return (
    <section className="overflow-hidden rounded-card border border-line">
      <div className="relative overflow-hidden bg-pale p-7 xl:p-8">
        <TileField className="absolute inset-y-0 right-0 h-full w-2/5 [mask-image:linear-gradient(to_left,#000,transparent_90%)]" />
        <div className="relative">
          <p className="text-sm text-muted">What others see</p>
          <p className="mt-12 font-serif text-[44px] leading-none tracking-tight">
            {account.pseudonym}
          </p>
          <p className="mt-3">{account.role}</p>
        </div>
      </div>
      <div className="p-7 xl:p-8">
        <h2 className="mb-6 text-[28px]">Hidden from other users</h2>
        <Facts items={facts} />
      </div>
    </section>
  );
}
