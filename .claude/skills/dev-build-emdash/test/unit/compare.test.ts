import { beforeAll, expect, test } from "bun:test";
import sharp from "sharp";
import { capturePage, comparePages, type CapturedImage, type CapturedPage } from "../../scripts/lib/compare";

function page(html: string, extra?: Partial<CapturedPage>): CapturedPage {
  const base: CapturedPage = {
    route: "/test",
    url: "https://site.test/test",
    status: 200,
    html: html,
    keyedHtml: html,
    images: [],
  };
  if (extra === undefined) return base;
  const images = (extra.images ?? []).map((img) => ({
    original: null,
    fetchFailed: false,
    deliveryFailed: false,
    ...img,
  }));
  const mergedHtml = extra.html === undefined ? base.html : extra.html;
  return { route: extra.route === undefined ? base.route : extra.route, url: extra.url === undefined ? base.url : extra.url, status: extra.status === undefined ? base.status : extra.status, html: mergedHtml, keyedHtml: extra.keyedHtml === undefined ? mergedHtml : extra.keyedHtml, images: images };
}

const BASE = '<html><head><title>T</title><meta name="description" content="d"><link rel="canonical" href="https://site.test/test"><meta name="robots" content="index"></head><body><h1>Hi</h1><section class="s"><p>Body text</p></section><nav><a href="/a">A</a></nav><form action="/f" method="post"><input type="text" name="q"></form><script src="/app.js"></script></body></html>';

test("identical pages have no issues and every issue names route and aspect", function (): void {
  const issues = comparePages(page(BASE), page(BASE));
  expect(issues).toEqual([]);
  const bad = comparePages(page(BASE), page('<html><head><title>Other</title></head><body></body></html>'));
  for (const item of bad) {
    expect(item.route).toBe("/test");
    expect(item.aspect.length > 0).toBe(true);
  }
});

test("changed heading is a mismatch", function (): void {
  const a = page(BASE);
  const b = page(BASE.replace("<h1>Hi</h1>", "<h1>Bye</h1>"));
  const issues = comparePages(a, b);
  const aspects = issues.map(function (i: { aspect: string }): string {
    return i.aspect;
  });
  expect(aspects).toContain("headings");
});

test("dropped script is a mismatch", function (): void {
  const a = page(BASE);
  const b = page(BASE.replace('<script src="/app.js"></script>', ""));
  const issues = comparePages(a, b);
  const aspects = issues.map(function (i: { aspect: string }): string {
    return i.aspect;
  });
  expect(aspects).toContain("scripts");
});

test("changed image digest is a mismatch", function (): void {
  const a = page(BASE, { images: [{ src: "/i.png", alt: "alt", width: "10", height: "10", style: null, sha1: "aaa", size: 100 }] });
  const b = page(BASE, { images: [{ src: "/i.png", alt: "alt", width: "10", height: "10", style: null, sha1: "bbb", size: 100 }] });
  const issues = comparePages(a, b);
  const aspects = issues.map(function (i: { aspect: string }): string {
    return i.aspect;
  });
  expect(aspects).toContain("image-digest");
});

test("missing alt is a mismatch", function (): void {
  const a = page(BASE, { images: [{ src: "/i.png", alt: null, width: null, height: null, style: null, sha1: "aaa", size: 100 }] });
  const b = page(BASE, { images: [{ src: "/i.png", alt: "alt", width: null, height: null, style: null, sha1: "aaa", size: 100 }] });
  const issues = comparePages(a, b);
  const aspects = issues.map(function (i: { aspect: string }): string {
    return i.aspect;
  });
  expect(aspects).toContain("image-alt");
});

test("prose only on EmDash is TEXT_NOT_ON_STATIC", function (): void {
  const e = page('<html><body><p>Shared</p><p>EmDash only prose</p></body></html>');
  const s = page('<html><body><p>Shared</p></body></html>');
  const issues = comparePages(e, s);
  const texts = issues.filter(function (i: { aspect: string }): boolean {
    return i.aspect === "text";
  });
  expect(texts.length).toBe(1);
  expect(texts[0]?.code).toBe("TEXT_NOT_ON_STATIC");
});

test("prose only on static is a mismatch in the other direction", function (): void {
  const e = page('<html><body><p>Shared</p></body></html>');
  const s = page('<html><body><p>Shared</p><p>Static only prose</p></body></html>');
  const issues = comparePages(e, s);
  const texts = issues.filter(function (i: { aspect: string }): boolean {
    return i.aspect === "text";
  });
  expect(texts.length).toBe(1);
  expect(texts[0]?.code).toBe("COMPARE_MISMATCH");
});

