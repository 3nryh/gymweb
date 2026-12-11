import { z } from "zod";

/** Query-string schema: values arrive as text, parsePagination turns them into numbers. */
export const paginationQuerySchema = z.object({
  page: z.string().optional(),
  pageSize: z.string().optional(),
});

export type Pagination = { page: number; pageSize: number; offset: number };

export function parsePagination(
  query: { page?: string; pageSize?: string },
  defaults: { pageSize: number; maxPageSize: number } = { pageSize: 20, maxPageSize: 100 },
): Pagination {
  const pageNum = Number.parseInt(query.page ?? "", 10);
  const sizeNum = Number.parseInt(query.pageSize ?? "", 10);

  const page = Number.isFinite(pageNum) && pageNum >= 1 ? pageNum : 1;
  const pageSize =
    Number.isFinite(sizeNum) && sizeNum >= 1 ? Math.min(sizeNum, defaults.maxPageSize) : defaults.pageSize;

  return { page, pageSize, offset: (page - 1) * pageSize };
}

export function pageMeta(total: number, p: Pagination) {
  return {
    page: p.page,
    pageSize: p.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / p.pageSize)),
  };
}
