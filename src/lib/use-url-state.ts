"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** Filters and page numbers live in the address, so a list can be reloaded or shared. */
export function useUrlState() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const set = (changes: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams(params);
    // A new filter starts again at the first page.
    if (!("page" in changes)) next.delete("page");
    for (const [name, value] of Object.entries(changes)) {
      if (value === undefined || value === "" || (name === "page" && value === 1))
        next.delete(name);
      else next.set(name, String(value));
    }
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  return {
    get: (name: string) => params.get(name) ?? undefined,
    page: Math.max(1, Number(params.get("page")) || 1),
    set,
  };
}