test("origin swap equalizes but must not hide path diffs", function (): void {
  const e = page('<html><body><a href="http://127.0.0.1:3000/about">x</a></body></html>', { url: "http://127.0.0.1:3000/test" });
  const s = page('<html><body><a href="https://static.test/about">x</a></body></html>', { url: "https://static.test/test" });
  expect(comparePages(e, s).filter(function (i: { aspect: string }): boolean {
    return i.aspect === "links";
  })).toEqual([]);
  const e2 = page('<html><body><a href="http://127.0.0.1:3000/about">x</a></body></html>', { url: "http://127.0.0.1:3000/test" });
  const s2 = page('<html><body><a href="https://static.test/contact">x</a></body></html>', { url: "https://static.test/test" });
  const diff = comparePages(e2, s2).map(function (i: { aspect: string }): string {
    return i.aspect;
  });
  expect(diff).toContain("links");
});

test("media content equalizes same digest with different src", function (): void {
  const e = page(BASE, { images: [{ src: "https://emdash.test/m/1", alt: "a", width: null, height: null, style: null, sha1: "same", size: 10 }] });
  const s = page(BASE, { images: [{ src: "/images/a.png", alt: "a", width: null, height: null, style: null, sha1: "same", size: 10 }] });
  const digests = comparePages(e, s).filter(function (i: { aspect: string }): boolean {
    return i.aspect === "image-digest";
  });
  expect(digests).toEqual([]);
});

test("json key order equalizes but value diffs still mismatch", function (): void {
  const e = page('<html><head><script type="application/ld+json">{"b":2,"a":1}</script></head><body></body></html>');
  const s = page('<html><head><script type="application/ld+json">{"a":1,"b":2}</script></head><body></body></html>');
  expect(comparePages(e, s).filter(function (i: { aspect: string }): boolean {
    return i.aspect === "json-ld";
  })).toEqual([]);
  const e2 = page('<html><head><script type="application/ld+json">{"a":1}</script></head><body></body></html>');
  const s2 = page('<html><head><script type="application/ld+json">{"a":2}</script></head><body></body></html>');
  const diff = comparePages(e2, s2).map(function (i: { aspect: string }): string {
    return i.aspect;
  });
  expect(diff).toContain("json-ld");
});

test("whitespace collapses outside pre but pre diffs still mismatch", function (): void {
  const e = page('<html><body><p>hello   world</p></body></html>');
  const s = page('<html><body><p>hello world</p></body></html>');
  expect(comparePages(e, s).filter(function (i: { aspect: string }): boolean {
    return i.aspect === "text";
  })).toEqual([]);
  const e2 = page('<html><body><section><pre>a   b</pre></section></body></html>');
  const s2 = page('<html><body><section><pre>a b</pre></section></body></html>');
  const diff = comparePages(e2, s2).map(function (i: { aspect: string }): string {
    return i.aspect;
  });
  expect(diff).toContain("section-text");
});

test("other inline module scripts still mismatch", function (): void {
  const other = '<script type="module">console.log("hello");</script>';
  const e = page(BASE.replace("</body>", other + "</body>"));
  const s = page(BASE);
  const diff = comparePages(e, s).map(function (i: { aspect: string }): string {
    return i.aspect;
  });
  expect(diff).toContain("scripts");
  const singleMarker = '<script type="module">document.querySelector("[data-motion-armed]");</script>';
  const e2 = page(BASE.replace("</body>", singleMarker + "</body>"));
  const diff2 = comparePages(e2, s).map(function (i: { aspect: string }): string {
    return i.aspect;
  });
  expect(diff2).toContain("scripts");
});

// ---- image delivery: transform unwrap and failed fetches ----

let APPROVED_PNG: Buffer;
let OTHER_PNG: Buffer;

beforeAll(async function (): Promise<void> {
  APPROVED_PNG = await sharp({ create: { width: 10, height: 10, channels: 3, background: { r: 120, g: 80, b: 40 } } }).png().toBuffer();
  OTHER_PNG = await sharp({ create: { width: 10, height: 10, channels: 3, background: { r: 40, g: 80, b: 120 } } }).png().toBuffer();
});

const PAGE_HTML = (src: string, alt = "a") =>
  `<html><head><title>T</title></head><body><img src="${src}" alt="${alt}" width="10" height="10"></body></html>`;

interface Served {
  origin: string;
  stop: () => void;
}

// One local server per side: /test returns a page embedding <img src>; image
// routes return the bytes or the given status. body === null returns the
// status with no content.
function serve(pages: Record<string, string>, images: Record<string, { body: Buffer | null; status: number }>): Served {
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: function (req: Request): Response {
      const url = new URL(req.url);
      if (url.pathname in pages) {
        return new Response(PAGE_HTML(pages[url.pathname]!), { status: 200, headers: { "content-type": "text/html" } });
      }
      const hit = images[url.pathname + url.search] ?? images[url.pathname];
      if (hit !== undefined) {
        return hit.body === null ? new Response(null, { status: hit.status }) : new Response(hit.body, { status: hit.status });
      }
      return new Response("missing", { status: 404 });
    },
  });
  return { origin: "http://127.0.0.1:" + String(server.port), stop: () => server.stop(true) };
}

