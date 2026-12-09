import { getTranslations } from "next-intl/server";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

type Props = { base: string; page: number; pageCount: number };

/** Previous / next links for the questions list; the page lives in the URL (`?page=`). Hidden for one page. */
export async function QuestionPagination({ base, page, pageCount }: Props): Promise<React.JSX.Element | null> {
  if (pageCount <= 1) return null;
  const t = await getTranslations("practice");
  const href = (target: number): string => (target <= 1 ? base : `${base}?page=${target}`);
  return (
    <Pagination aria-label={t("pagesLabel")} className="justify-between">
      <PaginationContent className="w-full justify-between gap-3">
        <PaginationItem>
          {page > 1 ? (
            <PaginationPrevious
              href={href(page - 1)}
              text={t("previousPage")}
              aria-label={t("previousPageLabel")}
              className="h-11 px-4"
            />
          ) : null}
        </PaginationItem>
        <PaginationItem>
          <span className="text-sm tabular-nums text-muted-foreground" aria-current="page">
            {t("pageOf", { page, pages: pageCount })}
          </span>
        </PaginationItem>
        <PaginationItem>
          {page < pageCount ? (
            <PaginationNext
              href={href(page + 1)}
              text={t("nextPage")}
              aria-label={t("nextPageLabel")}
              className="h-11 px-4"
            />
          ) : null}
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
