import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/posters/[slug]/route";

const POSTER = "https://spexipedia.example.org/media/images/01a2705f-4188-7ecd-ae1d-b719636f8ce6/thumbnail.webp";
const upstream = vi.fn();
const get = (slug: string) => GET(new Request("http://web/api/posters/x"), { params: Promise.resolve({ slug }) });
const answer = (data: unknown) => upstream.mockResolvedValue(Response.json({ data }));

beforeEach(() => {
  vi.stubEnv("API_GRAPHQL_ENDPOINT", "http://api/graphql");
  vi.stubGlobal("fetch", upstream);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  upstream.mockReset();
});

describe("a spex' poster", () => {
  it("is where the spex' current poster is, asked for as a visitor", async () => {
    answer({ spex: { poster: { thumbnailUrl: POSTER } } });

    const response = await get("1997-ali-baba");

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(POSTER);
    expect(response.headers.get("cache-control")).toBe("public, max-age=3600");
    expect(JSON.parse(upstream.mock.calls[0][1].body).variables).toEqual({ id: "1997-ali-baba" });
    expect(upstream.mock.calls[0][1].headers).not.toHaveProperty("Authorization");
  });

  it("is not found without a poster, without the spex, or at an address that is no slug", async () => {
    answer({ spex: { poster: null } });
    expect((await get("2026-abraham-lincoln")).status).toBe(404);
    answer({ spex: null });
    expect((await get("1900-nobody")).status).toBe(404);
    answer({ spex: { poster: { thumbnailUrl: "javascript:alert(1)" } } });
    expect((await get("1996-nobel")).status).toBe(404);

    upstream.mockClear();
    expect((await get("../admin")).status).toBe(404);
    expect(upstream).not.toHaveBeenCalled();
  });

  it("is an error, not remembered, while the API is down", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    upstream.mockRejectedValue(new Error("down"));

    const response = await get("1996-nobel");

    expect(response.status).toBe(502);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});
