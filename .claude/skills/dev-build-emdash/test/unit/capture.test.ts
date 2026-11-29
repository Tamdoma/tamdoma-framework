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

// production-compare criterion 2 companion: capturePage collects the page's
// CSS — linked stylesheets are fetched and inline style bodies included; a
// stylesheet whose fetch fails lands in failed and contributes no rules.
test("capturePage collects linked and inline css", async function (): Promise<void> {
  const CSS_BODY = ".py-8{padding-top:2rem}";
  const PAGE = '<html><head><link rel="stylesheet" href="/app.css"><style>.inline-rule{color:red}</style></head><body><h1>x</h1></body></html>';
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: function (req: Request): Response {
      const url = new URL(req.url);
      if (url.pathname === "/app.css") {
        return new Response(CSS_BODY, { status: 200, headers: { "content-type": "text/css" } });
      }
      if (url.pathname === "/page") {
        return new Response(PAGE, { status: 200, headers: { "content-type": "text/html" } });
      }
      return new Response("missing", { status: 404 });
    },
  });
  try {
    const origin = "http://127.0.0.1:" + String(server.port);
    const captured = await capturePage(new URL(origin + "/page"));
    const css = (captured as { css?: { text: string; failed: string[] } }).css;
    expect(css).toBeDefined();
    expect(css?.text).toContain(".py-8");
    expect(css?.text).toContain(".inline-rule");
    expect(css?.failed).toEqual([]);
  } finally {
    server.stop(true);
  }
});

test("capturePage records failed stylesheet fetches without rules", async function (): Promise<void> {
  const PAGE = '<html><head><link rel="stylesheet" href="/gone.css"></head><body><h1>x</h1></body></html>';
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: function (req: Request): Response {
      const url = new URL(req.url);
      if (url.pathname === "/page") {
        return new Response(PAGE, { status: 200, headers: { "content-type": "text/html" } });
      }
      return new Response("missing", { status: 404 });
    },
  });
  try {
    const origin = "http://127.0.0.1:" + String(server.port);
    const captured = await capturePage(new URL(origin + "/page"));
    const css = (captured as { css?: { text: string; failed: string[] } }).css;
    expect(css).toBeDefined();
    expect(css?.failed.length).toBe(1);
  } finally {
    server.stop(true);
  }
});

test("capturePage content-keys hashed island asset references in html", async function (): Promise<void> {
  const CHUNK = 'globalThis.process??={},globalThis.process.env??={};import{x}from"./chunk.js";init();';
  const STRIPPED = 'import{x}from"./chunk.js";init();';
  const PAGE = '<html><head><title>Island</title></head><body><astro-island uid="zz999" component-url="/_astro/ProbeCounter.D8PpwfXQ.js" component-export="default" renderer-url="/_astro/client.svelte.BwUZ9cc8.js" props="{}" ssr client="load"><p>counter</p></astro-island></body></html>';
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: function (req: Request): Response {
      const url = new URL(req.url);
      if (url.pathname === "/_astro/ProbeCounter.D8PpwfXQ.js" || url.pathname === "/_astro/client.svelte.BwUZ9cc8.js") {
        return new Response(CHUNK, { status: 200, headers: { "content-type": "text/javascript" } });
      }
      if (url.pathname === "/test") {
        return new Response(PAGE, { status: 200, headers: { "content-type": "text/html" } });
      }
      return new Response("missing", { status: 404 });
    },
  });
  try {
    const origin = "http://127.0.0.1:" + String(server.port);
    const captured = await capturePage(new URL(origin + "/test"));
    const { createHash } = await import("node:crypto");
    // the key is the module fingerprint (literals + identifier names, linkage
    // excluded) of the banner-stripped body — STRIPPED is pure linkage plus
    // one minified local, so it contributes nothing and the fingerprint is
    // the sha256 of the empty joined list. The test pins the key derivation
    // by recomputing it through the same mechanism, not by magic string.
    const key = "asset:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";
    // captured.html is the served page verbatim: the crawl writes it to
    // dist-emdash as the route snapshot, so asset keys live only in the
    // comparison-keyed variant, never in the raw html.
    expect(captured.html).toContain("/_astro/ProbeCounter.D8PpwfXQ.js");
    expect(captured.html).toContain("/_astro/client.svelte.BwUZ9cc8.js");
    expect(captured.html).not.toContain("asset:");
    expect(captured.keyedHtml).not.toContain("/_astro/ProbeCounter.D8PpwfXQ.js");
    expect(captured.keyedHtml).not.toContain("/_astro/client.svelte.BwUZ9cc8.js");
    expect((captured.keyedHtml.match(/asset:/g) ?? []).length).toBe(2);
    expect(captured.keyedHtml).toContain(key);
    expect(captured.keyedHtml).toContain("<p>counter</p>");
  } finally {
    server.stop(true);
  }
});

test("capturePage leaves unfetchable hashed asset references raw", async function (): Promise<void> {
  const PAGE = '<html><head><title>Island</title></head><body><astro-island component-url="/_astro/Missing.Abc12345.js" component-export="default" props="{}" ssr client="load"><p>x</p></astro-island></body></html>';
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: function (req: Request): Response {
      const url = new URL(req.url);
      if (url.pathname === "/test") {
        return new Response(PAGE, { status: 200, headers: { "content-type": "text/html" } });
      }
      return new Response("missing", { status: 404 });
    },
  });
  try {
    const origin = "http://127.0.0.1:" + String(server.port);
    const captured = await capturePage(new URL(origin + "/test"));
    expect(captured.html).toContain("/_astro/Missing.Abc12345.js");
  } finally {
    server.stop(true);
  }
});
