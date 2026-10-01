import { expect, test } from "bun:test";
import { collapseWhitespace, normalizeHtml, normalizeJsonLd, stripDevNodes, swapOrigins } from "../../scripts/lib/normalize";

test("origin swap equalizes same path on different origins", function (): void {
  const a = normalizeHtml('<a href="http://127.0.0.1:3000/about">x</a>', { origins: ["http://127.0.0.1:3000", "https://static.test"] });
  const b = normalizeHtml('<a href="https://static.test/about">x</a>', { origins: ["http://127.0.0.1:3000", "https://static.test"] });
  expect(a).toBe(b);
});

test("origin swap must not hide different paths", function (): void {
  const a = swapOrigins('<a href="http://127.0.0.1:3000/about">x</a>', ["http://127.0.0.1:3000"]);
  const b = swapOrigins('<a href="http://127.0.0.1:3000/contact">x</a>', ["http://127.0.0.1:3000"]);
  expect(a === b).toBe(false);
});

test("media map equalizes mapped urls", function (): void {
  const map = { "https://emdash.test/media/abc": "/images/hero.png" };
  const a = normalizeHtml('<img src="https://emdash.test/media/abc">', { mediaMap: map });
  const b = normalizeHtml('<img src="/images/hero.png">', { mediaMap: map });
  expect(a).toBe(b);
});

test("media map must not hide unmapped urls", function (): void {
  const a = normalizeHtml('<img src="https://emdash.test/media/one">', { mediaMap: {} });
  const b = normalizeHtml('<img src="https://emdash.test/media/two">', { mediaMap: {} });
  expect(a === b).toBe(false);
});

test("json key order equalizes reordered keys", function (): void {
  const a = normalizeJsonLd('<script type="application/ld+json">{"b":2,"a":1}</script>');
  const b = normalizeJsonLd('<script type="application/ld+json">{"a":1,"b":2}</script>');
  expect(a).toBe(b);
});

test("json must not hide different values", function (): void {
  const a = normalizeJsonLd('<script type="application/ld+json">{"a":1}</script>');
  const b = normalizeJsonLd('<script type="application/ld+json">{"a":2}</script>');
  expect(a === b).toBe(false);
});

test("whitespace collapses outside pre", function (): void {
  const a = collapseWhitespace("<p>hello   world</p>");
  const b = collapseWhitespace("<p>hello world</p>");
  expect(a).toBe(b);
});

test("whitespace must not hide differences inside pre and code", function (): void {
  const a = collapseWhitespace("<pre>a   b</pre>");
  const b = collapseWhitespace("<pre>a b</pre>");
  expect(a === b).toBe(false);
  const c = collapseWhitespace("<p>hello world</p>");
  const d = collapseWhitespace("<p>helloworld</p>");
  expect(c === d).toBe(false);
});

test("dev-only vite script is stripped", function (): void {
  const withDev = stripDevNodes('<script src="/@vite/client"></script><p>hi</p>');
  const without = stripDevNodes("<p>hi</p>");
  expect(withDev).toBe(without);
  const marked = stripDevNodes('<div data-dev-only="1">dev</div><p>hi</p>');
  expect(marked).toBe("<p>hi</p>");
});

test("dev stripping must not hide a real script", function (): void {
  const a = stripDevNodes('<script src="/app.js"></script><p>hi</p>');
  const b = stripDevNodes("<p>hi</p>");
  expect(a === b).toBe(false);
});

test("dev-only astro query script is stripped", function (): void {
  const withDev = stripDevNodes('<script type="module" src="/node_modules/emdash/src/astro/routes/admin.astro?astro&type=style&index=0&lang.css"></script><p>hi</p>');
  expect(withDev).toBe("<p>hi</p>");
  const layout = stripDevNodes('<script type="module" src="/proj/src/layouts/BaseLayout.astro?astro&type=script&index=0&lang.ts"></script><p>hi</p>');
  expect(layout).toBe("<p>hi</p>");
});

test("astro query stripping must not hide a real query script", function (): void {
  const a = stripDevNodes('<script src="/app.js?version=1"></script><p>hi</p>');
  const b = stripDevNodes("<p>hi</p>");
  expect(a === b).toBe(false);
  const c = stripDevNodes('<script src="/astro-guide.js"></script><p>hi</p>');
  expect(c === b).toBe(false);
});

test("dev-only node_modules script is stripped", function (): void {
  const withDev = stripDevNodes('<script type="module" src="/node_modules/@emdash-cms/admin/dist/styles.css?url"></script><p>hi</p>');
  expect(withDev).toBe("<p>hi</p>");
});

test("node_modules stripping must not hide a real modules script", function (): void {
  const a = stripDevNodes('<script src="/modules/app.js"></script><p>hi</p>');
  const b = stripDevNodes("<p>hi</p>");
  expect(a === b).toBe(false);
});

test("dev-only CSS-via-script is stripped", function (): void {
  const withDev = stripDevNodes('<script type="module" src="/src/styles/app.css"></script><p>hi</p>');
  expect(withDev).toBe("<p>hi</p>");
});

test("CSS-via-script stripping must not hide a real stylesheet link", function (): void {
  const a = stripDevNodes('<link rel="stylesheet" href="/src/styles/app.css"><p>hi</p>');
  const b = stripDevNodes("<p>hi</p>");
  expect(a === b).toBe(false);
});

test("asset map equalizes verified hashes", function (): void {
  const map = { "/_astro/a.abc123.js": "/_astro/a.HASH.js", "/_astro/a.def456.js": "/_astro/a.HASH.js" };
  const a = normalizeHtml('<script src="/_astro/a.abc123.js"></script>', { assetMap: map });
  const b = normalizeHtml('<script src="/_astro/a.def456.js"></script>', { assetMap: map });
  expect(a).toBe(b);
});

test("asset map must not hide unverified hashes", function (): void {
  const a = normalizeHtml('<script src="/_astro/a.abc123.js"></script>', { assetMap: {} });
  const b = normalizeHtml('<script src="/_astro/a.def456.js"></script>', { assetMap: {} });
  expect(a === b).toBe(false);
});

test("nothing else is normalized", function (): void {
  expect(normalizeHtml("<DIV>hi</DIV>") === normalizeHtml("<div>hi</div>")).toBe(false);
  expect(normalizeHtml('<a href="/x" title="t">x</a>') === normalizeHtml('<a title="t" href="/x">x</a>')).toBe(false);
});
