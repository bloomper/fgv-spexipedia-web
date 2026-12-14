/** Unresolved credits shown on one page of `/manage/credits`. */
export const CREDITS_PAGE_SIZE = 100;

const PATH = "/manage/credits";
const MAX_PAGE = 10_000;

/**
 * The page asked for in the address, counted from 1; anything else is the first page.
 */
export function creditsPageOf(param: string | string[] | undefined): number {
  const value = Array.isArray(param) ? param[0] : param;
  const page = value && /^\d+$/.test(value) ? Number(value) : 1;

  return page >= 1 && page <= MAX_PAGE ? page : 1;
}

/**
 * The address of a page of unresolved credits; the first has no parameter.
 */
export function creditsPageHref(page: number): string {
  return page > 1 ? `${PATH}?page=${page}` : PATH;
}