const TRANSFORM_SRC = "/_image?href=%2F_emdash%2Fapi%2Fmedia%2Ffile%2Forig.png&w=640&f=webp";
const APPROVED_SRC = "/images/orig.png";

function serveTransformSide(rendition: { body: Buffer | null; status: number }, original: { body: Buffer | null; status: number }, src = TRANSFORM_SRC): Served {
  return serve({ "/test": src }, {
    [src]: rendition,
    "/_emdash/api/media/file/orig.png": original,
  });
}

function serveApprovedSide(image: { body: Buffer | null; status: number }): Served {
  return serve({ "/test": APPROVED_SRC }, { [APPROVED_SRC]: image });
}

function aspects(issues: { aspect: string }[]): string[] {
  return issues.map((i) => i.aspect);
}

// EmDash side serves a /_image transform of its file route; the original
// behind href is fetched and must sha1-match the approved image. Approved
// side serves the original bytes directly.
test("transform whose original differs fails image-digest; matching original passes", async function (): Promise<void> {
  const emdash = serveTransformSide({ body: OTHER_PNG, status: 200 }, { body: OTHER_PNG, status: 200 });
  const approved = serveApprovedSide({ body: APPROVED_PNG, status: 200 });
  try {
    const bad = comparePages(await capturePage(new URL(emdash.origin + "/test")), await capturePage(new URL(approved.origin + "/test")));
    expect(aspects(bad)).toContain("image-digest");
  } finally {
    emdash.stop();
    approved.stop();
  }

  const emdash2 = serveTransformSide({ body: OTHER_PNG, status: 200 }, { body: APPROVED_PNG, status: 200 });
  const approved2 = serveApprovedSide({ body: APPROVED_PNG, status: 200 });
  try {
    const captured = await capturePage(new URL(emdash2.origin + "/test"));
    const issues = comparePages(captured, await capturePage(new URL(approved2.origin + "/test")));
    expect(aspects(issues).filter((a) => a === "image-digest" || a === "image-delivery")).toEqual([]);
    // The capture records the unwrapped original route for the report.
    expect(captured.images[0]?.original).toBe("/_emdash/api/media/file/orig.png");
  } finally {
    emdash2.stop();
    approved2.stop();
  }
});

test("delivery failures report image-delivery, not digest", async function (): Promise<void> {
  const cases: Array<[string, { body: Buffer | null; status: number }]> = [
    ["HTTP error", { body: OTHER_PNG, status: 500 }],
    ["non-image 200", { body: Buffer.from("<html>nope</html>"), status: 200 }],
    ["corrupt bytes", { body: Buffer.from([0xff, 0xd8, 0x01, 0x02, 0x03]), status: 200 }],
  ];
  for (const [label, rendition] of cases) {
    const emdash = serveTransformSide(rendition, { body: APPROVED_PNG, status: 200 });
    const approved = serveApprovedSide({ body: APPROVED_PNG, status: 200 });
    try {
      const issues = comparePages(await capturePage(new URL(emdash.origin + "/test")), await capturePage(new URL(approved.origin + "/test")));
      expect(aspects(issues), label).toContain("image-delivery");
      expect(aspects(issues).filter((a) => a === "image-digest"), label).toEqual([]);
    } finally {
      emdash.stop();
      approved.stop();
    }
  }
});

test("delivery with a valid image header and truncated pixels fails image-delivery", async function (): Promise<void> {
  const png: Buffer = await sharp({ create: { width: 100, height: 100, channels: 3, background: { r: 80, g: 40, b: 100 } } }).png().toBuffer();
  const truncated: Buffer = png.subarray(0, 62);
  expect((await sharp(truncated).metadata()).width).toBe(100);
  await expect(sharp(truncated).raw().toBuffer()).rejects.toThrow();
  const emdash: Served = serveTransformSide({ body: truncated, status: 200 }, { body: APPROVED_PNG, status: 200 });
  const approved: Served = serveApprovedSide({ body: APPROVED_PNG, status: 200 });
  try {
    const issues = comparePages(await capturePage(new URL(emdash.origin + "/test")), await capturePage(new URL(approved.origin + "/test")));
    expect(aspects(issues)).toContain("image-delivery");
    expect(aspects(issues)).not.toContain("image-digest");
  } finally {
    emdash.stop();
    approved.stop();
  }
});

