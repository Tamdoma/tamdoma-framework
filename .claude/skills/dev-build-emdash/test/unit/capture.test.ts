import { expect, test } from "bun:test";
import { capturePage } from "../../scripts/lib/compare";

const IMAGE_BYTES = "fake-image-bytes";
const IMAGE_SHA1 = "4a8ec7fa052f3d4287cefd09fb19a47ae00b1648";
const IMAGE_SIZE = 16;

const HTML = '<html><head><title>Capture</title></head><body><h1>Hi</h1><img src="/img.png" alt="Test image" width="10" height="20"></body></html>';

test("capturePage fetches a real local server plus image sha1", async function (): Promise<void> {
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: function (req: Request): Response {
      const url = new URL(req.url);
      if (url.pathname === "/img.png") {
        return new Response(IMAGE_BYTES, { status: 200, headers: { "content-type": "image/png" } });
      }
      if (url.pathname === "/test") {
        return new Response(HTML, { status: 200, headers: { "content-type": "text/html" } });
      }
      return new Response("missing", { status: 404 });
    },
  });
  try {
    const origin = "http://127.0.0.1:" + String(server.port);
    const captured = await capturePage(new URL(origin + "/test"));
    expect(captured.route).toBe("/test");
    expect(captured.status).toBe(200);
    expect(captured.html).toContain("<title>Capture</title>");
    expect(captured.images.length).toBe(1);
    const img = captured.images[0] as { src: string; alt: string | null; width: string | null; height: string | null; sha1: string | null; size: number | null };
    expect(img.src).toBe("/img.png");
    expect(img.alt).toBe("Test image");
    expect(img.width).toBe("10");
    expect(img.height).toBe("20");
    expect(img.sha1).toBe(IMAGE_SHA1);
    expect(img.size).toBe(IMAGE_SIZE);
  } finally {
    server.stop(true);
  }
});

test("capturePage records 404 status without throwing", async function (): Promise<void> {
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: function (): Response {
      return new Response("nope", { status: 404 });
    },
  });
  try {
    const origin = "http://127.0.0.1:" + String(server.port);
    const captured = await capturePage(new URL(origin + "/missing"));
    expect(captured.route).toBe("/missing");
    expect(captured.status).toBe(404);
  } finally {
    server.stop(true);
  }
});
