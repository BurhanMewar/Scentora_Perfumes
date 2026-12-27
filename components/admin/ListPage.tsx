"use client";

import type { ReactNode } from "react";
import type { PaginationMeta } from "@/types/api";
import { Alert, DataTable, ListScreen, PageHeader, Pagination, SearchInput, TableCard, type Column, type InfiniteScroll } from "./ui";

/** Standard CMS list screen: header, optional search/toolbar, table with infinite scroll (`scroll`) or pagination (`onPage`). */
export default function ListPage<T extends object>({
  eyebrow,
  title,
  description,
  rows,
  columns,
  meta,
  isLoading,
  error,
  search,
  onSearch,
  onPage,
  toolbar,
  actions,
  rowKey,
  empty,
  children,
  scroll,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  rows: T[];
  columns: Column<T>[];
  meta?: PaginationMeta | null;
  isLoading?: boolean;
  error?: string | null;
  search?: string;
  onSearch?: (v: string) => void;
  onPage?: (page: number) => void;
  toolbar?: ReactNode;
  actions?: ReactNode;
  rowKey?: (row: T) => string;
  empty?: string;
  children?: ReactNode;
  /** From `useListPage(...).scroll`: rows append as the table box is scrolled. */
  scroll?: InfiniteScroll;
}) {
  return (
    <ListScreen>
      <PageHeader eyebrow={eyebrow} title={title} description={description} actions={actions} />
      {error ? (
        <div className="mb-4 shrink-0">
          <Alert>{error}</Alert>
        </div>
      ) : null}
      {children ? <div className="shrink-0">{children}</div> : null}
      <TableCard>
        {onSearch || toolbar ? (
          <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-[#ECE4D4] px-5 py-4">
            {onSearch ? <SearchInput value={search ?? ""} onChange={onSearch} /> : null}
            {toolbar}
          </div>
        ) : null}
        <DataTable rows={rows} columns={columns} isLoading={isLoading} rowKey={rowKey} empty={empty} scroll={scroll} />
        {onPage && !scroll ? <Pagination meta={meta ?? null} onPage={onPage} /> : null}
      </TableCard>
    </ListScreen>
  );
}