test("non-media transforms compare their served bytes", async function (): Promise<void> {
  const src: string = "/_image?href=%2F_astro%2Forig.hash.png&w=640&f=webp";
  const emdash: Served = serveTransformSide({ body: APPROVED_PNG, status: 200 }, { body: OTHER_PNG, status: 200 }, src);
  const approved: Served = serveApprovedSide({ body: APPROVED_PNG, status: 200 });
  try {
    const captured: CapturedPage = await capturePage(new URL(emdash.origin + "/test"));
    const reference: CapturedPage = await capturePage(new URL(approved.origin + "/test"));
    expect(captured.images[0]?.original).toBeNull();
    expect(captured.images[0]?.fetchFailed).toBe(false);
    expect(aspects(comparePages(captured, reference))).not.toContain("image-digest");
    expect(aspects(comparePages(reference, captured))).not.toContain("image-digest");
  } finally {
    emdash.stop();
    approved.stop();
  }
});

test("transform with missing or unparseable href fails image-digest", async function (): Promise<void> {
  const badSrcs = [
    "/_image?w=640&f=webp",
    "/_image?href=http%3A%2F%2Fa%20b&w=640",
  ];
  for (const src of badSrcs) {
    const emdash = serveTransformSide({ body: APPROVED_PNG, status: 200 }, { body: APPROVED_PNG, status: 200 }, src);
    const approved = serveApprovedSide({ body: APPROVED_PNG, status: 200 });
    try {
      const issues = comparePages(await capturePage(new URL(emdash.origin + "/test")), await capturePage(new URL(approved.origin + "/test")));
      expect(aspects(issues), src).toContain("image-digest");
    } finally {
      emdash.stop();
      approved.stop();
    }
  }
});

test("a failed fetch of an expected image on either side is a mismatch", async function (): Promise<void> {
  // The original behind the transform 404s: identity is unproven.
  const emdash = serveTransformSide({ body: OTHER_PNG, status: 200 }, { body: null, status: 404 });
  const approved = serveApprovedSide({ body: APPROVED_PNG, status: 200 });
  try {
    const issues = comparePages(await capturePage(new URL(emdash.origin + "/test")), await capturePage(new URL(approved.origin + "/test")));
    expect(aspects(issues)).toContain("image-digest");
  } finally {
    emdash.stop();
    approved.stop();
  }

  // Both sides fail the fetch: two nulls never compare equal.
  const emdash2 = serve({ "/test": APPROVED_SRC }, { [APPROVED_SRC]: { body: null, status: 404 } });
  const approved2 = serve({ "/test": APPROVED_SRC }, { [APPROVED_SRC]: { body: null, status: 404 } });
  try {
    const issues = comparePages(await capturePage(new URL(emdash2.origin + "/test")), await capturePage(new URL(approved2.origin + "/test")));
    expect(aspects(issues)).toContain("image-digest");
  } finally {
    emdash2.stop();
    approved2.stop();
  }

  // The served rendition fetch fails but the original matches: delivery fails,
  // digest stays clean.
  const emdash3 = serveTransformSide({ body: null, status: 404 }, { body: APPROVED_PNG, status: 200 });
  const approved3 = serveApprovedSide({ body: APPROVED_PNG, status: 200 });
  try {
    const issues = comparePages(await capturePage(new URL(emdash3.origin + "/test")), await capturePage(new URL(approved3.origin + "/test")));
    expect(aspects(issues)).toContain("image-delivery");
    expect(aspects(issues).filter((a) => a === "image-digest")).toEqual([]);
  } finally {
    emdash3.stop();
    approved3.stop();
  }
});

test("asset map equalizes verified hashes", function (): void {
  const map = { "/_astro/a.1.js": "/_astro/a.H.js", "/_astro/a.2.js": "/_astro/a.H.js" };
  const e = page('<html><body><script src="/_astro/a.1.js"></script></body></html>');
  const s = page('<html><body><script src="/_astro/a.2.js"></script></body></html>');
  expect(comparePages(e, s, { assetMap: map }).filter(function (i: { aspect: string }): boolean {
    return i.aspect === "scripts";
  })).toEqual([]);
  const diff = comparePages(e, s).map(function (i: { aspect: string }): string {
    return i.aspect;
  });
  expect(diff).toContain("scripts");
});

// production-compare criterion 2: per-route CSS check — every class used in
// the static HTML that the static CSS defines must be defined in the CSS the
// EmDash page serves; failure names route and class. Classes the static CSS
// never defines are skipped.

function pageWithCss(html: string, cssText: string): CapturedPage {
  const base = page(html);
  return { ...base, css: { text: cssText, failed: [] } } as CapturedPage;
}

const HTML_WITH_CLASSES = '<html><head><title>T</title></head><body><div class="py-8 max-w-[1200px] min-h-screen">x</div></body></html>';
const STATIC_CSS_FULL = '@layer utilities{.py-8{padding-top:2rem}.max-w-\\[1200px\\]{max-width:1200px}}';
const EMDASH_CSS_MISSING = '@layer utilities{.py-8{padding-top:2rem}}';
const EMDASH_CSS_FULL = '@layer utilities{.py-8{padding-top:2rem}.max-w-\\[1200px\\]{max-width:1200px}}';

