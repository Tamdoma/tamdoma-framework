# Review A: variant-geometry

- Base: `172cdc14cff486b9c2025d1d3c31dfb508b5d625`
- Reviewed head: `3609d0b22964605d05e3537d16c22fbb8be00b7b`
- Debate artifacts: none (state.yaml `debate: "no"`; expected, not a finding)
- Verdict: **ready**

## Verification evidence (rerun by A on the worktree, head above)

- `bun run test:render-satellite` — 51 pass / 0 fail / 369 expects, incl. `network spread` e2e and 11 geometry tests.
- `bun test ./.claude/skills/dev-render-satellite/test/variant-geometry.test.ts` — 11 pass / 0 fail; `.temp/variant-geometry/trace.zip` + `boxes.json` exist.
- `bun run test:renderer-expectations` — 6/6 PASS: 1.0.0/1.0.1/1.0.2 reproduce, source reproduces frozen 1.0.2, old-pin byte-stable with live-mutation proof, removed-module scenario.
- `bun run test:renderer-colour` — both PASS.
- `bun run test:satellite-fixture-network` — exit 0; CONTRACT/BOUNDARY/NEGATIVE/POOLS/RENDERED_PAIRS all PASS; determinism 338 files 0 mismatches.
- `bun run skills:typecheck` and `bun run hooks:typecheck` — exit 0.
- `git diff --stat 172cdc14c..HEAD -- renderers/1.0.0 renderers/1.0.1` — empty; frozen bundles byte-identical (AC4 verified).
- `git status --porcelain` — clean head; only gitignored `.temp/`.
- `bunx biome lint` on all 8 touched `.ts` files + modules.json — 0 errors (warnings/infos only).
- Claimed base-red verify failures checked: all 7 named files byte-identical to base; `test:satellite-vocabulary-enums` fails identically at head on `purchase_approval` in untouched `ledger.schema.json` — pre-existing, not leaf-caused.
- `test:audit-satellite-network` — PASS (confirms the `3609d0b22` enum-inventory registration works).

## Criteria assessment

- AC1: three distinct header markups (flex row space-between / column stack / brand-only compact) and hero markups (lede / two-col grid + `.hero-side` / centered title-only) in `render-page.ts` + `styles.ts`; base `.hero { padding: 2rem 0; }` kept verbatim (D8). Columns/footer untouched, structural matrix proves them distinct.
- AC2: `variant-geometry.test.ts` renders all 9 header×hero combos at 1440+360 plus 2 structural combos; pairwise ≥24px on brand x / nav top / header height and h1 x / hero height / lede presence-or-width; split columns asserted disjoint; 360 no-overflow. Matches plan D5's criterion-2 interpretation. `htmlFor` inlines the real `tokensToStylesheet` output; no mocks of the unit under test.
- AC3: `assignNetworkPairs` (position + networkSeed rotation + occupancy probe + least-used-from-preferred reuse) is pure; `ensureNetworkAssignments` writes missing-only, version-grouped, source `seed`. Unit tests cover distinctness N≤9, coverage-before-reuse 10–18, rerun identity, probe-around-occupied, recorded-file preservation, other-version/non-parseable files not occupying.
- AC4: `renderers/1.0.2/` frozen (bundle contains new geometry + spread code; `js-yaml` presence identical to 1.0.1 — pre-existing, not the N4 regression); expectations 1.0.2 recorded; 1.0.0/1.0.1 dirs unchanged; old-pin byte-identical rebuild proven by the passing scenario. 1.0.0/1.0.1 expectation *files* re-recorded per plan note N7 (inputs legitimately changed; `--record` against immutable bundles preserves pin semantics). Sanctioned deviation.
- AC5: e2e case renders all four fixture sites on 1.0.2, asserts 4 distinct `(header_nav, hero)` pairs from written files plus comparison pass/skipped (skipped only when `<minSites` payloads exist — impossible in a fresh 4-site run; observed run was `pass`).
- AC6: report names `bun .claude/workflow/scripts/run-satellite-live-replay.ts` — file exists in the live-replay worktree as AC6's "merged HEAD" wording requires — plus per-site measured boxes table and combo minimums.
- AC7: all leaf suites pass (above). `framework:verify` end-to-end is red on three base-identical failures (lint×10 errors in 7 untouched files, `test:cf-workers-deploy` env exit 2, `test:satellite-vocabulary-enums` `purchase_approval`); each reproduces at base `172cdc14c` and touches no leaf file. No leaf action can satisfy the composite; recorded as pre-existing, not a Fix.

