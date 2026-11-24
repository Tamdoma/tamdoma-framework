# Design: csp-finds-fonts-and-outputs

## Binding decisions, verbatim

### Seed decision #825 (issues/chart/truthful-gates/forks/seed-825.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

seed decision from Tamdoma/tamdoma-framework#825, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Seed decision #810 (issues/chart/truthful-gates/forks/seed-810.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site. This walk (2026-11-21) fixed the embed part in the local framework files, in the uncommitted diff described under Suspected cause. That fix becomes canonical in the framework after the operator verifies the walk's results. The font part is not fixed.

seed decision from Tamdoma/tamdoma-framework#810, taken at import on 2026-11-22, not asked, decided by ivanjuras

### CSP compile finds its own inputs and outputs (#810, #825) (issues/chart/truthful-gates/forks/csp-inputs.md)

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

### Signposts (issues/chart/truthful-gates/forks/signposts.md)

A's picks under full autopilot (signposts: A), 2026-11-22: 1a, 2a, 3a, 4a, 5a, 6a, 7a.

Reason: each pick removes a layer or a copy instead of guarding it, which is what the session goal ("as efficient, as cheap, and as fast as possible") and the eight locks saying "removing or simplifying a step rather than adding another check" ask for. Reading of "simplify" used in every chart (B S7): a check that runs at the boundary of the step that owns the rule and lets a later agent step, stored copy or full-site rerun be deleted counts as simplification; a check added on top of an unchanged pipeline does not. #804 (a browser look per template) and #795 (proof scripts) are locked additions and are charted as written.

Gives up: migration of in-flight sites, per-page review depth on every round, and repairs of hooks or gates whose layer is being removed.

Drops A would make: none.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

How the lines apply here: Which file is the font record and where outputs go have one right answer each. Proven on committed project copies in test-owned temp roots; no model-facing change beyond deleted flags in prose; no paid call.

## Leaf architecture

Owned:
- `write-policy.ts` (`collectContributions`, `fontDeliveryContributions`, `parseArgs`, `resolveOutput`)
- `verify-csp-freshness.ts` (the same inputs)
- the shared discovery function, one home imported by both
- callers: `setup.md`, `build-verify.md`, `post-build-gate.md` "CSP evidence pre-check", `csp-security-guide.md` flag mentions, the five blueprints' development-build-verify inputs and `blueprint-phase-split.test.ts`, `deploy-core.ts` remedy
- tests: `csp-spine.test.ts`, `live-worker-proof.ts`, `csp-compiler.test.ts` move their font note to `<project>/font-delivery.json`; `csp-headers-region.test.ts`, `csp-build-materialization.test.ts`, `csp-headers-freshness.test.ts`, `formspark/upload.spec.ts`, `blueprint-fixture.ts`, `dev-build-emdash/test/write-profile.test.ts`, `dev-cf-workers-deploy/test/deploy-core.test.ts` follow the flag removal

Interfaces:
- Never read the design-stage `_font-delivery.json` under `.spec/`.
- The `source: google` branch stays (font-setup Step 3F `<link>` path).

Changed state and consumers:
- `dev-build-emdash/scripts/write-profile.ts` still copies at conversion; the writer keeps the copy current afterwards.
- csp-embed-notes adds `csp-embed-*.json` to the same discovery function after N3.

Exclusions:
- embed notes and `--embed` (csp-embed-notes)
- the freshness gate's registry entry (csp-embed-notes)
- refuse-to-narrow
- any change to how a missing analytics file is read (`verify-analytics-id.js` already fails it)
- #810's source (csp-embed-notes is its completion owner)

Open for the plan:
- The full list of callers passing the removed flags, from `rg` at plan time.
