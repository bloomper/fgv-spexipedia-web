import { posterAddress } from "@/lib/http/posters";

/**
 * A spex' poster at an address that stays the same when the poster is replaced: `/api/posters/1997-ali-baba` leads to
 * the current one's thumbnail on the media server. For the other applications, whose theme menu shows the posters
 * (`@bloomper/fgv-web-ui`). Public, like the posters.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const address = await posterAddress((await params).slug, process.env.API_GRAPHQL_ENDPOINT);

    return address
      ? new Response(null, { status: 302, headers: { Location: address, "Cache-Control": "public, max-age=3600" } })
      : new Response(null, { status: 404, headers: { "Cache-Control": "public, max-age=300" } });
  } catch (error) {
    console.error("Could not look up a poster:", error);

    return new Response(null, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
