/**
 * The address of a spex' poster as a thumbnail, as a visitor sees it: null when there is no such spex or it has no
 * poster. A slug the spex had before does as well.
 */
export async function posterAddress(slug: string, endpoint: string | undefined): Promise<string | null> {
  if (!endpoint || !/^[a-z0-9-]{1,255}$/.test(slug)) {
    return null;
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: "query SpexPoster($id: ID!) { spex(id: $id) { poster { thumbnailUrl } } }",
      variables: { id: slug },
    }),
    signal: AbortSignal.timeout(3000),
  });

  if (!response.ok) {
    throw new Error(`The API answered ${response.status}`);
  }

  const { data } = (await response.json()) as {
    data?: { spex?: { poster?: { thumbnailUrl?: string } | null } | null } | null;
  };
  const address = data?.spex?.poster?.thumbnailUrl;

  return typeof address === "string" && /^https?:\/\//.test(address) ? address : null;
}
