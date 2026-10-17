# Brief U1: route-families scan module (leaf convert-route-families)

## 1. Goal

Create `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts` — the single route-family classification for EmDash conversion (plan decisions D1, D2, D4, D5, D9, D10). Every convert step will read its result; later units wire it in. Worktree: `/home/ivan/.akrogon/worktrees/framework/convert-route-families-u1`.

## 2. Numbered acceptance criteria

1. `scanRouteFamilies(projectDir, compositionMapsDir, offerSlug)` returns `{ families, pagesRouteWritten, aboutDropped, converterWrites, skipDataImports, adaptedRoutes, findings }` per the interface below.
2. An SSR family route (`export const prerender = false`, file unreadable, or a `prerender` value the reader cannot evaluate) with no matching template yields `kind "kept_ssr"`; with a matching template yields finding `SSR_FAMILY_TEMPLATED`. A static family with a template yields `collection`; without, outside `products`/`categories`, finding `STATIC_FAMILY_NO_TEMPLATE`; `products`/`categories` always yield `storefront`. A template with no matching family route yields `TEMPLATE_NO_ROUTE` unless its `templateType` is `products` or `categories`.
3. `converterWrites` contains the always-written src/pages paths (index, 404, sitemap.xml.ts, sitemap-[collection].xml.ts), `src/pages/[slug].astro` and `src/pages/about.astro` when `hasPagesData || dropAbout`, each collection family's `src/pages/<dir>/[slug].astro`, and offer `writes` keys when `offerSlug` is non-null — exactly what the deleted `predictedWritePaths` produced (same file at `scripts/lib/convert-shared.ts`, read it for parity).
4. Every `converterWrites` path existing on disk as SSR yields finding `ROUTE_OVERWRITES_SSR`. When `offerSlug` is non-null, existing `src/pages/<offerSlug>.astro` or a `src/pages/<offerSlug>/` directory yields `OFFER_URL_TAKEN`.
5. Kept-route rule (D4): candidates are `src/pages/**` `.astro` files not in `converterWrites`, not under a storefront dir, not SSR, and not already recorded in `.emdash/written-hashes.json`. A candidate that imports a basename in {BaseLayout.astro, Header.astro, MobileNav.astro, Footer.astro} converts iff `canRewriteStaticRoute(source)` AND its rel path appears in some `.page-map.json` entry's `sources`; otherwise finding `KEPT_ROUTE_IMPORT_DROPPED` naming the route. Converting candidates land in `adaptedRoutes`.
6. `skipDataImports` = converterWrites ∪ every file under storefront dirs ∪ adaptedRoutes ∪ every SSR `src/pages/**` file.
7. `rewriteStaticRoute` is moved here verbatim from `scripts/write-profile.ts` (with its doc comment), with the null-guards extracted into `canRewriteStaticRoute(source)` (source contains "BaseLayout", a `<BaseLayout ... title=...>` match, and a closing `---` frontmatter) which `rewriteStaticRoute` calls — same verdict logic, no behavior change.
8. `existingRouteIsSsr(absPath)` returns true when the file exists and its source is unreadable, declares `export const prerender = false` (also `prerender: false` inside frontmatter), or has a prerender value that is not statically evaluable; false when the file is absent or prerender is true/undeclared. Astro files: read frontmatter between the first `---` pair only; .ts/.js: whole source.
9. Zero findings on the committed `test/fixture` (families: locations→collection, products→storefront, categories→storefront, pagesRouteWritten+aboutDropped true).

## 3. Read-first list

- `scripts/lib/convert-fit.ts` (FitFinding, Attempt, projectRelative, compositionFindings template parsing)
- `scripts/lib/convert-shared.ts` (listFilesRecursive, importSpecifiers, isUnderDir, loadTemplateCompositions, parseTemplateComposition, predictedWritePaths — parity target, written-hashes reader)
- `scripts/write-profile.ts` (`rewriteStaticRoute` at ~287-338, STATIC_FAMILIES, family loop, about-drop logic — move/copy these semantics)
- `scripts/lib/offer-routes.ts` (offerRouteWrites, escapeJsString)
- `.claude/skills/dev-build-astro/kit/emdash/schema-slug.ts` (toSchemaSlug)
- `test/fixture/src/pages/`, `test/fixture/.page-map.json`, `test/fixture/inputs/composition-maps/templates/locations.json`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Create one file, `scripts/lib/route-families.ts`, exporting:

