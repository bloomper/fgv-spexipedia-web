/*
 * Which spex the list of spex shows, kept in the address as ?show=<spex|revivals|all> so that the page stays
 * server-rendered and a filtered list can be linked to. Originals only (the default) leave the address bare.
 */

export const SHOWN = ["spex", "revivals", "all"] as const;

export type Shown = (typeof SHOWN)[number];

type Params = Record<string, string | string[] | undefined>;

const DEFAULT: Shown = "spex";

/** The choice in the address, or originals only for none or an unknown one. */
export function parseShown(params: Params): Shown {
  const value = Array.isArray(params.show) ? params.show[0] : params.show;

  return SHOWN.includes(value as Shown) ? (value as Shown) : DEFAULT;
}

/** The address of the list with another choice, keeping the rest of the address (the order). */
export function shownHref(path: string, params: Params, shown: Shown): string {
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    const v = Array.isArray(value) ? value[0] : value;

    if (key !== "show" && v !== undefined) {
      query.set(key, v);
    }
  }
  if (shown !== DEFAULT) {
    query.set("show", shown);
  }
  const search = query.toString();

  return search ? `${path}?${search}` : path;
}