test("criterion2: missing utility class fails css aspect naming route and class", function (): void {
  const staticPage = pageWithCss(HTML_WITH_CLASSES, STATIC_CSS_FULL);
  const emdashPage = pageWithCss(HTML_WITH_CLASSES, EMDASH_CSS_MISSING);
  const issues = comparePages(emdashPage, staticPage);
  const cssIssues = issues.filter(function (i: { aspect: string }): boolean {
    return i.aspect === "css";
  });
  expect(cssIssues.length).toBe(1);
  expect(cssIssues[0]?.code).toBe("COMPARE_MISMATCH");
  expect(cssIssues[0]?.route).toBe("/test");
  expect(cssIssues[0]?.detail).toContain("max-w-[1200px]");
});

test("f3: a fractional class definition does not satisfy the integer class", function (): void {
  // Tailwind emits .py-1\.5 for the py-1.5 utility the kit's small button
  // uses; a page needing py-1 must not read that fractional selector as a
  // definition of py-1 (review F3). Both sides use the selector text the
  // pinned Tailwind compiler emits.
  const HTML_INT = '<html><head><title>T</title></head><body><div class="py-1">x</div></body></html>';
  const FRACTIONAL_CSS = '@layer utilities{.py-1\\.5{padding-top:0.375rem;padding-bottom:0.375rem}}';
  const staticPage = pageWithCss(HTML_INT, '.py-1{padding-top:0.25rem;padding-bottom:0.25rem}');
  const emdashFractionalOnly = pageWithCss(HTML_INT, FRACTIONAL_CSS);
  const issues = comparePages(emdashFractionalOnly, staticPage);
  const cssIssues = issues.filter(function (i: { aspect: string }): boolean {
    return i.aspect === "css";
  });
  expect(cssIssues.length).toBe(1);
  expect(cssIssues[0]?.detail).toContain("py-1");
  // the integer class really present passes the same check
  const emdashFull = pageWithCss(HTML_INT, '.py-1{padding-top:0.25rem;padding-bottom:0.25rem}' + FRACTIONAL_CSS);
  expect(comparePages(emdashFull, staticPage).filter(function (i: { aspect: string }): boolean { return i.aspect === "css"; })).toEqual([]);
});

test("f7: an unescaped ID suffix does not swallow the scoped class definition", function (): void {
  // Tailwind emits .\[\&\#main-content\]\:flex#main-content{display:flex} for
  // the scoped utility [&#main-content]:flex a site author can write for the
  // kit layout's <main id="main-content">. The unescaped # ends the class
  // token in a selector, so the definition must count for the class (review
  // F7). Both sides use the compiler-emitted selector text.
  const HTML_SCOPED = '<html><head><title>T</title></head><body><main id="main-content" class="[&#main-content]:flex">x</main></body></html>';
  const SCOPED_CSS = '.\\[\\&\\#main-content\\]\\:flex#main-content{display:flex}';
  const staticPage = pageWithCss(HTML_SCOPED, SCOPED_CSS);
  const emdashMissing = pageWithCss(HTML_SCOPED, '');
  const missingIssues = comparePages(emdashMissing, staticPage).filter(function (i: { aspect: string }): boolean {
    return i.aspect === "css";
  });
  expect(missingIssues.length).toBe(1);
  expect(missingIssues[0]?.detail).toContain("[&#main-content]:flex");
  const emdashFull = pageWithCss(HTML_SCOPED, SCOPED_CSS);
  expect(comparePages(emdashFull, staticPage).filter(function (i: { aspect: string }): boolean { return i.aspect === "css"; })).toEqual([]);
});

test("criterion2: same fixture with the rule present passes", function (): void {
  const staticPage = pageWithCss(HTML_WITH_CLASSES, STATIC_CSS_FULL);
  const emdashPage = pageWithCss(HTML_WITH_CLASSES, EMDASH_CSS_FULL);
  const issues = comparePages(emdashPage, staticPage);
  const cssIssues = issues.filter(function (i: { aspect: string }): boolean {
    return i.aspect === "css";
  });
  expect(cssIssues).toEqual([]);
});

test("criterion2: classes the static css never defines are skipped", function (): void {
  const staticPage = pageWithCss(HTML_WITH_CLASSES, ".py-8{padding-top:2rem}");
  const emdashPage = pageWithCss(HTML_WITH_CLASSES, "");
  const issues = comparePages(emdashPage, staticPage);
  const cssIssues = issues.filter(function (i: { aspect: string }): boolean {
    return i.aspect === "css";
  });
  // min-h-screen and max-w-[1200px] are not defined in static css -> skipped;
  // py-8 is defined in static css but missing in emdash css -> exactly one issue.
  expect(cssIssues.length).toBe(1);
  expect(cssIssues[0]?.detail).toContain("py-8");
});

