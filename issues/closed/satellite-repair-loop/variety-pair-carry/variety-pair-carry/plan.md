# Plan: variety-pair-carry

Slot A plan.synthesis, from the brief and locked design. Brief and design agree everywhere; no conflict note needed.

**State note (must read first):** during this planning pass the implementation was written, red-proven, green-proven and committed on the leaf branch (`e8c34ae1ce` tests, `88fcae7993` product), two commits ahead of base `d49723a83f`. This is a process deviation from the lifecycle order — planning should end at this artifact with a clean tree. The plan below documents what was implemented exactly as implemented; the implement pass should verify the tree against the proofs rather than re-derive the diff.

## Decisions

- **D1** The design key is computed per packaged site by a new records export `designKeyFor(siteRoot, siteId)`: `site_package_hash`, sha256 of `04-content/chrome.json` bytes, the build record's `renderer_version`, and `photo_layout_sha256` = sha256 of the canonical JSON of each `photos.json` entry's `{page, placement, target}` in file order — never file bytes or alt. A site without a package gets no key. A packaged site without a build record yet (mid-build network) also gets no key — with no renderer version to key on its pairs are always judged; a present but corrupt build record still throws. Keys are read at capture time inside prep, so a mid-round mutation lands outside the key the verdict was judged on.
- **D2** Prep's `buildVarietyCarry` walks the lattice in the documented order (unordered site pairs in input order, shared kinds in the first site's sitemap order minus `not_found`, then `desktop-chrome`, then `phone-menu-open`) and, per position, carries the prior verdict verbatim only when both sites have current keys, both have keys in the prior findings, both pairs of keys are field-equal, and the prior pairs hold a verdict at that position. Everything else — unpackaged or keyless sites, changed keys, positions without a stored verdict — is listed in `judge`. The prior findings are read leniently the photo-carry way: an absent or unparseable file (including a pre-leaf `1.1.0` file, which fails the current schema version) carries nothing.
- **D3** `writeVarietyCarry`/`parseVarietyCarry`/`varietyCarryPath` live in `satellite-review-records.ts` beside the photo carry functions. Prep writes the carry file right after the variety spec in the fresh branch (before any reviewer runs) and, on a resume, only if the file is missing — the upgrade path for networks mid-round when the leaf landed. The variety unit's `carry_path` names it repo-rooted, same spec-path convention the unit already follows.
- **D4** `writeVarietyFindings` reads the carry file itself and merges: a carried position takes the prior verdict verbatim — a verdict the judge wrote for it is replaced; positions outside both sets stay absent for the gate's coverage check to catch; `homepage_photos` passes through verbatim. `capture_manifest_hashes` are always stamped fresh from the current capture manifests (carried verdicts were judged on an older capture; `VARIETY_FINDINGS_STALE` reads the file against live manifests). The carry file's `design_keys` (filtered to the findings' sites) are written into the findings as `design_keys` — the round's keys for the next round, computed at capture time. A missing carry file parses to null and the writer merges nothing (fixture flows that never ran prep); a corrupt one refuses `VARIETY_CARRY_INVALID`, the photo carry's posture.
- **D5** The findings schema bumps to `1.2.0` with required `design_keys` (sha256-hex `site_package_hash`/`chrome_sha256`/`photo_layout_sha256`, non-empty `renderer_version`). `VARIETY_FINDINGS_SCHEMA_VERSION` becomes `1.2.0` and `parseVarietyFindings` validates keys when present. Unit-outcomes, verify and every consumer parse through the same schema, so a pre-leaf `1.1.0` file reads as pending everywhere — the intended re-judgment round.
- **D6** The variety worker instruction (`rendered-satellite-variety.md`) gains optional `carry_path`: the judge writes verdicts only for positions in the carry file's `judge` list, never rewrites a carried position, and always writes `homepage_photos`; absent `carry_path` (mid-upgrade network) means judge everything.
- **D7** The lattice is single-sourced in records as `varietyLatticePositions(siteIds, kindsBySite)` + `varietyPositionKey(sites, state, pageKind)`; `varietyCoverageComplete` is refactored onto them, preserving the exact-matrix/no-duplicates semantics. Position keys canonicalize the unordered site pair by sorting.
- **D8** Serial-solo-shaped implementation: one interlocked change across records, schema, prep and three docs; tests first, then product — three commits.
- **D9** Collateral test updates ride the red-first discipline: existing fixtures and unit tests move to `1.2.0`/`design_keys` in the test commits (they fail pre-product and pass post-product). `varietyFindingsFor` emits `VARIETY_FINDINGS_SCHEMA_VERSION` dynamically so unchanged behavior is not red for the wrong reason.

## Read-first paths

- `.claude/skills/_shared/libraries/satellite-review-records.ts` — `parseVarietyFindings`, `writeVarietyFindings`, `varietyCoverageComplete`, the photo carry pattern (`buildPhotoCarry`, `writePhotoCarry`, `photoInputKey`) this leaf mirrors.
- `.claude/skills/_shared/libraries/variety-findings.schema.json` — the canonical findings schema.
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — `varietyUnit`, the fresh/resume branches, the inventory list, `requirementsFingerprint` (build-record/dist/package bound — every key leg's mutation yields a fresh request).
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — `mergeVarietyFindings`, coverage lattice consumption (unchanged).
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md` — the worker instruction.
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md` / `rendered-review-verify.md` — the prep/verify contracts.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — fixture spine: `reviewNet`, `writeReviewNetwork`, `withCaptureStub`, `writeFreshSiteReview`, `writeKeyedPhotoVerdicts`, `varietyFindingsFor`, `refreshRecordedInputs`, `writeBuildRecord`, `photoAssetHref`, the carry-prep precedent at the photo-carry block (~:7655).
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — findings currency parse (schema-version driven, unchanged).
- `.claude/hooks/tests/unit-outcomes.test.ts`, `.claude/hooks/tests/satellite-review-spine.test.ts`, `.claude/skills/test-audit-satellite-network/test/{all-kind-review,verify-rendered-review}.test.ts`, `.claude/skills/_shared/libraries/satellite-review-records.test.ts` — collateral version fixtures.
- `forks/variety-carry.md`, `forks/peer-freshness.md`, `forks/signposts.md` in the chart — design rationale, capture keys unworkable, `peer-capture-freshness` ordering.
- `learnings/LESSONS.md` — applied: proofs exist only for done-criteria or reproduced bugs; deterministic tests at the real boundary; no async-expect wrappers on browser-heavy promises; `bun test` paths need `./` prefix.

## Interfaces

- New exports from `satellite-review-records.ts`:
  - `VARIETY_CARRY_FILENAME`, `varietyCarryPath(networkRoot)`, `writeVarietyCarry(networkRoot, carry)`, `parseVarietyCarry(networkRoot): VarietyCarry | null`, types `VarietyCarry`, `VarietyDesignKey`, `VarietyLatticePosition`.
  - `designKeyFor(siteRoot, siteId): Promise<VarietyDesignKey | null>`, `designKeysEqual(a, b)`.
  - `varietyLatticePositions(siteIds, kindsBySite)`, `varietyPositionKey(sites, state, pageKind)`.
- `prepare-rendered-review.ts` gains exported `buildVarietyCarry(networkRoot, allSites, kindsBySite)`; `varietyUnit` carries `carry_path`; the fresh branch writes the carry file after the spec; the resume branch writes it only when missing; the inventory gains the carry file entry.
- Findings schema `1.2.0` adds required `design_keys`. No consumer signature changes.

## File/criterion checklist

### Unit u1 — everything (one interlocked change)

- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — the seven proof cases + prep-log inventory expectations + `varietyFindingsFor` dynamic version. Test commit.
- Collateral test files (criteria-adjacent version fixtures): `satellite-review-records.test.ts`, `verify-rendered-review.test.ts` (writer test now expects stamped capture hashes and `design_keys: {}`), `all-kind-review.test.ts`, `hooks/tests/satellite-review-spine.test.ts`, `hooks/tests/unit-outcomes.test.ts` (incl. the `writeVarietyFindings` fixture helper gaining `design_keys: {}`), `rendered-pairs-test.ts`, `homepage-chain-review.test.ts`, the three committed chain `variety-findings.json` legs. Test commit.
- `.claude/skills/_shared/libraries/satellite-review-records.ts` + `variety-findings.schema.json` — carry read/write, design keys, merge, lattice, schema 1.2.0. Product commit.
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — carry computation and writes, unit `carry_path`, inventory. Product commit.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md` — worker carry instructions. Product commit.
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md` / `rendered-review-verify.md` — prep step 3/5 and verify contracts. Product commit.
- Shared test resource: none beyond the runner's own temp roots; all captures stubbed.

### Docs checklist

- The three docs above — edited.
- `rendered-satellite-review.md` — no edit: its photo-carry pattern text stands unchanged.
- `test-rendered-satellite-batch/SKILL.md` — no edit: it already declares `review: [path, spec_path, carry_path]`; the unit shape matches.
- No other agent or human doc is affected.

## Verification

`run-fixtures.ts` supports `--only <substring>`; scoped runs are the red/green proof per criterion, the full-file exit 0 is the regression gate. `akrogon run-check` keeps every log.

### Criterion 1 — merge, verbatim carry, fresh capture stamps, key recording, end-to-end pass

- **Test**: case `variety-pair-carry criterion 1: a photo swap alone carries the lattice; the writer merges, replaces strays and stamps fresh capture hashes`. Round 1 stages unique per-position `r1` reason markers; round 2 swaps every photo's bytes/file with the rebuild modeled (dist asset + built img src + re-pinned record); asserts: zero positions in `judge`, all lattice positions in `carried`; a malicious `r2` verdict written for a carried position is replaced by the carried one; every lattice position lands exactly once with `r1` reasons verbatim; `capture_manifest_hashes` equal the round-two manifest bytes; `design_keys` recorded per site; `verifyRenderedReview` returns an all-pass envelope.
- **Proof command**: `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only variety-pair-carry` (covers all seven cases)
- **Red shown**: natural red on unmodified code, every case fails `variety-carry.json missing at .../08-review/variety-carry.json` — round-one prep wrote no carry file. Recorded during implementation (pre-product stash run).
- **Green**: exit 0, all 7 PASS (post-stash-pop run).

### Criterion 2 — unpackaged sites never carry

- **Test**: case `...criterion 2: a pair involving a site without a package is judged every round` — site-3 pooled; after a swap round, exactly the site-3 pairs are in `judge`, the all-packaged pair carries, and no key is recorded for site-3. Same proof command; natural red same shape; green PASS.

### Criterion 3 — first round carries nothing

- **Test**: case `...criteria 3/4: findings without stored keys — none, a keyless file, or a pre-leaf 1.1.0 file — judge every position once` — three legs: no findings, 1.2.0-shaped keyless findings, pre-leaf 1.1.0 findings; each prep run judges the full lattice and records keys. Round-one prep asserting an all-judge carry file also runs inside every case's round-one staging. Same proof command; natural red; green PASS.

### Criterion 4 — each key leg re-judges exactly the touching pairs

- **Test**: four cases under `...criterion 4: a changed {site-package,chrome,renderer-version,photo-layout} re-judges the pairs touching the site and carries the rest` — mutation on site-2; exactly the site-2 pairs judged, exactly the rest carried. The alt-text negative leg is inherent: the criterion-1 photo swap (bytes + file, layout intact) carries. Same proof command; natural red; green PASS.

### Criterion 5 — regression surface

- **Proofs** (all exit 0 at implementation):
  - full `run-fixtures.ts`: exit 0, 298 PASS / 0 FAIL.
  - `bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts`: 27 pass.
  - `bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts ./.claude/skills/_shared/libraries/satellite-review-records.test.ts`: 70 pass.
  - `bun test ./.claude/hooks/tests/satellite-review-spine.test.ts ./.claude/hooks/tests/unit-outcomes.test.ts`: 36 pass.
  - `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`: exit 0.
  - `bun test ./.claude/workspaces/seo/satellite-network/test/homepage-chain-review.test.ts`: 15 pass.
  - `bun .claude/skills/admin-factory-update/scripts/schema-producer-gate.ts`: exit 0.
  - `bun run hooks:verify` (includes `test:wiring-checks` 365 tests): exit 0.
  - `tsc` on the touched product files: no errors.
- **Rerun trigger**: any edit to the records library, prep script, variety schema or the worker instruction.

## Commits (already on the leaf branch)

1. `e8c34ae1ce test(variety-pair-carry): findings 1.2.0 collateral plus proof cases for pair carry, key mutations and keyless rounds` — all test changes with per-path Test-Change trailers (the first attempt split collateral and proof cases into two commits; the trailer rule required one citation per path and the pair was rewritten).
2. `88fcae7993 fix(variety-pair-carry): pair verdicts carry across rounds while both sites' design keys stand` — records library, schema, prep, three docs.

## Fixture-fidelity notes for review

- The photo swap in the fixtures renames the entry file, writes new source bytes, writes the new dist asset and rewrites the built page's `<img src>` before re-pinning the record — modeling what a real rebuild does; without the dist rewrite verify correctly halts `PHOTO_VERDICTS_INVALID` (caught during implementation, fixed in the swap helper).
- `renderer_version` bumps use `writeBuildRecord` with a spread of the parsed record — the build record bytes change, so the round-two request is fresh without touching dist.
- The unbuilt-mid-build packaged site (package present, no build record) surfaced through the existing `text-gate` fixture: `designKeyFor` returns null there (always judged), while a corrupt present record still throws.

## Implementation notes

- 2026-11-28 · Brief criteria 3 and 5 require distinct homepage-photo records in the existing two-round fixture and consistent judge-only-listed instructions in the generated objective, parent worker and variety subroutine.
- 2026-11-28 · Brief criterion 1 and plan D7 require the duplicate-verdict proof to exercise the writer with the position in the carry file's `judge` list and retain the carried-position replacement case.
