# Intake: route-source-map

## Scope
Owns #98 and #101. Leaves: page-map (build emits the map, coverage reads it and fixes its two extractor defects), changelog-links (canonical precedence and link proof from the map), blocked by page-map.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#98
- GitHub: Tamdoma/tamdoma-framework#101
- Operator: 2026-09-28 "go seeds, make sure that the fixes aren't already in, and consolidate them properly."

## Source: Tamdoma/tamdoma-framework#98
# cast-draft-changelog halts on valid links: explicit canonical_domain ignored, data-driven pages never count as changed

Source: Tamdoma/tamdoma-framework#98
URL: https://github.com/Tamdoma/tamdoma-framework/issues/98

Unverified intake.

## Observation
Two behaviours make the changelog halt on links that are correct:
1. `deriveCanonicalDomain` only uses the handoff's `inputs.canonical_domain` when the deploy config lists more than one host. With exactly one deploy host (for example the workers.dev staging host) that host wins and the explicitly supplied production domain is ignored, so every link to the real domain halts as `nonCanonicalLink`.
2. `checkClaimLink` treats a page as changed only when its route file itself (`src/pages/.../index.astro` etc.) is in the changed files. On sites where the route is a thin wrapper and the content lives in imported data or template modules (JSON under `src/data/`, page templates, `import.meta.glob` content), a real content change never touches the route file, so the link halts as `linkUnmappedToChangedPage`. Dynamic `[slug]` routes are not resolved either.
Observed in the Flexadur consumer (Astro site, page content in `src/data/pages/*.json`, routes wrap `src/page-templates/*`). Still present in release 281a0cd6.

## Location
`.claude/skills/cast-draft-changelog/scripts/derive-canonical.ts` (`deriveCanonicalDomain`) and `scripts/link-check.ts` (`checkClaimLink`, `pageRouteCandidates`).

## Reproduction
1. Deploy config with one host (workers.dev), handoff with `canonical_domain` set to the production domain; claim a link on the production domain. Halts `nonCanonicalLink`.
2. Change only a page's data file (e.g. `src/data/pages/returns.json`) and claim a link to `/povrat/`. Halts `linkUnmappedToChangedPage`.
Happens on every run with these inputs.

## Expected behavior
An explicit `canonical_domain` input is honoured, and a page counts as changed when a file its route renders from changed.

## Urgency
Makes the changelog skill unusable on data-driven sites and before the production domain is attached. Workaround used locally: a patch that prefers the explicit domain and follows the route file's import graph (overwritten by every framework update).

## Source: Tamdoma/tamdoma-framework#101
# render-paragraph-coverage halts with PAIRING_UNMATCHED_FILE on nested routes that share a final segment

Source: Tamdoma/tamdoma-framework#101
URL: https://github.com/Tamdoma/tamdoma-framework/issues/101

Unverified intake.

## Observation
`test-verify` with route `render-minimal` halted in `verify/render-coverage` with `PAIRING_UNMATCHED_FILE`, so the render-coverage gate could not run at all, even though the built dist was correct.

The project is a combined Astro site with two landing pages. Each has a nested thank-you page: `/botox-filler/claim-thank-you/` and `/hydrafacial/claim-thank-you/`. Their data files are `botox-filler-claim-thank-you.json` and `hydrafacial-claim-thank-you.json`.

In `route-pairing.ts`, `pairOne` pairs a data file in one of two ways: through the composition map's custom page route, or by `routeFinalSegment(page.route) === dataFile.slug`. For these two files neither resolves. The final segment `claim-thank-you` is shared by both routes and does not equal either file slug.

Each page data file written by `dev-build-astro` already declares its own top-level `route` field, for example `"route": "/botox-filler/claim-thank-you/"`.

Also seen in the same gate:
- `data-extractor.ts` emits a literal `content` key reference as a paragraph. An example is `"content": "treatmentList"`, which points at a sibling structured list object. The reference is reported as `RENDER_PARAGRAPH_MISSING`, and the runner exits 1 even though every list item renders.
- It extracts 0 paragraphs from SECONDARY archetype pages (form-error, 404), whose copy lives outside `blocks[].content`.

## Location
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/route-pairing.ts` (`pairOne`)
- `render-paragraph-coverage` `data-extractor.ts`
- Workflow: `test-verify` phase `development-render-verify`, blueprint `advertising-landing-page`. Consumer install on release 44612466; the file is unchanged in release 8e771b179.

## Reproduction
1. Build an Astro project where two data files map to nested routes that share a final segment (`/a/claim-thank-you/`, `/b/claim-thank-you/`) and whose slugs differ from that segment.
2. Run `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/run-coverage.ts --handoff <verifier handoff>`.

It happens every time.

## Expected behavior
Each data file pairs with its built route, and paragraph coverage runs across all routes.

## Urgency
The render-verify gate is blocked for any multi-LP advertising build with nested thank-you pages.

Known workaround, applied locally: in `pairOne`, first match the data file's top-level `route` against the built routes with `normalizeRoute`, then fall back to the existing strategies. With it, the fixtures pass 4/4 and 9/9 routes pair. The `treatmentList` false positives still need a handoff-directed WARN downgrade.

```diff
 function pairOne(dataFile: DataFile, pages: HtmlPage[], compositionMapsPath: string): HtmlPage {
+  const declared = declaredRoute(dataFile);
+  if (declared !== undefined) {
+    const page = pages.find((candidate) => normalizeRoute(candidate.route) === normalizeRoute(declared));
+    if (page !== undefined) return page;
+  }
   if (compositionMapsPath.length > 0) {
...
+function declaredRoute(dataFile: DataFile): string | undefined {
+  try {
+    const value = JSON.parse(readFileSync(dataFile.file, 'utf8')) as unknown;
+    if (typeof value !== 'object' || value === null) return undefined;
+    const route = (value as Record<string, unknown>).route;
+    return typeof route === 'string' && route.trim().length > 0 ? route : undefined;
+  } catch { return undefined; }
+}
```

## Source: operator 2026-09-28
Round 1: "1a | 2a | 3a | 4 - When did this happen? Explain to me the issue that triggered this. I need to know and figure out why there would be a website that has no index at all. I'm asking because we have the landing pages workspace in the framework, which is built exclusively for landing pages. | 5a | 6 - But do we have any committing mechanism? How does it work? We need to commit fast and often. If you have something better, lease tell me and consult with B and C if needed. | 7a"

Round 2: "1a | 2a | 3a | 4a |"

## Agent findings
- #101: `route-pairing.ts:15-29,61-68` pairs by final segment and never reads the data file's own `route` field. `data-extractor.ts:78-83` treats `content` reference strings as prose and misses SECONDARY archetype copy outside `blocks[].content` (B, C).
- #98: `derive-canonical.ts:15-24` lets a single deploy host override `canonical_domain`. `link-check.ts:38-51` maps a link only to `src/pages/<route>.{astro,md,mdx}`, ignoring data, templates and dynamic routes (B, C).
- dev-build-astro stays for website and landing builds (remove-legacy-route DC2), so both defects are live (B).
