# Implementation report: shared-pack-recovery

Repeated pass. The prior pass committed the locked tests (`4eae53953e`, now `2f4cf33bb7` after rebases) and wrote both sub-briefs; this pass refreshed the branch, ran the delegated wave (U1 + U2 in parallel), landed both units and proved every criterion.

## Refresh record

- Fetch + rebase 1: prior base `5dd899868d`, prior head `4eae53953e` -> new base `08e322db25`, new head `39316aea9b` (clean, no shared files). AKROGON_BASE now `08e322db25`.
- Fetch + rebase 2 (after wave): prior head `98e07d62f1` -> new head `84c16a0f43` on base `d5f0d61912` (clean).

## Branch

- Base: `d5f0d61912` (origin/main at proof time)
- Head: `84c16a0f43`
- Commits: `2f4cf33bb7` tests, `e7e9b1d051` U1 product, `84c16a0f43` U2 product.

## Changed files and reasons

- `.claude/hooks/infrastructure/shared-promotion.ts` (U1) — exported `sharedPromotionRecordState` returning `absent`/`unreadable`/`present`; `readPromotionRecord` re-implemented as its `.record` wrapper so `sharedRecordMatches` and `validatedPromotionRoots` keep collapsed behavior; `PromotionResult` gained `unrecordedRoot?: boolean`; the record-less refusal splits on state: `absent` names `Recover: bun .claude/hooks/scripts/archive-unrecorded-shared-root.ts --handoff <inputPath> (archives every pack under the root; the recheck then promotes the local output)` and sets the flag, `unreadable` keeps the old message verbatim with no flag (D1, D2).
- `.claude/hooks/posttool/posttool-core.ts` (U1) — `shared-promotion-archive` WARN emit `Archive: bun .claude/hooks/scripts/archive-unrecorded-shared-root.ts --handoff <handoffPath>` after `shared-promotion-recheck`, gated on `promotionResult.unrecordedRoot` (D3).
- `.claude/workflow/orchestrator/invoke-contract.md` (U1) — one clause on the `shared-promotion-failed` recovery sentence naming the archive command for a root with no `promotion.yaml` (D6).
- `.claude/hooks/scripts/archive-unrecorded-shared-root.ts` (U2, new) — `--handoff <path>` CLI; refuses (`refused: <reason>` naming the shared root, exit 1, no writes) on unparseable handoff, missing `outputs.deliverable_dir`, null roots, missing shared root, present `promotion.yaml`, or existing archive target; else `mkdirSync` + `renameSync` to `.spec/shared/archived-deliverables/<category>/<name>-<UTC stamp>` and prints `archived:` + `Recheck: ... --step <phase|skill>` (D4, D5).
- `.claude/hooks/tests/promotion-recheck.test.ts`, `.claude/hooks/tests/shared-promotion.test.ts` — planned tests committed in the prior pass at `4eae53953e` with `Test-Change:` trailer; untouched this pass.

## Commands run and results

- `check post-pick-u1: 0 implementation/check-post-pick-u1-1794996039289-631254.log` — `bun test --isolate ./.claude/hooks/tests/shared-promotion.test.ts` on `b2c4aec78b`: 11 pass.
- `check post-pick-u2: 0 implementation/check-post-pick-u2-1794996051069-645708.log` — `bun test --isolate` on both test files on `98e07d62f1`: 46 pass.
- `check green-gate: 0 implementation/check-green-gate-1794996070000-671715.log` — same suite on rebased head `84c16a0f43`: 46 pass, 0 fail. This is the plan's green gate.
- `akrogon verify` on `84c16a0f43`: green (receipt `verify leaf 84c16a0f4398fe32c5344b94e218c81830ccbe2a: green`).
- `bun run hooks:typecheck`: clean (run by both workers).
- Prior pass red evidence kept: `check red-criterion-tests`, `check v1-violation-red`, `check v2-violation-red`, `check v3-violation-red`, `check red-final`, `check baseline-promotion-files`, `check post-rebase-red` logs in this folder.

## Criterion proof

- C1 (refusal names command, every pack): `a shared root with no promotion record refuses naming the archive command and every pack under the root` — green on `84c16a0f43` (green-gate log).
- C2+C3 (archive moves packs; recheck promotes; no walk lists them): `the archive command moves every pack outside the discovery walk and the recheck promotes the local output` — green on `84c16a0f43`.
- C4 (no command on readable/unparsable/non-mapping record or underivable root; command refuses changing nothing): `the archive command refuses, changing nothing, on a shared root that still holds a promotion record file`, `the archive command refuses a handoff whose outputs derive no shared root`, `a promotion refusal over a present record file names no archive command`, `sharedPromotionRecordState distinguishes ...`, `a shared-owned handoff whose outputs derive no shared root refuses without naming a recovery command` — all green on `84c16a0f43`.
- C5 (record-less root left alone stays refused): `a record-less partial shared root stays refused with the local payload kept`, `bare shared root folder (no record) is never proof` — green on `84c16a0f43`.

## Grant count lines

- No grants (`readiness.yaml` grants: []; all proofs are local fixture runs). No paid or live launches; worker sessions are the harness's configured subagents, not grant-bound operations.

## Known limitations

- `bun test ./.claude/hooks/tests/shared-promotion.test.ts -t "derive no shared root"` is red under `-t` filtering: a pre-existing harness ordering bug (describe `beforeAll` runs `git init` after `detectRepoRoot` cache warm from top-level tests; filtered describe-only runs hit the CLAUDE_PROJECT_DIR-vs-cwd guard at `repo-paths/index.ts:75`, `parseHandoffFile` catches to null). Verified identical on the unmodified file by worker U1; whole-file runs are green. Fix belongs to `tests/harness/temp-project-root.ts`, outside this leaf.

## Unverified criteria

None. All five done-criteria proven green on the committed head.
