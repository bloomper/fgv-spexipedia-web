import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const apiFetch = vi.hoisted(() => vi.fn());
const getSessionContext = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api.server", () => ({ apiFetch }));
vi.mock("@/utils/auth.server", () => ({ getSessionContext }));

import { POST } from "@/app/api/images/route";

const upload = (query = "", headers: Record<string, string> = {}) => {
  const form = new FormData();

  form.append("file", new Blob([new Uint8Array([0x89, 0x50])], { type: "image/png" }), "poster.png");
  return new NextRequest(`http://spexipedia.test/api/images${query}`, {
    method: "POST",
    headers: { host: "spexipedia.test", ...headers },
    body: form,
  });
};

describe("POST /api/images", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getSessionContext.mockResolvedValue({ session: { user: {} } });
  });

  it("streams the multipart form on as it came, and answers as the server does", async () => {
    apiFetch.mockResolvedValue(
      new Response(JSON.stringify({ id: "i1" }), { status: 201, headers: { "content-type": "application/json" } })
    );

    const response = await POST(upload("?kind=POSTER", { origin: "http://spexipedia.test" }));
    const [path, init] = apiFetch.mock.calls[0];

    expect(path).toBe("/api/images?kind=POSTER");
    expect(init.method).toBe("POST");
    expect(init.duplex).toBe("half");
    expect(init.headers["Content-Type"]).toMatch(/^multipart\/form-data; boundary=/);

    const sent = await new Response(init.body, {
      headers: { "content-type": init.headers["Content-Type"] },
    }).formData();
    const file = sent.get("file") as File;

    expect(file.name).toBe("poster.png");
    expect(new Uint8Array(await file.arrayBuffer())).toEqual(new Uint8Array([0x89, 0x50]));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ id: "i1" });
  });

  it("files an image without a kind as OTHER", async () => {
    apiFetch.mockResolvedValue(new Response("{}", { status: 201 }));

    await POST(upload());

    expect(apiFetch.mock.calls[0][0]).toBe("/api/images?kind=OTHER");
  });

  it("passes the server's refusal on as it came", async () => {
    apiFetch.mockResolvedValue(
      new Response(JSON.stringify({ code: "BAD_REQUEST", message: "Inte en bild" }), {
        status: 400,
        headers: { "content-type": "application/json" },
      })
    );

    const response = await POST(upload("?kind=POSTER"));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ code: "BAD_REQUEST", message: "Inte en bild" });
  });

  it("refuses another site, no session and an unknown kind before the server is asked", async () => {
    expect((await POST(upload("?kind=POSTER", { origin: "https://evil.test" }))).status).toBe(403);
    expect((await POST(upload("?kind=SELFIE"))).status).toBe(400);

    getSessionContext.mockResolvedValue({ session: null });

    expect((await POST(upload("?kind=POSTER"))).status).toBe(401);
    expect(apiFetch).not.toHaveBeenCalled();
  });
});
