# Implementation report: review-findings-by-cause

Slot A, phase=implement. Delegated run (config `implement: subagents`), one wave of 2 workers.

## Refresh

Base at pass start: `c22ca58`. Rebased onto `origin/main` mid-pass; committed head `7de3143e21`. Planning-era test commits and both wave commits rebased clean; criterion proofs rerun on the new head.

## Changed files and reasons

- `.claude/skills/_shared/scripts/gate-repairs.ts` — `checkFinding` validates `rendered_review` findings (`cause` non-empty, `routes` non-empty string array, `judgment` in `REVIEW_JUDGMENTS`); `emitRepairs` consumes the sanctions register by cause for `development-render-verify` only (drop sanctioned causes from `repairs[]`/`operator_dispositions`, `WARN:`/`OPERATOR_DECISION:`+commented entry/`UNUSED_SANCTION:` prints between `WRITTEN` and the halt block; `SANCTIONS_REGISTER_INVALID` propagates with no envelope). Worker commit `b779a82b24`.
- `.claude/skills/_shared/libraries/finished-site-review/review-judgments.ts` (new) — exported `REVIEW_JUDGMENTS` list. Worker commit `b779a82b24`.
- `.claude/skills/_shared/libraries/sanctions-register/index.js` — `REQUIRED_FIELDS` added to `module.exports`. Worker commit `b779a82b24`.
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` — Steps 2-4 + `coverage_basis` rewritten for the by-cause contract: judged-only looked-at pages, `product-first-screen`→`first-screen`, cause-shaped findings + cause list incl. `sanctions.yaml`, emit-consumed sanctions, `site-review:<cause>` token, per-cause-route unit binding, `## Operator decisions` stdout-copy. Worker commit `5f1480ab25`.
- `.claude/skills/test-verify/SKILL.md` — Step 3 exception clause for `verify/finished-site-review`; table l.318 `first-screen`. Worker commit `5f1480ab25`.
- `.claude/workflow/orchestrator/parallel.md` — "one per judgment" → "one entry per cause bound to a unit". Worker commit `5f1480ab25`.
- `.claude/hooks/tests/gate-repairs-adapter.test.ts` — generic `adapter:` loop's `rendered_review` fixture gained the new required fields (A's cited expectation fix; emit correctly refused the old shape). Commit `7de3143e21`, `Test-Change:` trailer.

## Worker return — mismatch resolved

U1 worker returned one planned-test mismatch: the generic `adapter:` loop's `rendered_review` fixture lacked `cause`/`judgment`/`routes`, so new emit validation refused it (correct behavior; the plan's fixture-update sweep missed this loop-generated fixture). Resolved by A's expectation fix in commit `7de3143e21` per the one-wrong-expectation rule, citing criterion 1's emit contract.

## Commands run

- `check post-land-adapter: 0` (check-post-land-adapter-...1538713.log) — adapter file 49/49 pass after cherry-picks.
- `check post-land-fsr: 0` (check-post-land-fsr-...1558236.log) — finished-site-review.test.ts 25/25 after cherry-picks.
- Worker-kept: `check gate-repairs-adapter: 1` (48/49, stale fixture above), `check operator-dispositions: 0` (2/2), `check fsr-doc-test: 0` (25/25).
- Post-rebase criterion proofs on head `7de3143e21`: `check final-adapter: 0` (49/49), `check final-fsr: 0` (25/25), `check final-dispositions: 0` (2/2) — logs under this folder.
- `akrogon verify` on `7de3143e21`: `verify leaf 7de3143e21bc580531357080ab65c73034df83ec: green` — all `checks.cheap` commands pass.
- `bun run hooks:typecheck` (worker): clean, zero diagnostics on touched files.

## Done-criterion proofs (on head 7de3143e21)