// production-compare D11: module script srcs compare by fetched content
// hash after the adapter banner strip, so chunk shapes differing only by
// importer basename (and banner presence) compare equal when content is
// equal, and differ when content differs. End-to-end through capturePage so
// the chunk fetch wiring is proven too.
const BANNER = "globalThis.process??={},globalThis.process.env??={};";
const MOTION_BODY = "var e=`[data-animate]`;function n(){init()}document.addEventListener(`DOMContentLoaded`,n);";

function d11Server(): ReturnType<typeof Bun.serve> {
  return Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: function (req: Request): Response {
      const url = new URL(req.url);
      if (url.pathname === "/static-chunk.js") {
        return new Response(MOTION_BODY, { status: 200, headers: { "content-type": "text/javascript" } });
      }
      if (url.pathname === "/emdash-chunk.js") {
        return new Response(BANNER + MOTION_BODY, { status: 200, headers: { "content-type": "text/javascript" } });
      }
      if (url.pathname === "/other-chunk.js") {
        return new Response("var other=true;", { status: 200, headers: { "content-type": "text/javascript" } });
      }
      if (url.pathname === "/static-page" || url.pathname === "/emdash-page" || url.pathname === "/emdash-other") {
        const chunk = url.pathname === "/static-page" ? "/static-chunk.js" : url.pathname === "/emdash-page" ? "/emdash-chunk.js" : "/other-chunk.js";
        const html = "<html><head><title>T</title></head><body><h1>Hi</h1><script type=\"module\" src=\"" + chunk + "\"></script></body></html>";
        return new Response(html, { status: 200, headers: { "content-type": "text/html" } });
      }
      return new Response("missing", { status: 404 });
    },
  });
}

test("d11: same-content module chunks with different basenames and banner compare equal", async function (): Promise<void> {
  const server = d11Server();
  try {
    const origin = "http://127.0.0.1:" + String(server.port);
    const staticPage = await capturePage(new URL(origin + "/static-page"));
    const emdashPage = await capturePage(new URL(origin + "/emdash-page"));
    const issues = comparePages(emdashPage, staticPage);
    const scriptIssues = issues.filter(function (i: { aspect: string }): boolean {
      return i.aspect === "scripts";
    });
    expect(scriptIssues).toEqual([]);
  } finally {
    server.stop(true);
  }
});

test("d11: module scripts compare by graph literals, not bundle shape", async function (): Promise<void> {
  // Reproduces the production divergence seen on the convert fixture: one
  // build ships the hoisted script as an external chunk importing a sibling
  // chunk with unfolded constants, the other inlines the same script into
  // the page with constant propagation folding the shared constants into
  // each function body. Same module, same behavior, different bundle shape.
  const FOLDED = BANNER +
    "var e=`[data-animate]`,t=`data-motion-armed`,n=null;" +
    "function o(){let r=new IntersectionObserver(()=>{});window.matchMedia(`(prefers-reduced-motion: reduce)`);" +
    "document.querySelectorAll(e).forEach(s=>{s.classList.add(`motion-visible`);s.setAttribute(t,``);r.observe(s)})}" +
    "function i(){document.querySelectorAll(e).forEach(s=>s.removeAttribute(t))}" +
    "function c(){o()}document.addEventListener(`DOMContentLoaded`,c),window.addEventListener(`pagehide`,i);";
  const OBSERVER_BODY =
    "var e=`[data-animate]`,t=`motion-visible`,n=`(prefers-reduced-motion: reduce)`,r=`data-motion-armed`,i=null;" +
    "function c(){let l=new IntersectionObserver(()=>{});document.querySelectorAll(e).forEach(u=>{u.classList.add(t);u.setAttribute(r,``);l.observe(u)});window.matchMedia(n)}" +
    "function x(){document.querySelectorAll(e).forEach(u=>u.removeAttribute(r))}" +
    "export{x as n,c as t};";
  const BOOTSTRAP =
    "import{n as e,t}from\"./observer.1a2b3c4d.js\";function n(){t()}document.addEventListener(`DOMContentLoaded`,n),window.addEventListener(`pagehide`,e);";
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: function (req: Request): Response {
      const url = new URL(req.url);
      if (url.pathname === "/_assets/boot.9z8y7x6w.js") {
        return new Response(BOOTSTRAP, { status: 200, headers: { "content-type": "text/javascript" } });
      }
      if (url.pathname === "/_assets/observer.1a2b3c4d.js") {
        return new Response(OBSERVER_BODY, { status: 200, headers: { "content-type": "text/javascript" } });
      }
      if (url.pathname === "/split") {
        const html = "<html><head><title>T</title></head><body><h1>Hi</h1><script type=\"module\" src=\"/_assets/boot.9z8y7x6w.js\"></script></body></html>";
        return new Response(html, { status: 200, headers: { "content-type": "text/html" } });
      }
      if (url.pathname === "/inline") {
        const html = "<html><head><title>T</title></head><body><h1>Hi</h1><script type=\"module\">" + FOLDED + "</script></body></html>";
        return new Response(html, { status: 200, headers: { "content-type": "text/html" } });
      }
      return new Response("missing", { status: 404 });
    },
  });
  try {
    const origin = "http://127.0.0.1:" + String(server.port);
    const splitPage = await capturePage(new URL(origin + "/split"));
    const inlinePage = await capturePage(new URL(origin + "/inline"));
    const issues = comparePages(inlinePage, splitPage);
    const scriptIssues = issues.filter(function (i: { aspect: string }): boolean {
      return i.aspect === "scripts";
    });
    expect(scriptIssues).toEqual([]);
  } finally {
    server.stop(true);
  }
});

