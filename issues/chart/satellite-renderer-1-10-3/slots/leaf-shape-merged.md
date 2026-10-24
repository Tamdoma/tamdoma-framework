# Leaf shape: merged notes (A, B)

Sources: A's own research, B's blind notes `slots/leaf-shape-B.md`.

## Pick

- One release leaf owns the six fixes, their proofs, version metadata and the single 1.10.3 freeze. No prerequisite leaf, no separate live-run leaf. Sources #364, #367, #371, #372, #373; #366 stays open and out of sources. (A,B)
- Reason: `dev-render-satellite/test/record-expectations.ts` `verifySourceDrift` compares current source output with the version named in `modules.json`, so any source-only merge fails while current is 1.10.2, and bumping the version early fails the frozen-current checks; the fixes also share `styles.ts`, `render-page.ts` and `site-dist.ts`. (B; A confirmed `freeze-renderer.ts` refuses an existing version and found no sibling leaf touching bundle files)
- Cost: one larger review; integration owned by one seat. (A,B)

## Proof per outcome

- #364 wrap: real Chromium geometry at 360px with the reported long domain; tables and code keep their scroll. Existing viewport-fit browser setup. (A,B)
- #367 aliases: computed foreground per declared scheme on profile cards and the split aside, plus the existing per-site contrast check on emitted output. (A,B)
- #366 part hero: all four variants with a background photo, long title, home and a non-home route, 360px and desktop; scrim and white foreground contract asserted directly; an insufficient foreground (such as the dark default) or a weakened scrim fails the existing contrast evaluator. (A,B; wording per B Q2)
- Colour allowlist: `scripts/check-colour-allowlist.ts` `inspectDecl` rejects literal component colours, so the white backing, black scrim and white aliases need a narrow allowance with unrelated literals still rejected. (B)
- #371 photo: initial HTML carries one `<img>` with intrinsic size, sized WebP derivatives, eager load and high fetch priority; source photo untouched; provenance kept. Plus one real Lighthouse run of the existing per-site audit on frozen 1.10.3 output for a site whose hero is a large real photo, passing the configured floors. (A,B)
- #372 preload: one preload, the body family's 400 face, chosen by role instead of manifest order; `font-display: swap` kept. The #372 report measured body-only preload at performance 95-99 and CLS 0-0.029. A second preload would compete with the LCP photo. (A,B: B "keep the one-preload contract", A after weighing heading 700)
- #373 menu: drawer, overlay and sheet at phone width: toggle and every nav link separately visible and clickable, real taps. Existing phone-chrome browser setup. (A,B)
- Freeze: 1.10.3 complete, current, source agrees, earlier frozen versions unchanged against the branch base. Freeze once after source checks pass; never repair a published bundle in place. (A,B)

## Live run

- Lighthouse 12.8.2 is not on this host's PATH; the audit calls `lighthouse` from PATH (`audit-core.ts` `runLighthouse`). A charted probe installed it into a temporary directory with `npm install --prefix <tmp> lighthouse@12.8.2` and ran the audit's own command form against a local page with the system Chrome: exit 0, performance 1. (A)
- The #371 photo is not available locally (consumer checkout holds no network state). Representative input: the framework's own `dev-build-astro/test/remote-image/site/src/assets/hero.jpg`, a 1600x900, 570,450-byte baseline JPEG photo (#371's was 1536x1024, 672,249 bytes). The report states it is not the original photo. (A; B R3 asked for this limit to be named)
- One site, one audit session; no network replay, model call, deploy or consumer-repo write. (A,B)

## Pitfalls

- Early freeze makes later repairs illegal: freeze once, at the end. (A,B)
- Allowlist exception admitting arbitrary colours: narrow allowance, deliberate unrelated literal still fails. (B)
- Small page hides #371: large real photo, real Lighthouse on frozen output. (A,B)
- Source-only browser checks miss packaging: final checks on the frozen bundle. (A,B)

## Where slots differ

- None open. B's homepage-only hero dissent stays recorded in `forks/hero-scope.md`.
