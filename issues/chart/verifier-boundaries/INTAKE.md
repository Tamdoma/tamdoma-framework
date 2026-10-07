# Intake: verifier-boundaries

## Scope
Build verifiers read the real producer artifacts (schema recommendations, sitemap routes, transport and visible copy, dist root) and pass correct builds while failing broken ones.

Owner of #174 (dist branch here; video branch consumes mockup-delivery/forks/video.md; empty-TMPDIR branch off route). #169 in Fog. Territory code M9 in the 2026-10-06 opening map (Stopsol build, release dbfc9b7db, framework HEAD 09f8b8047).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#166
- GitHub: Tamdoma/tamdoma-framework#169
- GitHub: Tamdoma/tamdoma-framework#170
- GitHub: Tamdoma/tamdoma-framework#174
- Operator: 2026-10-06 chart-issues note "I just pulled a new series of issues that were found during the project build in a consumer repo. We need to consolidate and chart them all out." Split approved 2026-10-06.

## Source: Tamdoma/tamdoma-framework#166
# Page-assembly-finalize verifiers: schema verifier needs JSON spec, sitemap verifier maps x/index.html to /x/index

Source: Tamdoma/tamdoma-framework#166
URL: https://github.com/Tamdoma/tamdoma-framework/issues/166

Unverified intake.

## Observation
Two dev-build-astro verifiers fail on correct output during `finalize/page-assembly-finalize`:

1. `scripts/verify-schema-conformance.js` runs `JSON.parse` on `--schema-recommendations-path`. The producer (seo-planning) writes `schema-recommendations.md`, and the blueprint binds that `.md` path, so every real run reports `SCHEMA_SPEC_UNCONSUMED`. The fixtures used `.json`, so the self-test never caught it. Local fix in Stopsol: the verifier reads fenced json blocks from the markdown spec (zero blocks or a parse error is still `SCHEMA_SPEC_UNCONSUMED`), and the fixtures are converted to `.md`. The self-test passes.
2. `scripts/verify-sitemap.js` `expectedPageUrl` maps only the root `index.html` to a slash. Every other `x/index.html` becomes `/x/index`, which is wrong for `build.format: 'directory'` (Astro serves it at `/x/`). On Stopsol (`trailingSlash: 'always'`) that gave 90 false findings (SITEMAP_DIRTY_LOC, canonical/og:url HEAD_TAG_MISMATCH). Local fix: any `/index.html` suffix maps to its folder URL. The self-test passes, and Stopsol now reports only real findings.

## Location
Stopsol, phase development-page-assembly-finalize (36), 2026-10-05. Files: `dev-build-astro/scripts/verify-schema-conformance.js`, `dev-build-astro/scripts/verify-sitemap.js`, `scripts/fixtures/schema-conformance/*`.

## Reproduction
Run either verifier on a directory-format build with the markdown schema spec bound. Every time.

## Expected behavior
The verifiers accept the real producer format and the directory build format.

## Urgency
Blocks the finalize gates with false failures. Workaround: the local fixes above.

## Source: Tamdoma/tamdoma-framework#169
# Page assembly emits no JSON-LD although schema-recommendations is an input

Source: Tamdoma/tamdoma-framework#169
URL: https://github.com/Tamdoma/tamdoma-framework/issues/169

Unverified intake.

## Observation
After development-page-assembly (dev-assemble-batch), no route rendered an `application/ld+json` script. page-assembly-finalize Step 9 found emission missing and the agent added it ad hoc (src/data/shared/schema-graph.ts, src/utils/schema-graph.ts, one script in BaseLayout head) for 31 routes.

## Location
dev-assemble-batch and dev-build-astro page-assembly / page-assembly-finalize. Stopsol, 2026-10-05, spec in seo-planning `schema-recommendations.md`.

## Reproduction
Run page assembly on a project with schema-recommendations, then inspect dist for ld+json. Seen once.

## Expected behavior
A defined step owns JSON-LD emission from schema-recommendations, so finalize only verifies it.

## Urgency
Without the ad hoc fix the schema gate fails. Workaround: the finalize agent wrote the emitter.

## Source: Tamdoma/tamdoma-framework#170
# dev-build-astro verifiers flag non-content: consent gate matches gtm.js in a selector, Check 5 counts script bodies as copy