test("f2: motion threshold change in the real emitted module graph mismatches", async function (): Promise<void> {
  // Uses the fixture's real emitted chunks: the motion observer carries
  // threshold:.1 (src/scripts/motion-observer.js configures 0.1) and regex
  // literals. A build shipping threshold 0.9 reveals elements at a different
  // time, so the scripts aspect must catch it (review F2).
  const { readFileSync } = await import("node:fs");
  const pathMod = await import("node:path");
  const assetDir = pathMod.join(import.meta.dir, "..", "fixture", "dist", "_assets");
  const OBSERVER = readFileSync(pathMod.join(assetDir, "motion-observer.BVPJ5otb.js"), "utf8");
  const BOOTSTRAP = readFileSync(pathMod.join(assetDir, "BaseLayout.astro_astro_type_script_index_0_lang.BC5dnDeR.js"), "utf8");
  expect(OBSERVER).toContain("threshold:.1");
  const OBSERVER_CHANGED = OBSERVER.replace("threshold:.1", "threshold:.9");
  expect(OBSERVER_CHANGED).not.toBe(OBSERVER);
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: function (req: Request): Response {
      const url = new URL(req.url);
      if (url.pathname === "/_assets/motion-observer.BVPJ5otb.js") {
        return new Response(OBSERVER, { status: 200, headers: { "content-type": "text/javascript" } });
      }
      if (url.pathname === "/_assets/changed-motion.BVPJ5otb.js") {
        return new Response(OBSERVER_CHANGED, { status: 200, headers: { "content-type": "text/javascript" } });
      }
      if (url.pathname === "/_assets/BaseLayout.astro_astro_type_script_index_0_lang.BC5dnDeR.js") {
        return new Response(BOOTSTRAP, { status: 200, headers: { "content-type": "text/javascript" } });
      }
      if (url.pathname === "/_assets/changed-boot.9z8y7x6w.js") {
        return new Response(BOOTSTRAP.replace("./motion-observer.BVPJ5otb.js", "./changed-motion.BVPJ5otb.js"), { status: 200, headers: { "content-type": "text/javascript" } });
      }
      if (url.pathname === "/same") {
        return new Response("<html><head><title>T</title></head><body><h1>Hi</h1><script type=\"module\" src=\"/_assets/BaseLayout.astro_astro_type_script_index_0_lang.BC5dnDeR.js\"></script></body></html>", { status: 200, headers: { "content-type": "text/html" } });
      }
      if (url.pathname === "/changed") {
        return new Response("<html><head><title>T</title></head><body><h1>Hi</h1><script type=\"module\" src=\"/_assets/changed-boot.9z8y7x6w.js\"></script></body></html>", { status: 200, headers: { "content-type": "text/html" } });
      }
      return new Response("missing", { status: 404 });
    },
  });
  try {
    const origin = "http://127.0.0.1:" + String(server.port);
    const sameA = await capturePage(new URL(origin + "/same"));
    const sameB = await capturePage(new URL(origin + "/same"));
    const changed = await capturePage(new URL(origin + "/changed"));
    // positive control: the unchanged graph compares clean
    expect(comparePages(sameA, sameB).filter(function (i: { aspect: string }): boolean { return i.aspect === "scripts"; })).toEqual([]);
    // the threshold change must surface as a scripts mismatch
    const scriptIssues = comparePages(changed, sameA).filter(function (i: { aspect: string }): boolean { return i.aspect === "scripts"; });
    expect(scriptIssues.length > 0).toBe(true);
  } finally {
    server.stop(true);
  }
});

