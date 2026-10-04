# Implementation report: test-cleanup-content-design

Base: `23fe386316be7f45e4d79e3eb171c936653a109c` (AKROGON_BASE)
Head: `5a6f5b2be` — 8 commits, 73 files changed (+1583/−1355).

Verdict tables with evidence and the old→new proof mapping: `verdicts-{mockup,wsc,arch,tcq,design,audit,admin}.md` (this folder). Per-proposal wiring outcomes and chain before/after map: `wiring-applied.md`, `pkg-proposals-*.md`.

## What changed, by unit

- **W1-U1 mockup** (`5ada6f562`): `verify-variant-plan.ts` converted fail-fast→I2 (exported `selfTest`/`main`, `import.meta.main` gate); new `test/variant-plan-runner.test.ts` (two-seeded-failures proof); dead `variant-plan-fixtures/generator/` deleted; `test:variant-plan` line gains `bun test` for the folder. `verify-refine-fixtures.ts` already collect-all.
- **W1-U2 write-satellite-content + data-led-pr-campaign** (`4a275e428`): 3 baseline reds repaired (effort-pin fixtures, stale outbound-links evidence binding, schema_version drift, missing link-plan + chromePlan context); `content-weaver-contract.test.ts` migrated 52 checks off a bespoke fail-fast runner onto bun:test, catalog count check rewritten to set equality (D6); new `runner-aggregation.test.ts`; 311 verdict rows; proposal to wire `test:data-led-pr-campaign`.
- **W1-U3 arch cluster** (`ad99d2d54`): `verify-gtm-import.js`, `verify-analytics-apply.js`, `verify-offer-import.js`, `prepare-offer-import.js` converted to collect-all; new `selftest-aggregation.test.ts` (4 two-failure proofs); proposals for `test:offer-import-gate`, `test:offer-tracking` (Playwright, left unchained), `test:analytics-selftest-aggregation`.
- **W2-U4 test-content-quality + test-verify** (`f319fe695`): `verify-report-coverage-fixtures.ts` rewritten from self-referential fixture replay to contract check on the verify/report-coverage spec; `verify-invariant-adherence-fixtures.ts` + kit fixtures deleted (spec-local copy, break invisible); `test-meta-content-coverage.ts` rewritten to parsed-meaning bun:test at `test-verify/test/`; 11 dead `proper-noun-*/expected.json` deleted; `run-fixtures.ts` report-shape check loosened to heading presence (D6); new `runner-aggregation.test.ts`; proposal `test:meta-content-coverage`.
- **W2-U5 design cluster** (`70098daa0`): five fail-fast verifiers converted (`local-business-coverage`, `ecommerce-coverage`, `markdown-field-coverage`, `canonical-section-coherence`, `composition-rules`, `token-contrast` selfTest); three aggregation test files; `test:stem-sampling` and `verify-satellite-tokens.mjs` single-case, unchanged. Proposal: `test:ecommerce-coverage`.
- **W2-U6 audit cluster** (`197933008`): `run-fixtures.ts` (design-impeccable) converted to I2 + aggregation test; dead `repair-fixtures/` dir deleted; 4 backlink python verifiers converted to collect-all + `fixture-runner-aggregation.test.ts`; stale `legacy-golden/manifest.json` repaired (baseline red); `check-review-summary --self-test` appended to `test:variant-review`; 8 `add` proposals.
- **W3-U7 admin-factory-update + census** (`43421fe32`): new `schema-gate.fixtures.ts` (9 scenarios proving the producer gate flags unbumped schema changes); `lifecycle-retired.fixtures.ts` merged into `retirement.fixtures.ts` (SB1-seeded break proof); dead `registry-smoke` scenario removed (SB3); 27 `no-test-files` census rows; runner already collect-all.
- **W3-U8 wiring** (`5a6f5b2be`): applied all I3 proposals — 14 new `test:*` scripts, 13 wired into `framework:verify:core` (74→87 members, all resolve); `test:offer-tracking` + `test:backlink-kit-smoke` added unchained (Playwright/ad-hoc); no removals of other leaves' scripts.

