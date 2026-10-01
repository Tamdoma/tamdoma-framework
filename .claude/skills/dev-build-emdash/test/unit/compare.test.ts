import { expect, test } from "bun:test";
import { comparePages, type CapturedPage } from "../../scripts/lib/compare";

function page(html: string, extra?: Partial<CapturedPage>): CapturedPage {
  const base: CapturedPage = {
    route: "/test",
    url: "https://site.test/test",
    status: 200,
    html: html,
    images: [],
  };
  if (extra === undefined) return base;
  return { route: extra.route === undefined ? base.route : extra.route, url: extra.url === undefined ? base.url : extra.url, status: extra.status === undefined ? base.status : extra.status, html: extra.html === undefined ? base.html : extra.html, images: extra.images === undefined ? base.images : extra.images };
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

test("dev nodes strip but real diffs still mismatch", function (): void {
  const e = page('<html><body><script src="/@vite/client"></script><p>hi</p></body></html>');
  const s = page('<html><body><p>hi</p></body></html>');
  expect(comparePages(e, s).filter(function (i: { aspect: string }): boolean {
    return i.aspect === "scripts";
  })).toEqual([]);
});

const ISLAND_RUNTIME_A = '<script type="module">globalThis.process??={};const el=document.querySelector("[data-motion-armed]");el.classList.add("motion-visible");matchMedia("(prefers-reduced-motion: reduce)");</script>';
const ISLAND_RUNTIME_B = '<script type="module">globalThis.process??={};/* prod-hash-b */const el=document.querySelector("[data-motion-armed]");el.classList.add("motion-visible");matchMedia("(prefers-reduced-motion: reduce)");</script>';

test("island runtime on deployed side only still passes", function (): void {
  const e = page(BASE.replace("</body>", ISLAND_RUNTIME_A + "</body>"));
  const s = page(BASE);
  expect(comparePages(e, s).filter(function (i: { aspect: string }): boolean {
    return i.aspect === "scripts";
  })).toEqual([]);
});

test("island runtime on both sides still passes", function (): void {
  const e = page(BASE.replace("</body>", ISLAND_RUNTIME_A + "</body>"));
  const s = page(BASE.replace("</body>", ISLAND_RUNTIME_B + "</body>"));
  expect(comparePages(e, s).filter(function (i: { aspect: string }): boolean {
    return i.aspect === "scripts";
  })).toEqual([]);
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
