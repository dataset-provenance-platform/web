import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

import { Button } from "./button";
import { Icon } from "./icon";
import { Empty } from "./page";
import { DatasetMark } from "./tiles";

export type Column<Row> = {
  title: string;
  cell: (row: Row) => ReactNode;
  /** Numbers line up on the right. */
  numeric?: boolean;
  /** Hidden on narrow windows, where the details page still shows it. */
  wide?: boolean;
};

type TableProps<Row> = {
  label: string;
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
  empty: ReactNode;
  /** Without its own frame, inside a panel. */
  bare?: boolean;
};

export function Table<Row>({ label, columns, rows, rowKey, empty, bare }: TableProps<Row>) {
  if (rows.length === 0) return <Empty>{empty}</Empty>;
  const style = (column: Column<Row>) =>
    cn(
      column.numeric && "text-right whitespace-nowrap tabular-nums",
      column.wide && "hidden xl:table-cell",
      bare ? "px-3 first:pl-0 last:pr-0" : "px-3 first:pl-6 last:pr-6",
    );
  return (
    <div className={cn(!bare && "overflow-hidden rounded-card border border-line")}>
      <table className="w-full text-sm">
        <caption className="sr-only">{label}</caption>
        <thead>
          <tr className={cn("border-b border-line text-left text-muted", !bare && "bg-soft")}>
            {columns.map((column) => (
              <th
                key={column.title}
                scope="col"
                className={cn("text-[13px] font-normal", bare ? "pb-3" : "py-3.5", style(column))}
              >
                {column.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              className={cn(
                "border-b border-line last:border-b-0",
                !bare && "transition-colors hover:bg-soft/70",
              )}
            >
              {columns.map((column) => (
                <td
                  key={column.title}
                  className={cn(bare ? "py-3" : "py-4", "[overflow-wrap:anywhere]", style(column))}
                >
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type RowTitleProps = {
  href: string;
  children: ReactNode;
  note?: ReactNode;
  /** Shows the picture of this dataset in front of the title. */
  datasetId?: string;
};

/** The first cell of a list: what the row is, and the link to its page. */
export function RowTitle({ href, children, note, datasetId }: RowTitleProps) {
  return (
    <div className="flex items-center gap-4">
      {datasetId && <DatasetMark id={datasetId} className="size-11" />}
      <div className="min-w-0">
        <Link
          href={href}
          className="font-serif text-[19px] leading-snug tracking-tight decoration-1 underline-offset-4 hover:underline"
        >
          {children}
        </Link>
        {note && <div className="text-[13px] text-muted">{note}</div>}
      </div>
    </div>
  );
}

type PaginationProps = {
  page: number;
  pageSize?: number;
  total: number;
  onChange: (page: number) => void;
};

export function Pagination({ page, pageSize = 20, total, onChange }: PaginationProps) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages === 1 && page === 1) return null;
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-4">
      <Button small disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <Icon name="back" className="size-4" />
        Previous
      </Button>
      <span aria-live="polite" className="text-sm text-muted">
        Page {page} of {pages}
      </span>
      <Button small disabled={page >= pages} onClick={() => onChange(page + 1)}>
        Next
        <Icon name="arrow" className="size-4" />
      </Button>
    </nav>
  );
}