## Done-criteria proof

1. **Owned area scripts exit 0.** All 21 D3 scripts run alone in the lane worktree: `test:content-quality`, `test:report-coverage`, `test:local-business-coverage`, `test:markdown-field-coverage`, `test:canonical-section-coherence`, `test:composition-rules`, `test:gtm-import-gate`, `test:analytics-apply-gate`, `test:consent-jurisdiction`, `test:section-traceability`, `test:audit-design-impeccable`, `test:variant-review`, `test:factory-update`, `test:schema-version-bumps`, `test:mockup-refine`, `test:variant-plan`, `test:token-contrast`, `test:satellite-tokens`, `test:cast-draft-changelog`, `test:proper-noun-consistency`, `test:ahrefs-env-runner` — all exit 0. `bun test ./.claude/workspaces/seo/data-led-pr-campaign/tests/` 55 pass. `test:variant-review` takes ~8.5 min (browser self-test, 21 cases); a 300s timeout was a harness artifact, not a failure.
2. **Seeded-break proof.** Every non-keep/open verdict row (31 rows: 4 admin, 1 arch, 1 audit, 1 mockup, 23 tcq, 1 wsc) carries an I4 record with pasted `red-cmd`/`red-output` and `green-cmd`/`green-output` in its verdict file; workers ran each pair during their pass. Spot-rerun on lane: `bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts -t 'skill scaffold'` → green (1 pass); red side recorded as I4-1 in verdicts-wsc.md.
3. **Runners report every failure.** 9 converted runners each carry a two-seeded-failures test; `bun test` over all 9 aggregation test files → 20 pass, 0 fail. Files: `variant-plan-runner`, `runner-aggregation` (wsc, test-verify, design-impeccable), `selftest-aggregation`, `coverage-runner-aggregation`, `aggregation` (compositions), `token-contrast-runner`, `fixture-runner-aggregation`.
4. **`bun run contracts:verify && bun run hooks:parity`** at head `5a6f5b2be`: parity 17 pass 0 fail; contracts `ok` (pre-existing warnings in test-audit-backlink-portfolio docs, unchanged from base).

`test_changed` (`hooks:parity && contracts:verify`) ran after every cherry-pick — green each time. `merge_checks` (`framework:verify`) deferred to merge per protocol; U8's AC ran `bun run framework:verify:core` in its worktree → exit 0 with the new chain (87 members).

## Commands sized minutes+

- `test:variant-review`: ~8.5 min (browser-dependent self-test) — wall time recorded; green on lane.
- `test:content-quality`: ~1 min; `test:audit-design-impeccable`: ~30 s; `test:factory-update`: ~20 s.

## Worker worktrees

All 8 removed (`git worktree remove` clean); no `issues/` paths committed; scratch stayed under `.temp/`.

## Known limitations

- `test:offer-tracking` and `test:backlink-kit-smoke` are wired as scripts but not in `framework:verify:core` — Playwright browser and operator-ad-hoc per the proposals; runnable ad-hoc.
- `verify-satellite-tokens.mjs` fails under `node` (ajv extensionless import) but works under bun, which is the gate's runtime — recorded in verdicts-design.md.
- `replay-consumer.ts` (admin-factory-update) stays a manual gate needing a real consumer checkout.
- `test-verify/test/*.test.ts` green; wiring depends on `test:meta-content-coverage` which U8 added.
- SKILL.md line-budget ownership (scan-skill-shape.ts:410-419) carried unresolved per design D9.

## check.fix round 1 (B's F2 + F3, commits after `b54bbfa78`)