test("d11: graph fingerprint still catches real literal differences", async function (): Promise<void> {
  const OBSERVER_OTHER =
    "var e=`[data-focus]`;function c(){document.querySelectorAll(e)}export{c as t};";
  const BOOTSTRAP =
    "import{t}from\"./observer.1a2b3c4d.js\";function n(){t()}document.addEventListener(`DOMContentLoaded`,n);";
  const INLINE = "function n(){}document.addEventListener(`DOMContentLoaded`,n);";
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: function (req: Request): Response {
      const url = new URL(req.url);
      if (url.pathname === "/_assets/boot.9z8y7x6w.js") {
        return new Response(BOOTSTRAP, { status: 200, headers: { "content-type": "text/javascript" } });
      }
      if (url.pathname === "/_assets/observer.1a2b3c4d.js") {
        return new Response(OBSERVER_OTHER, { status: 200, headers: { "content-type": "text/javascript" } });
      }
      if (url.pathname === "/split") {
        return new Response("<html><body><script type=\"module\" src=\"/_assets/boot.9z8y7x6w.js\"></script></body></html>", { status: 200, headers: { "content-type": "text/html" } });
      }
      if (url.pathname === "/inline") {
        return new Response("<html><body><script type=\"module\">" + INLINE + "</script></body></html>", { status: 200, headers: { "content-type": "text/html" } });
      }
      return new Response("missing", { status: 404 });
    },
  });
  try {
    const origin = "http://127.0.0.1:" + String(server.port);
    const splitPage = await capturePage(new URL(origin + "/split"));
    const inlinePage = await capturePage(new URL(origin + "/inline"));
    const issues = comparePages(inlinePage, splitPage);
    const scriptIssues = issues.filter(function (i: { aspect: string }): boolean {
      return i.aspect === "scripts";
    });
    expect(scriptIssues.length).toBe(1);
  } finally {
    server.stop(true);
  }
});

test("d11: differing module chunk content is a scripts mismatch", async function (): Promise<void> {
  const server = d11Server();
  try {
    const origin = "http://127.0.0.1:" + String(server.port);
    const staticPage = await capturePage(new URL(origin + "/static-page"));
    const emdashPage = await capturePage(new URL(origin + "/emdash-other"));
    const issues = comparePages(emdashPage, staticPage);
    const scriptIssues = issues.filter(function (i: { aspect: string }): boolean {
      return i.aspect === "scripts";
    });
    expect(scriptIssues.length).toBe(1);
  } finally {
    server.stop(true);
  }
});

test("island uid differences alone do not mismatch", function (): void {
  const island = '<astro-island uid="UIDHERE" component-export="default" props="{}" ssr client="load"><a href="/x">X</a></astro-island>';
  const wrap = function (inner: string): string {
    return "<nav>" + inner + "</nav>";
  };
  const a = page(BASE.replace("</body>", wrap(island.replace("UIDHERE", "13jBp4")) + "</body>"));
  const b = page(BASE.replace("</body>", wrap(island.replace("UIDHERE", "17AvFO")) + "</body>"));
  expect(comparePages(a, b)).toEqual([]);
});

test("island server-rendered content differences still mismatch", function (): void {
  const island = '<astro-island uid="13jBp4" component-export="default" props="{}" ssr client="load"><a href="/x">X</a></astro-island>';
  const other = island.replace('>X<', '>Y<');
  const a = page(BASE.replace("</body>", "<nav>" + island + "</nav></body>"));
  const b = page(BASE.replace("</body>", "<nav>" + other + "</nav></body>"));
  const aspects = comparePages(a, b).map(function (i: { aspect: string }): string {
    return i.aspect;
  });
  expect(aspects.length > 0).toBe(true);
});

// static-head-and-urls criterion 3 (compare half): robots compares as a
// token set without the defaults index and follow — "noindex, follow" on
// the static side equals "noindex" on the EmDash side, in any order.
test("robots default tokens do not mismatch", function (): void {
  const withRobots = function (robots: string): string {
    return BASE.replace('<meta name="robots" content="index">', '<meta name="robots" content="' + robots + '">');
  };
  expect(comparePages(page(withRobots("noindex, follow")), page(withRobots("noindex")))).toEqual([]);
  expect(comparePages(page(withRobots("noindex")), page(withRobots("follow, noindex")))).toEqual([]);
  expect(comparePages(page(withRobots("index, follow")), page(withRobots("index")))).toEqual([]);
});

// The same criterion's mismatch half: only the default tokens are dropped,
// so a nofollow one side carries and the other does not is still reported.
test("robots nofollow on one side is a mismatch", function (): void {
  const withRobots = function (robots: string): string {
    return BASE.replace('<meta name="robots" content="index">', '<meta name="robots" content="' + robots + '">');
  };
  const aspects = comparePages(page(withRobots("noindex, nofollow")), page(withRobots("noindex"))).map(function (i: { aspect: string }): string {
    return i.aspect;
  });
  expect(aspects).toContain("robots");
});

test("robots meta absent on one side is a mismatch against noindex", function (): void {
  const without = BASE.replace('<meta name="robots" content="index">', "");
  const withNoindex = BASE.replace('<meta name="robots" content="index">', '<meta name="robots" content="noindex">');
  const aspects = comparePages(page(withNoindex), page(without)).map(function (i: { aspect: string }): string {
    return i.aspect;
  });
  expect(aspects).toContain("robots");
});