## Deviations reviewed (all documented in plan implementation notes)

- N4: `siteRootFor` resolver param on `ensureNetworkAssignments` — keeps js-yaml/hook chain out of the frozen bundle; D4 behavior unchanged. Correct call.
- N3/N5/N6: fixture-network re-record via canonical `tools/record-model-artifacts.ts` — sanctioned in plan notes; required by AC5/AC7 against page-records u3 drift.
- N7: old-pin expectation re-record — sanctioned; bundles untouched, old-pin scenario still proves rebuild identity.
- E3: e2e asserts dual-generation markup intersection — reasonable; geometry proof lives in the Playwright test.
- `render-fixture-run.ts` version read from modules.json + version-agnostic test literals — required bump fallout, correct.

## AREA.md check

No `AREA.md` files in the reviewed diff; nothing to verify.

## Doc grounding

- `kit/quickref.md` Variants line rewritten to network-spread wording; accurate against implementation.
- `SKILL.md` line 125 "variant-assignment.json is written before dist emission" — verified accurate (pre-pass runs before the render loop).
- `subroutines/phases/run.md` — only a path listing, still accurate.
- `docs/reference-index.md` — unchanged, no stale claims (skill entry absent; nothing to correct).
- Grep sweep for seeded-assignment claims found no other stale statements.

## Findings

### Nits

- NIT1 — Upgrade-ordering gap in `ensureNetworkAssignments` + `migrateVariantAssignment`: the pre-pass runs before per-site migration, so a site being upgraded keeps its old-version file during occupancy scan. Its pair is counted only under the old version's group, so a missing-file site on the new version could be assigned the same pair the upgrade preserves. Requires an upgrade intent and a missing file on the same run to trigger; the criterion text ("reads recorded assignments of all config sites") describes exactly this behavior, so it is a design nit, not a defect.
- NIT2 — `run-render-sites` network-spread case accepts `comparison === "skipped"`, which only occurs when fewer than minSites comparison payloads exist (not reachable in a fresh 4-site run, where the observed value is `pass`). Cosmetic leniency.

### Fixes

None.

## Merge pass (slot A)

- Rebase target: `origin/main` `3b8e6de575847a1e220c327748501bc0a464dc8a` (post-rebase AKROGON_BASE)
- Prior reviewed head: `3609d0b22964605d05e3537d16c22fbb8be00b7b`
- Resolved head: `a1c25292b`
- Range-diff `172cdc14c..3609d0b22 origin/main..a1c25292b`: commits 2,3,4,5,6,9,10 identical; three commits reworded context only (a=>b 1-3 line hunks); two new commits appended:
  - `1b005e0ab` renumber 1.0.2 -> 1.1.1 (upstream editorial-identity u9 shipped frozen 1.1.0 on main; releasing under 1.0.2 would regress the line) + missing 1.1.0 enum-inventory surface registered (main was red on `cross-leaf enum inventory discovery coverage`, verified on detached 3b8e6de57).
  - `a1c25292b` post-rebase fixes: `render-frozen-tight-list.test.ts` stages persona to the frozen 1.0.1 schema (PERSONA_SCHEMA_DRIFT reproduced red at clean origin/main; same mechanism as upstream `stagePersonasFor`); `renderer-expectations/1.0.2.json` re-recorded for 1.1.0 via `--record` because the U5 fixture re-record changed inputs (frozen `renderers/1.1.0/` untouched, verified `git status` clean).