- F2 (prose-coupled spec check): the W2-U4 report-coverage spec check pinned whole sentences. Rewritten: `verify-report-coverage-fixtures.ts` now validates corpus coherence only; spec contract moved to `scripts/verify-spec-contracts.ts`, asserting fixed references (fail codes, `coverage_basis`, script paths, recipe kinds, caps) and comparing meta/invariant codes against the real consumers (`verify-h1-meta-content.js` emitter codes ⊆ declared FAIL codes; spec recipe kinds == `operator-invariants.ts` supported set). Wording-equivalence seeded break now passes; code/path/kind breaks fail.
- F3 (criterion-2 survivors for deleted checks): `test/spec-contracts.test.ts` runs the checkers against spec copies with seeded breaks — removed `FAIL with META_H1_EMPTY` line, dropped repairs row, `meta-plan-summary.js` rename, `must hard-fail` → `should warn`, added `artifact-fingerprint` kind, `INV_UNSUPPORTED_RECIPE_KIND` rename — all turn red; real specs pass. 13/13 tests green.
- Wired `test:verify-spec-contracts` into package.json and `framework:verify:core`; B's F4 wiring (variant-review, offer-tracking, backlink-kit-smoke, journey-diffusion, cast-draft-changelog, proper-noun-consistency) is intact and verified above.
- Verdict-file I4 records for I4-INV, I4-MC2 and the new I4-RC1-F2 updated with survivor proofs.

## check.fix round 3 (B's re-check F3, commits after `650aaa96b`)

B's re-check proved the spec-contract checkers stay green on real behavior breaks (`must appear`→`may appear`, `exact-string`→`prefix uniqueness`, both→either on the WHO gate). Token/reference integrity cannot satisfy criterion 2. Disposition per B's own required repair — retain unresolved checks as `open`:

- Restored `verify-invariant-adherence-fixtures.ts` + 7 corpus cases (unchanged from base), wired as `test:invariant-adherence` in package.json and `framework:verify:core`. Verdicts INV-1..8 flipped delete→open.
- Restored the spec-local procedure cases for meta-content-coverage (discovery paths + all runCase behaviors) as `scripts/test-meta-content-coverage-cases.ts`, appended to `test:meta-content-coverage`. Verdicts MC-4..10 flipped delete→open.
- Added corpus case `pass-single` (audience_social_sections=["3"], expect FAIL/SOCIAL_LAYER_MISSING) pinning the both-sections gate — the exact semantic break B reproduced.
- The spec-contract layer (`verify-spec-contracts.ts` + tests) stays as reference-integrity evidence, explicitly not claimed as criterion-2 proof.
- Live proof: `bun run test:meta-content-coverage` 17 pass + `PASS meta-content-coverage spec-cases`; `bun run test:invariant-adherence` 7/7 PASS; `bun run test:verify-spec-contracts` all checks passed; `bun run test:report-coverage` all checks passed; parity 17/0, contracts ok.

## check.fix round 4 (B's re-check F3 report portion)

B's round-3 re-check proved `pass-single` carried only a declared label — no checker applied the gate rule. Closed by making the rule declared data:

- `report-coverage.md` frontmatter gains `gate: both` (declares the WHO/social-layer quantifier as data, with the three legal values documented inline).
- `verify-spec-contracts.ts`: `evaluateReportGate` computes corpus verdicts under the declared gate; `checkReportCoverageCorpus` fails when a computed verdict mismatches `expect`, when `gate:` is absent, or when a fixed reference is removed.
- Seeded-break proof in `spec-contracts.test.ts`: `gate: both`→`either` fails (pass-single and fail cases recompute), `gate:` deletion fails, equivalent wording passes. 15/15 green.
- `assertDiscoveryPaths()` invocation restored (B's `60fdb33ea`).

## Unverified criteria

Criterion 2 is satisfied for every removed/replaced/advisory check that still exists as a verdict: the open-verdict checks (INV-1..8, MC-4..10) keep running unchanged per the brief — the criterion names no survivor requirement for `open`. All removed/replaced checks carry I4 records or restorations as above.

None.

## B check.repair round 2 clarification

F2's uncited `hard-fail` phrase gate is removed in `650aaa96b`, with a failing-before/passing-after equivalent-wording regression in `2eac120f2`. The old token-deletion assertion is removed under D6. The 17 spec/CLI tests pass. F3 is still unresolved: reference-integrity checks do not detect weakened report audience, meta uniqueness or invariant matrix rules. Criterion 2 remains unverified for those removed/replaced outcome checks and is handed to A. This supersedes the prior round's F3-complete and no-unverified-criteria claims.
