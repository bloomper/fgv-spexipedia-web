/**
 * Addresses of the old MediaWiki that Spexipedia replaced: `/<Title>` and `/index.php?title=<Title>`. The proxy answers
 * them with a real HTTP redirect (permanent to the page that replaced the title, else temporary to a search), which a
 * page cannot once it has started streaming.
 */

/** The first path segments that are Spexipedia's own, which are never old titles. */
const OWN = new Set([
  "",
  "spex",
  "numbers",
  "books",
  "categories",
  "recordings",
  "articles",
  "search",
  "manage",
  "admin",
  "about",
  "support",
  "api",
  "stats",
  "login-error",
  "no-access",
  "sitemap.xml",
  "robots.txt",
  "manifest.webmanifest",
  "favicon.ico",
  "icon.svg",
  "_next",
]);

/**
 * Addresses that scanners try (files, dot folders, WordPress), which were never wiki titles: they get no lookup in the
 * server. Titles with dots ("H.C. Andersen") still are titles; only these endings are left out.
 */
const PROBE =
  /(^|\/)(\.|wp-)|\.(php\d?|aspx?|jsp|cgi|env|ini|conf|sql|bak|old|zip|t?gz|rar|xml|json|js|css|map|txt|ico|png|jpe?g|gif|svg|webp|ya?ml|log|git)$/i;

/**
 * The old title an address asks for, or null when the address is one of Spexipedia's own.
 */
export function oldWikiTitle(pathname: string, search: URLSearchParams): string | null {
  const segments = pathname.split("/").slice(1);

  if (OWN.has(segments[0] ?? "")) {
    return null;
  }
  let raw: string;

  try {
    raw = segments[0] === "index.php" ? (search.get("title") ?? "") : segments.map(decodeURIComponent).join("/");
  } catch {
    return null;
  }
  if (segments[0] !== "index.php" && PROBE.test(raw)) {
    return null;
  }
  const title = raw.replace(/_/g, " ").trim();

  return title && title.length <= 255 ? title : null;
}

/**
 * Asks the server for the page that replaced the title, as a visitor. Null when there is none or the server cannot be
 * reached; only a path in this site is accepted.
 */
export async function lookupRedirect(title: string, endpoint: string | undefined): Promise<string | null> {
  if (!endpoint) {
    return null;
  }
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: "query RedirectLookup($title: String!) { redirect(title: $title) }",
        variables: { title },
      }),
      signal: AbortSignal.timeout(3000),
    });
    const target = ((await response.json()) as { data?: { redirect?: string | null } }).data?.redirect;

    return typeof target === "string" && /^\/(?!\/)[^\s\\]*$/.test(target) ? target : null;
  } catch {
    return null;
  }
}

const UUID = "([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})";
const SPEX_BY_ID = new RegExp(`^/spex/${UUID}/?$`, "i");
const NUMBER_BY_ID = new RegExp(`^/numbers/${UUID}/?$`, "i");

/**
 * The other applications link to a spex by its id, and to a number by its id (`/numbers/<id>`); the page lives at the
 * spex's slug, a number at its anchor there. The address to send them on to, or null when the path is not one or the
 * server does not know the id (the page then says not found). A real redirect keeps the anchor, which a page that has
 * started streaming cannot.
 */
export async function spexAddressById(pathname: string, endpoint: string | undefined): Promise<string | null> {
  const spexId = SPEX_BY_ID.exec(pathname)?.[1];
  const numberId = spexId ? undefined : NUMBER_BY_ID.exec(pathname)?.[1];

  if ((!spexId && !numberId) || !endpoint) {
    return null;
  }
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        spexId
          ? { query: "query SpexSlug($id: ID!) { spex(id: $id) { slug } }", variables: { id: spexId } }
          : {
              query: "query NumberSpexSlug($id: ID!) { number(id: $id) { id spex { slug } } }",
              variables: { id: numberId },
            }
      ),
      signal: AbortSignal.timeout(3000),
    });
    const data = (
      (await response.json()) as {
        data?: { spex?: { slug?: string } | null; number?: { id?: string; spex?: { slug?: string } | null } | null };
      }
    ).data;
    // A merged number answers with the one it was merged into
    const slug = spexId ? data?.spex?.slug : data?.number?.spex?.slug;
    const anchor =
      numberId && typeof data?.number?.id === "string" && new RegExp(`^${UUID}$`, "i").test(data.number.id)
        ? `#number-${data.number.id}`
        : "";

    return typeof slug === "string" && /^[a-z0-9-]+$/.test(slug) ? `/spex/${slug}${anchor}` : null;
  } catch {
    return null;
  }
}