```ts
export type RouteFamilyKind = "collection" | "storefront" | "kept_ssr";
export interface RouteFamily { dir: string; slug: string; kind: RouteFamilyKind; route: string; template: string | null }
export interface RouteFamilyScan {
  families: RouteFamily[];
  pagesRouteWritten: boolean;
  aboutDropped: boolean;
  converterWrites: Set<string>;   // posix project-rel paths
  skipDataImports: Set<string>;   // posix project-rel paths
  adaptedRoutes: string[];        // posix project-rel paths
  findings: FitFinding[];         // import type FitFinding from "./convert-fit" (type-only, no runtime cycle)
}
export function scanRouteFamilies(projectDir: string, compositionMapsDir: string, offerSlug: string | null): RouteFamilyScan;
export function canRewriteStaticRoute(source: string): boolean;
export function rewriteStaticRoute(source: string, routeFile: string, projectDir: string, siteTitle: string, staticOrigin: string | null): string | null;
export function existingRouteIsSsr(absPath: string): boolean;
export const STATIC_FAMILIES: ReadonlySet<string>; // {"products","categories"} — moves here from convert-shared
```

Family↔template match: `toSchemaSlug(dir) === templateType` (dir names that toSchemaSlug throws on match nothing → no template). Parse template files one by one via `parseTemplateComposition` inside try/catch — files it throws on contribute no family match and no scan findings (compositionFindings already reports COMPOSITION_INVALID for them). `slug` in RouteFamily = `toSchemaSlug(dir)` when valid else the raw dir. Findings carry `path` as a posix project-relative path (route file for SSR_FAMILY_TEMPLATED + STATIC_FAMILY_NO_TEMPLATE, `inputs`-relative composition path for TEMPLATE_NO_ROUTE, the colliding path for ROUTE_OVERWRITES_SSR/OFFER_URL_TAKEN/KEPT_ROUTE_IMPORT_DROPPED) with `detail` naming family/route/template and `fix` describing the operator action. Owned paths: `scripts/lib/route-families.ts` only. Landing first: nothing; U2/U3 consume this module.

## 5. Do-not, reasons and exceptions

- Do not edit `convert-fit.ts`, `convert-shared.ts`, `write-profile.ts`, or any test — later units and the planner own those; a needed signature difference returns a mismatch with evidence.
- Do not write or edit tests. A test that is wrong returns a mismatch.
- Do not add options, fallbacks, or speculative parameters — the interface above is the contract.
- Do not mark offerSlug==null paths with offer logic; OFFER_URL_TAKEN never fires at launch-preflight.
- Restating: exclusions keep this a leaf module for U2/U3; any deviation needs a mismatch return, not improvisation.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. Read the files in section 3; copy `rewriteStaticRoute` verbatim and split the predicate.
3. Write the module (~250-350 lines): prerender reader, family scan, collision checks, kept-route check, sets.
4. Smoke-run: create `$TMPDIR/rf-smoke-XXXX` with `import { scanRouteFamilies } from "<abs>/scripts/lib/route-families.ts";` calling it on `test/fixture` (`compositionMapsDir = test/fixture/inputs/composition-maps`, `offerSlug = null`), printing families/findings; assert zero findings and families as in criterion 9. Then a second call on a copied fixture with `export const prerender = false` injected into `src/pages/locations/[slug].astro`: assert `kept_ssr`, and on a copied fixture with a `templates/blog.json` (copy of locations.json with templateType blog): assert `TEMPLATE_NO_ROUTE`.
5. Typecheck: `bun x tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun scripts/lib/route-families.ts` from the skill dir.
6. Commit only `scripts/lib/route-families.ts` with a conventional message.

Advisory: 1 file, under 30 turns.

## 7. Commands

- `bun x tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/dev-build-emdash/scripts/lib/route-families.ts`
- The smoke script from step 4 (`bun $TMPDIR/rf-smoke-*/smoke.ts`).

## 8. Done-when, evidence and report

Module exists, typechecks clean, smoke output shows the three assertions green, commit id returned. Fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