- Conflicts resolved: `modules.json` + `render-sites.ts` version literal -> kept leaf version, later renumbered to 1.1.1; `render-fixture-run.ts` -> kept version-agnostic `currentVersion` over upstream's "1.1.0" literal; `variant-assignment.test.ts` auto-resolved from preimage.
- Post-rebase checks (AKROGON_BASE=3b8e6de57): `hooks:parity` 17 pass; `contracts:verify` ok (warnings only); `hooks:selftest` 1850 pass 0 fail; `test:render-satellite` 51 pass 0 fail; `test:renderer-expectations` 7/7 PASS (1.0.0/1.0.1/1.1.0/1.1.1 reproduce, source==frozen 1.1.1, old-pin, removed-module); `test:renderer-colour` PASS; `test:satellite-fixture-network` exit 0 all suites PASS; `skills:typecheck` + `hooks:typecheck` clean; `test:audit-satellite-network` enum inventory PASS; biome lint 0 errors on touched files.

## Merge pass continuation (rebase onto a39aa41ae)

Second non-fast-forward: `one-client-link` merged during the first check run. Rebase target `a39aa41ae8e86f909bf6885d66743b9908ddf5a3`, resolved head `fab7cb22b`.

Integration repairs (all verified red at clean `a39aa41ae` or on the merged tree, none from pre-rebase leaf code):
- `render-fixture-run.ts` / `variant-assignment.test.ts` conflicts: kept leaf's version-agnostic `currentVersion`/`loadVariantModuleFile` forms over upstream literals.
- `cross-leaf-enum-inventory.json`: retained both upstream's 1.1.0 entry and the leaf's 1.1.1 entry.
- `renderers/1.1.1/` re-frozen post-rebase (bundle must carry both geometry and one-client-link footer rewrite; `freeze-renderer` exit 0, 11 closure files).
- `record-expectations.ts`: `recordExpectations` gained `stagePersonasFor` (same mechanism upstream added only to `verifyVersion`); persona restore uses `writeFileSync` on the raw bytes — upstream's `writeJson(raw)` double-encodes the string and corrupts the next stage's JSON.parse (upstream defect fixed in passing).
- `record-model-artifacts.ts` extended for link-plan 0.2.0: `client_link` optional, `site_placement`/`rank_topn_slug` read, body link uses the canonical `See [a](u).` sentence (rank target carries it only inside the ranked-list first item; `pageHtml` emits the `h2 ranked-list + ol` block the audit locates), dark-media CSS block only when `theme_mode: both`.
- Fixture `04-content`/`07-build` re-recorded via the canonical tool against run-1 fresh producer outputs; `run-fixture-network.ts` contrast evidence now emits `dark`-only scheme passes (upstream harness emitted light-only for `theme_mode: dark`, contradicting `schemePasses`).
- Expectations re-recorded for 1.0.0/1.0.1/1.0.2->1.1.0/1.1.1 against merged inputs; frozen `renderers/1.0.0/`, `1.0.1/`, `1.1.0/` byte-identical (git status clean on those paths).

Post-rebase checks at resolved head: `test:render-satellite` 53/53, `test:renderer-expectations` 7/7 PASS, `test:renderer-colour` PASS, `test:satellite-fixture-network` exit 0 (292 files deterministic), `variant-geometry.test.ts` 11/11, `hooks:parity` 17/17, `contracts:verify` ok, `skills:typecheck` + `hooks:typecheck` clean.

Remaining red (base-identical on `a39aa41ae`, reproduced in /tmp detached worktree): `test:audit-satellite-network` crashes `runLocalQaNetwork` with `LLM_TIC_DETECTED sentence_length_variance:0` — pre-existing on main, unrelated to this leaf's files.
