# Plan: package-era-gates

Source of truth: `brief.md` done-criteria 1-4, `design.md` binding decisions
(Q3 = 3a with the three Correction lines, plus the settled #489 gate). The
planning pass verified every mechanism below against the live worktree
(`/home/ivan/.akrogon/worktrees/framework/package-era-gates`); two environment
findings recorded under Verification.

## Read-first

- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` — `runPhotoGate` per-site prepare loop (package lane at `hasSitePackage`, frozen `prepareSite`, `verifyFaviconRecord`/`commitFavicon`, `commitPackageFavicon`).
- `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts` — `planFavicons` eligibility filter and the live-held mark scan.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `PACKAGE_MIN_RENDERER = "1.12.0"`, `versionLt`, `resolveTargetVersions`, the non-dev homepage-design pre-pass loop, the site-package pre-pass.
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `prepareSiteDist`/`renderSiteDist` → `runPipeline` (package site halts `SITE_PACKAGE_VERSION_UNSUPPORTED` below floor, package-less halts `SITE_PACKAGE_MISSING` inside the package pipeline).
- `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts` — `ensureNetworkAssignments` already filters targets to `rendererVersion < PACKAGE_MIN_RENDERER`.
- `.claude/skills/_shared/libraries/site-design.ts` — `hasSitePackage` (manifest.json presence), `SITE_PACKAGE_DIR`.
- `.claude/skills/_shared/libraries/homepage-design.ts` — `hasHomepageDesign`, `HOMEPAGE_DESIGN_DIR`.
- `.claude/skills/dev-render-satellite/scripts/homepage-design-render.ts` — `DESIGN_MIN_RENDERER = "1.11.0"`, `designVersionLt`, `resolveHomepageDesign`, `loadDesignFacts`, `bindingHalt` writes `05-design-system/homepage-design/binding-repair.json`.
- `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` + `fixture-ctx.ts` — fixture network, `pinSite`/`writeProbePackage`/`restrictAffected`/`resetGateArtifacts` patterns.
- `.claude/skills/dev-render-satellite/test/render-fixture-run.ts` — the audited-render recipe this leaf replicates: `AUDIT_SATELLITE_LIGHTHOUSE_VERSION`/`EXIFTOOL_VERSION` env stubs, `writeToolEvidence` evidence shape, `archiveUnrenderedHeldSites`, `ensureDilutorLivenessStub` from `.claude/skills/test-audit-satellite-network/test/dilutor-liveness-stub.ts`.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `runPerSite` (evidence replay inputs), `runNetworkComparison` (held set = config minus archived; `FAVICON_PAYLOAD_MISSING` on held sites with no payload; `skipped` below `network_comparison_min_sites`).
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`, `SKILL.md`, `kit/quickref.md` — docs that state the old prepare behavior.
- Fixture package source: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1`.

## Decisions

- **D1 — `runPhotoGate` prepares package-era sites only when a package exists.**
  In the per-site loop after folders/request, branch order becomes:
  1. `hasSitePackage(plan.siteRoot)` → package lane: `prepareSiteDist` +
     `commitPackageFavicon`, `continue` (unchanged branch).
  2. `!versionLt(plan.rendererVersion, PACKAGE_MIN_RENDERER)` → package-era
     site without a package: `continue` with no render and no `written`
     additions.
  3. else → pooled lane exactly as today: `versionLt(version,
     FAVICON_MIN_VERSION)` ? `prepareSite` only : `verifyFaviconRecord` +
     `prepareSite` + `commitFavicon`.
  `PACKAGE_MIN_RENDERER` is imported from `render-sites.ts` (new import beside
  the existing `RENDERER_VERSION`/`versionLt` import). Site resolution comes
  from `plan.rendererVersion` alone — it already holds the resolved version
  per site (design "Open for the plan" item 2, answered: yes, sufficient;
  `resolveRendererVersion` pins built sites to their recorded renderer,
  upgrade-listed sites to `to_version`, recordless sites to
  `RENDERER_VERSION`, and no package-era renderer reads pooled inputs).
  Ordering: keep `hasSitePackage` first, so a package accidentally carried
  by a sub-floor-resolving site keeps today's `SITE_PACKAGE_VERSION_UNSUPPORTED`
  halt inside `prepareSiteDist`. The skip is added as the second check:
  (1) `hasSitePackage` → package lane, (2) `!versionLt(version,
  PACKAGE_MIN_RENDERER)` → package-less package-era → `continue` with no
  writes, (3) pooled lane exactly as today. Only the shape that never had a
  correct path changes.
  Folders, `photo-request.md`, target validation and `photos.json` stay
  unconditional for every lane (photo collection never needs a package).
  `PHOTO_RENDERER_UNSUPPORTED` still resolves before any lane work.

- **D2 — catalog favicon eligibility is a pooled-renderer property.**
  In `favicon-assign.ts`:
  - `faviconTargets` filter adds `versionLt(version, PACKAGE_MIN_RENDERER)`
    (imported from `render-sites.ts` beside `versionLt`); the
    `!hasSitePackage` conjunct stays as belt for packaged sites below the
    floor, which cannot resolve at/above it anyway.
  - The live-held scan skips a config site when it resolves package-era:
    `versionLt` is sync, so for non-target live sites the resolved version
    is read from `07-build/build-record.json` (recordless ⇒ current
    renderer ⇒ package-era). A package-era site's record is skipped, not
    counted and not corrupt-checked, the same as `hasSitePackage` today.
    `PACKAGE_MIN_RENDERER` import added; build-record parse is a light
    `JSON.parse` of `renderer_version` only (no schema — the scan already
    tolerates absent/malformed records for `hasSitePackage` sites).
  Both callers (`runPhotoGate`, `renderSites`) inherit the exclusion; no
  `targets` map changes, no caller changes.

- **D3 — the legacy homepage-design pre-pass runs only below the package floor.**
  In `render-sites.ts` non-dev pre-pass loop, gate once at the loop top:
  `const rendererVersion = versionBySiteId.get(siteId); if
  (!versionLt(rendererVersion, PACKAGE_MIN_RENDERER)) continue;` placed
  before `hasHomepageDesign`. Pooled sites keep `DESIGN_VERSION_UNSUPPORTED`
  (< `DESIGN_MIN_RENDERER`) and `DESIGN_BINDING_UNRESOLVED`/`binding-repair.json`
  writes; package-era sites never validate a folder their renderer ignores.
  `hasHomepageDesign`'s only other consumer is `homepageDesignFamilies`
  (dead code, design note C) — no other surface changes.

- **D4 — docs.**
  - `subroutines/phases/photo-gate.md`: Procedure step 2 (three-lane prepare),
    Placement agent instructions (preview read where one exists, markdown +
    target catalog otherwise), Output (per-lane artifact list).
  - `SKILL.md`: the "package-less site at 1.12.0 or newer halts
    `SITE_PACKAGE_MISSING`" sentence gains the photo-gate carve-out (the halt
    stays true at `network-build`; the gate no longer renders package-less
    package-era sites).
  - `kit/quickref.md`: "runs bundle prepare per site" → lane-aware wording.
  `runbook.md`'s gate paragraph describes folders/replies/photos.json only —
  unchanged behavior, no edit needed (recorded as checked).

- **D5 — tests.**
  All four criteria extend `.claude/skills/dev-render-satellite/test/photo-gate.test.ts`
  in one new `describe("package-era gates")` block, reusing its ctx/helpers.
  New private helpers: `unpinSite`, `archivePeers`, `writeLegacyDesign`
  (manifest + home.html + home.css), `predictedSampleFiles`/`writeToolEvidence`
  replicas of the runner recipe (the runner file self-executes `await main()`
  on import, so its helpers cannot be imported — replication is required, not
  duplication-for-style). Env stubs `AUDIT_SATELLITE_LIGHTHOUSE_VERSION` and
  `AUDIT_SATELLITE_EXIFTOOL_VERSION` are set/restored inside the criterion-4
  test only, plus `ensureDilutorLivenessStub()` imported from
  `.claude/skills/test-audit-satellite-network/test/dilutor-liveness-stub.ts`
  (idempotent, unref'd loopback server; existing suites do the same).

## Open for the plan — answers

1. *Consumers of the halt codes the skipped branch could raise.* The skipped
   branch could raise `SITE_PACKAGE_MISSING`, `SITE_PACKAGE_VERSION_UNSUPPORTED`,
   `RENDERER_VERSION_UNAVAILABLE`, `RENDERER_RUNTIME_UNTESTED`,
   `RENDER_FAILED` (bundle stderr codes), `VARIANT_*` (prepare-only writes),
   `FAVICON_*` (verify/commit). Consumers: the blueprint's `network-photo-gate`
   phase surfaces gate halts to the operator/runbook; `design-prep.ts` consumes
   `binding-repair.json` repair records, not these codes. No consumer requires
   `SITE_PACKAGE_MISSING` from the gate — criterion 1 demands its absence.
2. *Package-era status source.* `plan.rendererVersion` alone (see D1).

## Break-condition check (per decision, before tests)

- D1: folders/request must still precede any per-site work → the lane branch
  stays after `requestMessage`/`mkdirSync`; case: PEG-1a asserts folders +
  request exist even though no preview does. Reply validation must stay
  identical → PEG-1b/c/d exercise skip/done/keep on the skip lane;
  `PHOTO_BODY_CHANGED`/`PHOTO_ENTRY_INVALID` on a skipped site is reached
  only with a planted photos.json — D1 cannot break it (the keep read path
  is untouched; traced, no case).
- D1: a package site must keep `prepareSiteDist` + `commitPackageFavicon` →
  PEG-2 asserts site-1's preview + `06-images/favicon.png` + package record.
- D1: a pooled site must keep frozen preview + catalog favicon → PEG-2 site-2
  asserts `preview/home.html`, `favicon.png`, `favicon-assignment.json`.
- D2: a package-era site must never consume a catalog mark even when marks
  exhaust → PEG-3 plants 24 Z marks on fabricated live held sites and two
  package-less Z sites; asserts completion with no
  `07-build/favicon-assignment.json` under either package-less site.
  `FAVICON_MARKS_EXHAUSTED` for a *pooled* eligible site cannot be broken by
  D2's filter tightening only (traced: filter adds a conjunct, it cannot
  remove pooled eligibility; the existing `favicon pins` tests keep
  pooled-path coverage).
- D2 held-scan: fabricated records on fake config sites prove held-mark
  counting still works for pooled sites; a package-era site's stray catalog
  record is skipped → implicit in PEG-3 (fake sites are pooled-held by
  record presence; the skip is exercised by site-1/site-2 being package-era).
- D3: `DESIGN_VERSION_UNSUPPORTED` survives for pooled <1.11 → PEG-4 site-3.
  `DESIGN_BINDING_UNRESOLVED` + `binding-repair.json` survives for pooled →
  PEG-4 site-2. Package-era site with planted legacy design builds → PEG-4
  site-1, asserting `binding-repair.json` absent *after rmSyncing the file*
  left by the base-halt leg (stale-file trap avoided).
- D5: criterion-1/2/3 red cases run the missing-behavior assertion against
  base code — the temporary-edit red is the leaf's own missing feature;
  each records the observed red output below.

## Work units — wave 1 (all independent)

| Unit | Owns | Shared test resource | Lands after |
| --- | --- | --- | --- |
| U1 | `scripts/photo-gate.ts`, `subroutines/phases/photo-gate.md`, `SKILL.md` line ~141, `kit/quickref.md` line ~17 | none (shared test file is already committed by this pass) | — |
| U2 | `scripts/favicon-assign.ts` | none | — |
| U3 | `scripts/render-sites.ts` | none | — |

All three share wave 1: disjoint owned paths, no dependency (D1/D2/D3 touch
different functions in different files; U1 imports `PACKAGE_MIN_RENDERER`
that already exists in `render-sites.ts`).

## Verification

Runner: `bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts`
(the repo's configured toolkit is `bun:test`; `cheap` does not run this file —
standing-design). Each command goes through
`akrogon run-check --name <label> -- <cmd>`.

Environment findings recorded at planning (facts, not blockers):
- The worktree had no `node_modules`; `bun install --frozen-lockfile
  --backend=copyfile` (the configured `setup`) was required before anything
  ran — without it `sharp` and `js-yaml` resolution fail (a `sharp` import
  hangs instead of erroring). Run tests only after setup.
- `exiftool` and `lighthouse` binaries are absent; the audited leg replays
  recorded evidence and pins `AUDIT_SATELLITE_LIGHTHOUSE_VERSION=12.4.0`,
  `AUDIT_SATELLITE_EXIFTOOL_VERSION=13.10`, exactly as the committed runner
  does.

| Criterion | Observation (boundary, before→after, product failure caught) | Test & command | Size | Rerun trigger |
| --- | --- | --- | --- | --- |
| 1 | `runPhotoGate` on 4 recordless sites: base halts `SITE_PACKAGE_MISSING` inside frozen-bundle prepare → after: `awaiting_reply` with folders + request and no preview writes, then skip/done(placements hero+section+inline)/keep each `completed` with validated `photos.json`. Boundary: `runPhotoGate` in-process over the fixture artifact root. | `PEG-1a..d` in `photo-gate.test.ts`; `bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` | minutes | any edit to `photo-gate.ts` lanes or `site-dist`/`variant-assignment` floors |
| 2 | Mixed `site_ids=[site-1(package),site-2(pooled),site-3(package-less)]`: base halts at site-3's `SITE_PACKAGE_MISSING` → after: site-2 preview+`favicon.png`+record, site-1 preview+`06-images/favicon.png`+package record, site-3 folders+photos.json only (no preview/tokens/favicon/variant file). | `PEG-2` same file/command | minutes | same as 1 plus `favicon-assign.ts` plan eligibility |
| 3 | `planFavicons` via `runPhotoGate` with 24 Z marks held by fabricated live sites and two package-less Z sites: base `FAVICON_MARKS_EXHAUSTED` → after: completes, no `favicon-assignment.json` under the package-less sites. | `PEG-3` same file/command | minutes | `favicon-assign.ts` eligibility or held-scan changes |
| 4 | `renderSites` non-dev: base package-site leg halts `DESIGN_BINDING_UNRESOLVED` writing `binding-repair.json` → after: site-1 builds (audit `pass`, comparison `skipped` under archived peers) and the planted `homepage-design/` folder is ignored with no `binding-repair.json`; site-2 (pooled, same planted design) still halts `DESIGN_BINDING_UNRESOLVED` writing `binding-repair.json`; site-3 (pooled 1.10.0) still halts `DESIGN_VERSION_UNSUPPORTED`. Boundary: `renderSites` over the fixture root with frozen 1.13.0 bundle, replayed tool evidence, archived peers. | `PEG-4a/b/c` same file/command | minutes | `render-sites.ts` pre-pass or `homepage-design-render.ts` changes |

Base-failure proofs (criteria 1 and 4 require base-fails-first evidence):
recorded beside each red run in this file — see "Red runs" below.

## Doc checklist

- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` — Procedure step 2, Placement agent instructions, Output (U1).
- `.claude/skills/dev-render-satellite/SKILL.md` — `SITE_PACKAGE_MISSING` claim scope (U1).
- `.claude/skills/dev-render-satellite/kit/quickref.md` — per-site prepare claim (U1).
- Checked, no change needed: `.claude/workspaces/seo/satellite-network/runbook.md` (describes folders/replies/photos.json only), `subroutines/phases/run.md` (build route, unchanged). Human docs: none outside the above.

## Red runs

All four new tests fail on the base for the missing behavior, run through
`akrogon run-check` against the unmodified worktree:

- PEG-1 (`criterion 1`): `PhotoGateHalt SITE_PACKAGE_MISSING site-1: site
  site-1 resolved renderer 1.13.0 which requires a site-design package` —
  `prepareSite` on the first recordless site. `check photo-gate-peg1: 1
  .../check-photo-gate-peg1-1793270486655-1596688.log`
- PEG-2 (`criterion 2`): `PhotoGateHalt SITE_PACKAGE_MISSING site-3` — the
  package-less third site after the pooled and package lanes completed.
  `check photo-gate-peg2: 1
  .../check-photo-gate-peg2-1793270491197-1602146.log`
- PEG-3 (`criterion 3`): `PhotoGateHalt FAVICON_MARKS_EXHAUSTED site-1: no
  free favicon mark for site(s) site-1, site-2 (remaining capacity: Z=0)` —
  package-era targets consumed the catalog pool. `check photo-gate-peg3: 1
  .../check-photo-gate-peg3-1793270505742-1620384.log`
- PEG-4 (`criterion 4`): `RenderNetworkHalt DESIGN_BINDING_UNRESOLVED
  site-1: display.headline: 04-content/home-display.json is missing` — the
  package site's ignored legacy folder halted the build.
  `check photo-gate-peg4: 1
  .../check-photo-gate-peg4-1793270508708-1622251.log`

Each red is the leaf's missing behavior itself (no temporary-edit cases
needed: every break-condition either maps to a red criterion run or is
recorded as traced above).