Source: Tamdoma/tamdoma-framework#170
URL: https://github.com/Tamdoma/tamdoma-framework/issues/170

Unverified intake.

## Observation
Two defects showed up in this run.

1. `verify-consent-lifecycle.js` `hasAnalyticsOutput` treated any `googletagmanager.com/gtm.js` substring as analytics output. The kit `thank-you.astro` lead-seed script contains that string in a querySelector, so a site with no analytics failed with 3 consent findings. Fixed locally by matching only the loader URLs `googletagmanager.com/gtm.js?id=` and `googletagmanager.com/gtag/js?id=`. The self-test passes.

2. verify-astro-architecture Check 5 (`scripts/lib/architecture/scan-helpers.js` `findLiteralTextContent`) did not strip `<script>` and `<style>` bodies, so inline script code counted as hardcoded page copy. The kit's own `thank-you.astro` fails strict Check 5 the same way. Check 6 also warns on `<head>` and `<key>` inside a script comment. Fixed locally for Check 5 by removing script and style bodies first. The arch self-tests pass. Check 6 is unchanged.

## Location
dev-build-astro verifiers. Stopsol, phase development-page-assembly-finalize, 2026-10-05.

## Reproduction
Build a site that includes the kit thank-you page and no analytics, then run both verifiers. Always.

## Expected behavior
The verifiers flag real analytics loaders and real page copy only.

## Urgency
Both block phase 36 on a correct site. Local fixes applied.

## Source: Tamdoma/tamdoma-framework#174
# Render-verify runners: render coverage ignores dist_root, image coverage ignores video poster and source

Source: Tamdoma/tamdoma-framework#174
URL: https://github.com/Tamdoma/tamdoma-framework/issues/174

Unverified intake.

## Observation
Two runner defects showed up in test-verify route `render` (phase development-render-verify).

1. render-paragraph-coverage `scripts/lib/handoff.ts` `resolveDistPath` read `inputs.dist_path` but not `inputs.dist_root`, which is the key the test-verify render subroutines declare. It fell through to the producer's `outputs.deliverable_dir` (the Astro project root `website/`), walked the project root instead of `website/dist/`, and halted with `PAIRING_UNMATCHED_FILE: ... map route /404 has no built HTML page`. The image runner already accepts `dist_root` (image-slot-coverage `handoff.ts:151`). Fixed locally by reading `dist_root` first. Fixtures pass. Also note that `deliverable_dir` is a dist candidate in both runners, but for Astro producers it is the project root.

2. image-slot-coverage `scripts/lib/rendered-images.ts` collected only `<img>` elements. The homepage hero renders `<video poster="/images/hero-poster.jpg">` with `<source src="/video/hero.mp4">`, so the poster and video slots were always reported `EMPTY`, though both files exist and match the approved mockup. Fixed locally by also collecting `video[poster]` (poster attribute) and `video source[src]`. Fixtures pass.

Side note: `verify-fixtures.ts` for image-slot-coverage fails with ENOENT when `TMPDIR` is empty in the environment. `tmpdir()` then resolves into a repo-root `tmp/`.

## Location
`.claude/skills/_shared/libraries/render-paragraph-coverage/`, `.claude/skills/_shared/libraries/image-slot-coverage/`. Stopsol, 2026-10-05.

## Reproduction
Run test-verify route render with `inputs.dist_root` and a producer whose deliverable_dir is the project root, on a page with a hero video. Always.

## Expected behavior
The runners read the declared dist input and treat video poster and source as image-slot media.

## Urgency
Blocks render verify on a correct site. Local fixes applied.

## Agent findings
- #166.1 schema reader expects JSON, producer emits Markdown fragment blocks; #166.2 sitemap must read trailingSlash/build.format (A,B). LESSONS 101,104.
- #170 transport scanner and visible-copy scanner misread script bodies (probe P06) (A,B).
- #169: schema-graph-rendering.md:11 owns emission and was injected in Stopsol's release (615211271) (A); batch handoffs carry no schema binding (batch-size-fit.ts:67-75) and dev-assemble-batch SKILL.md:55-57 forbids other reads (B R01).
- Cross-cutting: Stopsol's local framework patches target release dbfc9b7db and several conflict with HEAD; leaves are designed from HEAD, never ported from the Stopsol diff (A,B).
