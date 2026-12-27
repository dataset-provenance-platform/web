"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import type { FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { FilterSelect } from "@/components/ui/filter";
import { Empty, PageHead } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { Pagination } from "@/components/ui/table";
import { DatasetMark } from "@/components/ui/tiles";
import { api, unwrap } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { formatDate, formatNumber, plural } from "@/lib/format";
import { useUrlState } from "@/lib/use-url-state";

type Language = components["schemas"]["Language"];
type Sort = components["schemas"]["Sort"];

const sorts = [
  { value: "newest", label: "Newest first" },
  { value: "title", label: "Title" },
  { value: "examples", label: "Most examples" },
];

/** Search over all Active datasets (FR-037 to FR-040). */
export function Catalog() {
  const url = useUrlState();
  const query = {
    keyword: url.get("keyword"),
    language: url.get("language") as Language | undefined,
    subject: url.get("subject"),
    license: url.get("license"),
    minExamples: url.get("minExamples") ? Number(url.get("minExamples")) : undefined,
    sort: (url.get("sort") as Sort | undefined) ?? "newest",
    page: url.page,
  };
  const results = useQuery({
    queryKey: ["catalog", query],
    queryFn: () => unwrap(api.GET("/api/catalog", { params: { query } })),
    placeholderData: keepPreviousData,
  });
  const filters = useQuery({
    queryKey: ["catalog", "filters"],
    queryFn: () => unwrap(api.GET("/api/catalog/filters")),
    staleTime: 60_000,
  });
  const isFiltered = ["keyword", "language", "subject", "license", "minExamples"].some(url.get);

  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    url.set({
      keyword: String(data.get("keyword")).trim(),
      minExamples: String(data.get("minExamples")),
    });
  };

  return (
    <>
      <PageHead
        title="Catalog"
        lead="Descriptions of registered datasets. The data itself stays with its owners."
      />
      <form
        role="search"
        onSubmit={search}
        // Rebuilds the inputs when the address changes, for example with the Back button.
        key={`${query.keyword}|${query.minExamples}`}
        className="mb-8 grid items-end gap-x-6 gap-y-4 rounded-card bg-pale p-6 sm:grid-cols-[minmax(0,1fr)_10rem_auto] xl:p-7"
      >
        <label className="text-sm text-muted">
          Title or description
          <input
            name="keyword"
            type="search"
            maxLength={100}
            defaultValue={query.keyword}
            className="mt-1 w-full border-b border-field bg-transparent pb-1.5 font-serif text-[26px] tracking-tight text-ink outline-none hover:border-ink focus:border-blue"
          />
        </label>
        <label className="text-sm text-muted">
          Examples, at least
          <input
            name="minExamples"
            type="number"
            min={0}
            defaultValue={query.minExamples}
            className="mt-1 w-full border-b border-field bg-transparent pb-1.5 font-serif text-[26px] tracking-tight text-ink outline-none hover:border-ink focus:border-blue"
          />
        </label>
        <Button type="submit" look="primary">
          Search
        </Button>
      </form>
      <div className="grid items-start gap-x-8 gap-y-6 xl:grid-cols-[13.5rem_minmax(0,1fr)]">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:sticky xl:top-24 xl:grid-cols-1">
          <FilterSelect
            label="Language"
            value={query.language}
            options={filters.data?.languages}
            onChange={(language) => url.set({ language })}
          />
          <FilterSelect
            label="Subject area"
            value={query.subject}
            options={filters.data?.subjects}
            onChange={(subject) => url.set({ subject })}
          />
          <FilterSelect
            label="License"
            value={query.license}
            options={filters.data?.licenses}
            onChange={(license) => url.set({ license })}
          />
          <FilterSelect
            label="Sort by"
            value={query.sort}
            options={sorts}
            all={false}
            onChange={(sort) => url.set({ sort })}
          />
        </div>
        <div className="min-w-0">
          <QueryView query={results}>
            {(data) => (
              <>
                <p aria-live="polite" className="mb-4 flex flex-wrap gap-4 text-sm text-muted">
                  {plural(data.total, "dataset")}
                  {isFiltered && (
                    <Link href="/catalog" className="text-blue underline underline-offset-4">
                      Clear all filters
                    </Link>
                  )}
                </p>
                {data.items.length === 0 ? (
                  <Empty>
                    {isFiltered
                      ? "No dataset meets all of these filters."
                      : "No datasets are registered yet."}
                  </Empty>
                ) : (
                  <ul className="grid gap-5 md:grid-cols-2">
                    {data.items.map((item) => (
                      <DatasetCard key={item.id} item={item} />
                    ))}
                  </ul>
                )}
                <Pagination {...data} onChange={(page) => url.set({ page })} />
              </>
            )}
          </QueryView>
        </div>
      </div>
    </>
  );
}

function DatasetCard({ item }: { item: components["schemas"]["CatalogItem"] }) {
  return (
    <li className="group relative flex flex-col rounded-card border border-line p-6 transition-colors hover:border-ink">
      <div className="flex items-start justify-between gap-4">
        <DatasetMark id={item.id} className="size-20" />
        <span className="text-right text-[13px] text-muted">
          <span className="block text-ink">{item.ownerPseudonym}</span>v{item.versionNo},{" "}
          {formatDate(item.registeredAt)}
        </span>
      </div>
      <h2 className="mt-5 text-[26px]">
        <Link
          href={`/catalog/${item.id}`}
          className="break-words decoration-1 underline-offset-4 group-hover:underline after:absolute after:inset-0 after:rounded-card"
        >
          {item.title}
        </Link>
      </h2>
      <p className="mt-2 mb-6 line-clamp-3 text-sm break-words text-muted">{item.excerpt}</p>
      <dl className="mt-auto grid grid-cols-[auto_minmax(0,1fr)] items-end gap-x-6 border-t border-line pt-4">
        <div>
          <dt className="text-[13px] text-muted">Examples</dt>
          <dd className="font-serif text-[26px] leading-tight">
            {formatNumber(item.exampleCount)}
          </dd>
        </div>
        <div className="text-right text-[13px]">
          <dt className="sr-only">Languages, subject and license</dt>
          <dd>
            {item.languages.join(", ")}, {item.subjectArea.toLowerCase()}
            <span className="block text-muted">{item.licenseName}</span>
          </dd>
        </div>
      </dl>
    </li>
  );
}