- C1 (emit validates rendered_review by cause): `bun test --isolate ./.claude/hooks/tests/gate-repairs-adapter.test.ts` → 49/49 — 'a rendered_review finding carrying cause...is accepted', 'emit refuses...missing cause, empty routes or an unlisted judgment, naming the entry'.
- C2 (cause fan-out → batch units): `bun test --isolate ./.claude/hooks/tests/finished-site-review.test.ts` → 25/25 — 'two bound units stage two units; two causes on one unit stage one merged unit'.
- C3 (sanctions by cause): same adapter file → 'a sanctioned cause prints one WARN line...' + 'a malformed register fails the rendered-review emit...' green. Proof-command correction recorded in `plan.md` (C3): `bun run test:sanctions-register` is red at base for an unrelated `PAGE_MAP_MISSING` fixture setup failure; the adapter tests run the same `loadSanctions`/`check` paths plus emit's consumption.
- C4 (doc contract): `bun test --isolate ./.claude/hooks/tests/finished-site-review.test.ts` → 'carries the judgments with their rules' + 'states the cause contract, judged set and sanction consumption' green. Model choices (cause matching, main-action identification, cosmetic judgment) stay unproven per plan D11; their record is `site-review.json`, re-recorded by site-review-rerecord-by-unit.

## 2026-11-23 check.fix

Input: reviewed head `7de3143e21` (prior reviewed base `86cbc37b12`). Handed-off base `18669087e4` (origin/main at refresh), head `c8275085f5`. B repaired F1-F3 on `411a068451` (rebased to `3862c6bd0f`); A repaired the three handed items.

- **F5 resolved by repairing the proof machinery.** B's handoff asked A to preserve the sanctions-register fixture runner's three verifier cases. Reproduction showed `PAGE_MAP_MISSING` in every case: `verify-composition-coverage.js` resolves data files through `.page-map.json` since `1e0edb8fc8`, after the fixture was written, so the fixture's masked PAGE_MAP_MISSING hid its own cases. `51a78fbeee` gives the fixture composition a `page` route and a page-map entry declaring its data file. The original planned command `bun run test:sanctions-register` now runs green with all three cases intact (`check-checkfix-sanctions-1795430248457-4110603.log`), so the plan's recorded C3 correction is superseded by green original-command evidence; the adapter sanctions tests stay as additional coverage.
- **F4** `c8275085f`: cause fan-out test asserts `stagedUnits.length === 2` beside the id set. Deliberate break evidence: disabling batch-lane's same-key merge turned the test red with `unit_ids in more than one batch: index` (duplicate units staged); reverted and reran green.
- **F6** `c8275085f`: new agreement test parses the Step 2 table's first-column judgment ids and asserts equality with `REVIEW_JUDGMENTS`; both `Test-Change:` cited in the trailer.

Proofs on `c8275085f` (handoff head): `check checkfix-fsr: 0` (26/26), `check checkfix-sanctions: 0`, `check checkfix-adapter: 0` (51/51), `check checkfix-dispositions: 0` (2/2). `akrogon verify`: `verify leaf c8275085f59e3adc49c7ed43d775f19515edc0fc: green`.

## 2026-11-23 check.fix (after red merge)

Merge run `3c3ec2d9-7bf2-456f-95b8-bae8488df466` rejected on base `18669087e4`, top `c8275085f5`: `bun run framework:verify` exit 1, five failures in walk-gates and gate-receipts selftests. Reproducing command `bun test --timeout=30000 --isolate ./.claude/hooks/tests/walk-gates-carry-phase.test.ts ./.claude/hooks/tests/gate-receipts-live-replay.test.ts` (B's `check-repair-b-merge-red-repro` log, exit 1). B repaired F8 (receipt drift) in `f0d09c0c8` and handed F7 to A.

- **F7 repaired in `093980a49`.** `findings-render-fail.json` predates C1: both `rendered_review` entries lacked `cause`/`routes` and the contact entry's `empty-box` judgment is outside `REVIEW_JUDGMENTS`. Entries now carry cause ids, bound routes and `<cause>: <judgment> on <route>` items; `empty-box` → `missing-action` for the contact-form defect. Distinct `unit_id`s preserved; emit still stages two units.
- Rerun of the reproducing command on `093980a49`: `check checkfix-walkgates: 0` — 8 pass, 1 skip (the recorded historical-source skip), 0 fail (`check-checkfix-walkgates-1795431108877-2804594.log`).
- `akrogon verify` on `093980a49`: `verify leaf 093980a491389ecea929508622a8f7195a79c978: green`.

## Known limitations / unverified criteria

- None. Model-choice record unproven by design (D11); `site-review-rerecord-by-unit` re-records the committed fixtures under the new shape.
- `bun run test:sanctions-register` red at base (pre-existing, outside leaf): `PAGE_MAP_MISSING` in `verify-composition-coverage` fixture setup; reproduced stash-clean at `c22ca58` in plan.synthesis.
