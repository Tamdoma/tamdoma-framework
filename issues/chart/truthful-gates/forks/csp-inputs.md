# CSP compile finds its own inputs and outputs (#810, #825)

## Question

Q1. How do the CSP writer and freshness check get font and embed inputs?
Q2. Where do the writer's outputs go?
Q3. How does the freshness check get the inputs a caller can still leave out (analytics, forms)?

### Carries

Seed decisions #810, #825 (forks/seed-810.md, seed-825.md); #810's embed fix "becomes canonical … after the operator verifies the walk's results", font part not fixed (N3 holds the embed port only, signpost 6a). Signpost 3a.

## Findings

- `write-policy.ts` `collectContributions` and `verify-csp-freshness.ts` read only caller-passed inputs; `resolveOutput` joins relative outputs to `--project`; `setup.md` repeats `[output_path]` in all three flags (A, B, C).
- `phases/font-setup.md` writes `<project>/font-delivery.json`; Check 21 (`css-checks.js`) reads it; Buffalo has it at `website/font-delivery.json`; the design-stage `_font-delivery.json` files under `.spec/` must never be read (A, B, C).
- main drifted under the walk on both CSP scripts (`headers-cache-region`); the embed fix is re-written on main with the diff as reference (A, B, C).
- `dev-build-emdash/scripts/write-profile.ts` copies `<project>/csp-policy.json` into `src/emdash/` only during conversion; `dev-cf-workers-deploy/scripts/deploy-core.ts` reads `src/emdash/csp-policy.json` on every deploy (C rebuttal 7; A saw the copy).
- `post-build-gate.md` "CSP evidence pre-check" tells the agent to pass the freshness check the same flags as the writer, so a narrowed policy passes (B D6).
- Buffalo records `"source": "google"` and self-hosts through Fontsource; deleting the google branch would break the `<link>` fallback in font-setup Step 3F (B D7, C 5): not taken.
- Charting proof: `bun test ./.claude/hooks/tests/csp-compiler.test.ts` on main 9c9a9f63d7, 2026-11-22, 27 pass 0 fail. Limits: existing writer behavior only.

## Taken

A's pick under autopilot, 2026-11-22, corrected after the final-shape check (slots/final-shape-B.md X6 to X8, final-shape-C.md lines 5, 6).

Q1: both scripts find `<project>/font-delivery.json` and `<project>/src/offers/*/font-delivery.json` by name through one discovery function; `--font-delivery` removed, with every caller: setup.md, build-verify.md (its `font_delivery_path` input) and the blueprint's development-build-verify `font_delivery_path` input, which points at the design-stage `_font-delivery.json`. A missing analytics file is no contribution in both writer and checker, stated once in the script (B X8). After N3, the walk's `findEmbedNotes` (`<project>/csp-embed-*.json`) joins the same function and `--embed` is removed.
Q2: outputs fixed at `<project>/public/_headers` and `<project>/csp-policy.json`; `--out-headers`, `--out-policy` removed; when `<project>/src/emdash/` exists the writer also writes `<project>/src/emdash/csp-policy.json`, and setup.md's EmDash second run is deleted (C). `dev-cf-workers-deploy/scripts/deploy-core.ts` `readExpectedGoLiveCspHeader` remedy string and its test change in the same leaf (B X6, C). build-verify.md restore prose deleted.
Q3: after N3, `verify-csp-freshness.ts` enters the registry on route `build-verify` only, the one route that binds `forms_path` (as `form-declarations` does), with `${project_path}`, `${dist_root}`, `${analytics_config_path}`, `${forms_path}`, so a writer run that left a flag out fails `CSP_STALE` (B D6; route per B X7, C).

Reason: one entry point that finds its own inputs (signpost 3a) removes the caller mistake class for both seeds; the checker's inputs come from the registry, not from the writer's call. Rejected: refuse-to-narrow (trains its own bypass, B; blocks legitimate removals, C); mandatory flags (keeps the mistake class); cwd resolution (moves the stray files to the runner's cwd, B D8); deleting the google branch (breaks font-setup Step 3F's `<link>` path).

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot.

- The "missing analytics file is no contribution" line is withdrawn (B C2, correcting B X8): `verify-analytics-id.js` and `verify-consent-lifecycle.js` already fail a path to a missing file on every building route, and the line would let a mistyped path compile a policy with no analytics and exit 0.
- `font_delivery_path` leaves every blueprint that binds it on build-verify: `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `landing-pages/blueprints/advertising-landing-page.md`, `global/blueprints/_template.md`; `blueprint-phase-split.test.ts` follows (B C1, C).
- Tests passing a font note from outside the project (`csp-spine.test.ts`, `live-worker-proof.ts`, `csp-compiler.test.ts`) move it to `<project>/font-delivery.json`; `csp-build-materialization.test.ts`, `csp-headers-freshness.test.ts`, `dev-build-emdash/test/write-profile.test.ts` and `dev-cf-workers-deploy/test/deploy-core.test.ts` follow the flag removal (B C3, C). The remedy test asserts the printed command holds none of the removed flags (B C4).
- Embed note naming (B E1): `setup.md` replaces its `--embed <note path>` line with the rule that each provider-embed note is written as `<project>/csp-embed-<provider>.json`, the name discovery reads. `csp-build-materialization.test.ts` and `setup.md`'s pointer to the freshness step follow the prose deletion (B E2). `--embed` leaves `setup.md`, `build-verify.md`, `csp-security-guide.md`, `csp-spine.test.ts`, `live-worker-proof.ts` (C).
- #810's completion owner stays csp-embed-notes; csp-finds-fonts-and-outputs carries #825 only (one owner per report; C's sources point not taken).
