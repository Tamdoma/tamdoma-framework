# Implementation report: purchase-capture

Base: `5319be6502399d03d1aa668cfd3b963a0cb1afb2` (origin/main). Head: `773c928c0a171bb60efb21e50bf260b75fafda45`. Delegated run, two waves (3 + 3 workers), serial cherry-picks per wave.

## Changed files and reasons

- `.claude/hooks/tests/capture-ecommerce.test.ts` (new, A at plan commit `d6e2bd7`) — done-criterion tests: fixture gate, record/page variants, committed recording layouts; one A correction `773c928c0` (date regex to match `recorded_at` ISO).
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` (`cec8e856a`) — `ecommerce` case: `checkEcommerceFixture` pre-launch gate, `copyEcommerceRecords`, `applyEcommercePageVariant`, `--records`/`--prep-only`/`--page-variant`/`--fixture` flags (rejected for other cases, `ecommerce` runs alone), `runEcommerce` (prep → batch-lane create → write slots → sync → optional plant → real `write-review-copy` review → `verdict.md`), `recordBusiness`, `model_usage`/`tier_check` in `writeMeta`, header docs.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` (`cec8e856a`) — `SessionOutcome.tier`; `REPLAY_TEST_RELS` gains the new test file.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts`, `capture-local.ts`, `replay.ts` (`24e3934d7`) — `LaneConfig`/`LANE_CONFIG` exported, `reviewHandoff(lane, …)` signature, `ecommerceRoot`/`ecommerceCaseDir`.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts` (`a9346c534`, A repair) — `tier` threaded through `SessionStageOutcome` (typecheck break found by U1's SessionOutcome change).
- `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/` — inputs (`ebc41c5e9` U3, `13ab46ee5` A fixture repairs: closing `---` on `voc/research.md` ×2, flattened `records/*` trees), recordings `good/` (`945c1f4d3`), `missing-record/` (`b8a2e2189`), `missing-fact/` (`4d2440480`), `omit-fact/` (`7ff22263b`), README (`ebc41c5e9` + `773c928c0` path fix).

## Wave notes

Wave 1: U1 driver `ca96f1d16`, U2 interfaces `aaefee300`, U3 fixture `b47b373f4`; cherry-picked fixture → interfaces → driver clean; U1's mismatch (capture-landing `tier` literal) repaired by A at `a9346c534`.
Wave 2 first pass: all three runs red — F1 malformed `voc/research.md`, F2 `records/<v>/products/` nesting vs driver's flat contract (O1-equivalent: flattened fixture, keeping code/tests/README). A repaired both at `13ab46ee5`; workers re-launched at that HEAD.
Wave 2 second pass: U4 good `c5d5bfdb8` (324s, 3 sessions, $1.79; broken gate exit 1 naming `catalog-overview.md`), U5 `ee7d1fbbe`+`0e3f69a05` (154s $0.69 / 133s $0.68), U6 `edbdc4dd5` (346s, $1.83; planted page byte-identical into review before/).
U4's returned mismatch on `verdict.md` date regex was a wrong planned-test expectation: `recorded_at` renders `toISOString()`, so the trailing `\b` cannot match `…18T08`. A corrected the assertion only (`773c928c0`, `Test-Change` trailer).

## Commands run and results

- `bun test ./.claude/hooks/tests/capture-ecommerce.test.ts` — `check ecommerce-tests: 0`, 13/13 pass at `773c928c0` (`check-ecommerce-tests-1792311682398-2652106.log`).
- `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --fixture broken` — exit 1, `CaptureError ... missing business/products/catalog-overview.md`, no session dir, at `773c928c0` (worker log `implementation/u4-broken.log`).
- Live captures (worker worktrees at `13ab46ee5`, logs `implementation/u4-good.log`, `u5-missing-record.log`, `u5-missing-fact.log`, `u6-omit-fact.log`): all exit 0; wall times above; each session's `meta.json` holds `model_usage` + `tier_check.pass`.
- `bun run hooks:typecheck` — clean (after `a9346c534`).
- `akrogon verify` — `verify cheap: 0`, `verify leaf 773c928c0: green` (`check-cheap-1792311731487-2667543.log`).
- Plan-time reds (expected): `check criterion-tests: 1` (`check-criterion-tests-…1471081.log`), `check broken-fixture-gate: 2` (`check-broken-fixture-gate-…1474755.log`) — now both pass.

## Done-criteria → evidence

1. Ecommerce case runs alone, existing cases unchanged — `--case ecommerce+happy` rejected (usage, worker log); all existing recordings and drivers untouched except additive params; `capture-failure-layouts.test.ts` 7/7 unchanged (U1/U2 reports).
2. Recording completeness — `ecommerce/good/` replay assertions green (products, unit-specs, handoffs, `NN-*` sessions with argv/transcript, `review/` before/after/log/check/diff, `meta.json` tier+cost+modelUsage).
3. Prep-only variants — `ecommerce/missing-record/`, `ecommerce/missing-fact/` hold exactly `01-prep`, variant `artifacts/business/products/`, no writer (`-t 'prep-only'` green).
4. Planted page — `ecommerce/omit-fact/review/planted-page.json` + `before/…/pantry-pack.md` byte-equal to `pages/omit-fact/pantry-pack.md`, `03-review` ran (`-t 'planted page variant'` green).
5. Missing inventory fails by name pre-launch — gate tests green (committed `ecommerce/broken/` + synthetic missing catalog) plus CLI exit 1 above.
6. Verdict — `ecommerce/good/verdict.md`: `source_revision`, ISO `recorded_at`, capture command, 9 product×fact rows (worker report: `cooler-tote storage_handling` known → `absent`, honest non-propagation on current product code).

## Known limitations

- `akrogon run-check`'s TMPDIR cleanup deletes a capture run's kept failure evidence; live-run outputs are kept as `implementation/u*.log` tees instead (worker-noted, same on all three).
- `verdict.md` measures verbatim value containment; purchase-facts may restate facts (meaning-level check is its lane, per design).
- No `ecommerce/README.md` drift left (records path line fixed at `773c928c0`).

Unverified criteria: none.
