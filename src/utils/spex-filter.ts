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
