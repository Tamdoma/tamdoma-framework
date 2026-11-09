# Design: raster-image-gate

## Binding decisions, verbatim

From `issues/chart/astro-output-gates/forks/raster-rule.md`, Taken (A's pick under autopilot, 2026-11-08: 1a 2a; decided by signposts 1a, 5a, 6a and 2a):

- D1 Owner: `scripts/verify-astro-architecture.js`, a new check module under `scripts/lib/architecture/`, run on `--dist-root` inside the existing blocking `architecture-compliance` gate; fails in normal and strict modes, no waiver flag; each finding names the built page, the URL and the fix (render through OptimizedImage/Astro Image or the site-media pipeline).
- D2 Rule: every `<img src>`, `<img srcset>` and `<picture><source srcset>` URL in built HTML that resolves, after stripping query/hash and the build-origin `base`, to a same-site raster file (png, jpg, jpeg, webp, avif, gif) passes only when it is (a) a `url` or `candidates[].url` of the published `site-media-map.json`, bound offer maps included, or (b) a build-emitted file: no file at the same path under the project's `public/`, and format webp or avif. No assets-directory prefix test. SVG and remote URLs are outside the rule. The checker reads the map, never a copy of the publisher's keep rule.
- D3 Text: SKILL.md Prohibited Operations row and `libraries/prohibitions.md` Prohibition 0 reworded to the D2 output rule; the "without explicit width/height" blocking claim removed; no claim that the wrapper enforces dimensions universally, nor that a passing webp proves Astro transformed it. The architecture-compliance gate description in `verification-gates.json` names the new check.
- D4 Proof: the verifier's own self-test over dist fixtures through the real CLI, wired like the existing `--self-test-*` entries: fails on a public/ PNG in `<img>`, a PNG `srcset` candidate, a `public/_astro/` PNG, an emitted unprocessed `/_astro/*.png`, a wrapper string `/images/x.webp` absent from the map; passes on an emitted `/_astro/*.webp`, a map-kept logo PNG, a map webp candidate, an SVG and a remote Shopify URL.

Reason: the built page shows what ships whatever wrote it (component, layout, JSON-driven `src`, a later edit, the wrapper's string pass-through); the publisher's kept logo is a map entry, so no exemption list. Rejected: a source-only `<img>` contract (wrapper pass-through and `.svelte` islands keep the harm), a format-only denylist (a raw webp passes), width/height on every raw tag (the kit header logo fails; not the reported harm), a byte-size threshold, a blanket dist `<img>` ban (the wrapper emits `<img>`).

Exclusions: CSS `background-image` rasters, image weight budgets and width/height enforcement are not this leaf's. Social preview images are the social-preview-card issue's.

Session signposts (`issues/chart/astro-output-gates/forks/signposts.md`): 1a the named owner enforces; 4a affected consumers recover by rerunning their build, no repair command; 5a fix at the source; 6a halt with a named fix, no waiver.

Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Here: each done-criterion is proven by the verifier's own self-test over hand-built dist fixtures through the real CLI, the cheapest test at the real boundary; no browser, build or live run; a deliberate break (dropping the map lookup) turns the map-logo case red; no test keeps a hand-copied list of map entries, the fixture map is the input.

## Leaf architecture

- Owned: a new module in `.claude/skills/dev-build-astro/scripts/lib/architecture/`, its call and self-test entry in `scripts/verify-astro-architecture.js`, its fixtures under `scripts/fixtures/` (or the directory existing self-tests use), the `package.json` script line for the self-test beside the existing `--self-test-*` lines, the SKILL.md Prohibited Operations row, `libraries/prohibitions.md` Prohibition 0, and the `architecture-compliance` description in `verification-gates.json`.
- Interfaces: the check takes `projectPath`, the asserted `distRoot` and the bound offer slug, and returns the verifier's usual `{ ok, files|findings, message }` result.
- Consumers of changed state: `verify-astro-architecture.js` main loop (adds the check to its blocking set); `run-verification-gates.ts` runs `architecture-compliance` unchanged. No existing check's preconditions change.
- Reusable: `lib/dist-dir.js` `assertDistRoot` (dist root and `.build-origin.json`), `lib/walk-files.js`, the font-delivery self-test pattern (temp copy of a fixture, real dist root).
- Open for the plan: the HTML parser (an existing dependency such as `node-html-parser` used by `verify-sitemap.js`, or the verifier's own scan helpers); how the bound offer map path is located (the offer layout `public/offers/<slug>/site-media-map.json` or the recorded map path); how `base` is read from `.build-origin.json`.
- Existing kit callers: `kit/typed-header-template.astro` renders the logo from `site-chrome.json`, which the publisher rewrites to the map URL, so it passes; the plan confirms this against the fixture.
