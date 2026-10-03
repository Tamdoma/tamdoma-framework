import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { offerRouteWrites } from "../../scripts/lib/offer-routes";

const KIT_EMDASH = path.join(import.meta.dir, "..", "..", "..", "dev-build-astro", "kit", "emdash");
const kit = (name: string): string => readFileSync(path.join(KIT_EMDASH, name), "utf8");
const ORIGIN = "https://example.invalid";
const pinned = (source: string): string =>
  source.replaceAll("siteUrl: Astro.site?.origin", "siteUrl: '" + ORIGIN + "'").replaceAll("[OFFER_SLUG]", "spring-sale");

const ROUTE = path.join("src", "pages", "spring-sale.astro");
const INDEX = path.join("src", "pages", "spring-sale", "index.astro");
const VARIANT = path.join("src", "pages", "spring-sale", "v", "[variant].astro");
const RULES = [
  "    '/spring-sale': { maxAge: 300, swr: 86400 }, // offer spring-sale",
  "    '/spring-sale/v/[variant]': { maxAge: 300, swr: 86400 }, // offer spring-sale variants",
];

const relativeImports = (source: string): string[] =>
  [...source.matchAll(/from "(\.[^"]+)"/g)].map((m) => m[1] as string);

test("flat shape equals the kit patterns with the slug and origin filled", () => {
  const out = offerRouteWrites({ slug: "spring-sale", shape: "flat", staticOrigin: ORIGIN });
  expect([...out.writes.keys()]).toEqual([ROUTE, VARIANT]);
  expect(out.writes.get(ROUTE)).toBe(pinned(kit("pattern-emdash-offer-route.astro")));
  expect(out.writes.get(VARIANT)).toBe(pinned(kit("pattern-emdash-offer-variant-route.astro")));
  expect(out.routeRules).toEqual(RULES);
});

test("a null static origin keeps the Astro.site expression", () => {
  const out = offerRouteWrites({ slug: "spring-sale", shape: "flat", staticOrigin: null });
  expect(out.writes.get(ROUTE)).toContain("siteUrl: Astro.site?.origin");
});

test("index shape deepens the route imports and resolves the same targets", () => {
  const flat = offerRouteWrites({ slug: "spring-sale", shape: "flat", staticOrigin: ORIGIN });
  const index = offerRouteWrites({ slug: "spring-sale", shape: "index", staticOrigin: ORIGIN });
  expect([...index.writes.keys()]).toEqual([INDEX, VARIANT]);
  expect(index.writes.get(VARIANT)).toBe(flat.writes.get(VARIANT));
  const flatImports = relativeImports(flat.writes.get(ROUTE) as string);
  const indexImports = relativeImports(index.writes.get(INDEX) as string);
  expect(flatImports.length).toBeGreaterThan(0);
  expect(indexImports).toEqual(flatImports.map((spec) => "../" + spec));
  const resolved = (file: string, specs: string[]): string[] => specs.map((spec) => path.resolve("/project", path.dirname(file), spec));
  expect(resolved(INDEX, indexImports)).toEqual(resolved(ROUTE, flatImports));
  expect(index.writes.get(INDEX)).toBe(
    (flat.writes.get(ROUTE) as string)
      .replaceAll('"../emdash/', '"../../emdash/')
      .replaceAll('"../layouts/', '"../../layouts/')
      .replaceAll('"../components/', '"../../components/'),
  );
  expect(index.routeRules).toEqual(RULES);
});

test("deletes name only the offer page files that exist", () => {
  const base = { slug: "spring-sale", shape: "index" as const, staticOrigin: ORIGIN };
  expect(offerRouteWrites(base).deletes).toEqual([]);
  expect(offerRouteWrites({ ...base, existingFiles: [] }).deletes).toEqual([]);
  expect(offerRouteWrites({ ...base, existingFiles: [ROUTE, INDEX, VARIANT, "src/pages/other.astro"] }).deletes).toEqual([ROUTE, INDEX, VARIANT]);
  expect(offerRouteWrites({ ...base, existingFiles: [ROUTE] }).deletes).toEqual([ROUTE]);
});
