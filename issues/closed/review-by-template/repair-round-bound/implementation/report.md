# Implementation report: repair-round-bound

Slot A implement, 2026-11-22. Base `154753429c` (origin/main), head `2522801db3`.

## What landed

- `aae11a7619` `feat(framework): gate-repairs emit counts consecutive repair rounds and halts the third` — `.claude/skills/_shared/scripts/gate-repairs.ts`: emit counts sibling same-gate envelopes (findings `route`+`blueprint`, `repairs.json` mtime order) beside a log-form run dir (`basename(runDir) === gate_handoff_id`); two consecutive stagings of one `unit_id`+`kind` with non-operator producer make the third run write its envelope, print `HALT: INCOMPLETE:<unit>:<kind>:<items>` per exhausted pair on stderr and exit 1. Also refuses (`GATE_RECEIPT_ID_MISMATCH:<old>:<new>`) overwriting an envelope bound to the dir's owning id under a different gate id.
- `1ec08f3de4` `test(framework): repair-round-bound emit cases` — new cases in `.claude/hooks/tests/gate-repairs-adapter.test.ts` (committed before product code, `Test-Change:` trailer).
- `2522801db3` `docs(framework): name the emit round-bound HALT: INCOMPLETE exit in repair lane docs` — U2 worker commit a72e5d95 cherry-picked: `parallel.md` "Exits by cause" names the exit and the HALT Protocol bound; `mini-blueprint-plan.md` Plan Walking points at it; `test-verify/SKILL.md` epilogue exit-1 sentence distinguishes the post-write HALT exit from the no-write errors.

## Units

- U1 (emit): implemented by A during plan.synthesis (tests must be shown red via deliberate breaks against the real code), committed after the test commit when `akrogon phase implement` required a clean worktree.
- U2 (docs): worker sa-1 in worktree `repair-round-bound-u2`, commit a72e5d95, cherry-picked as 2522801db3; worktree removed. No paid operation: local greps only (grant count: none needed, no paid launch).

## Commands run (kept)

- `check rrb-base-red: 1` — plan-era red, T1/T3/T5a failing on base emit (implementation/check-rrb-base-red-1795346170197-2135633.log).
- `check rrb-break: 1`, `check rrb-break2: 1` — deliberate-break reds for the negative cases (kind/key/consecutiveness ignored; id-form guard removed), edits discarded (implementation/check-rrb-break-1795346251419-2148085.log, check-rrb-break2-1795346261297-2149686.log).
- `check rrb-impl: 0`, `check rrb-final: 0`, `check rrb-postcommit: 0` — `bun test --isolate ./.claude/hooks/tests/gate-repairs-adapter.test.ts`, 42 pass.
- `check rrb-docs: 0` — worker's doc greps (check-rrb-docs-1795346375233-2163249.log).
- `check rrb-docs-final: 0` — C5 greps on the lane head (check-rrb-docs-final-1795346401198-2164689.log).
- `check rrb-tests-final: 0` — full adapter suite on head 2522801db3, 42 pass, 271 expects (check-rrb-tests-final-1795346405679-2164885.log).
- `bun run hooks:typecheck` — clean (tsc --noEmit -p tsconfig.hooks.json).
- `akrogon verify` on head `2522801db3`: **green**, `verify cheap: 0` (implementation/check-cheap-1795346431134-2166531.log).

## Done-criteria proof

- C1 (third consecutive run halts, envelope written, dispositions unchanged): T1 `emit halts the third consecutive same-gate run staging one unit for one kind` — pass on head; red on base recorded. Proven at the real emit CLI boundary with temporary run dirs.
- C2 (per-kind counting): T2 — pass; deliberate-break red recorded.
- C3 (non-staging envelope ends the chain; missing envelope skipped): T3 — pass; red on base and under break.
- C4 (other route/blueprint not counted): T4 — pass; deliberate-break red recorded.
- C5 (docs name exit+bound, pointer, no new fields): rrb-docs-final greps green; the docs diff is prose-only (worker report + cherry-pick diff, 4 insertions/2 deletions).
- D3 refusal + non-id-form exclusion: T5a/T5b — pass on head; T5a red on base, T5b red under break.

## Refresh

`git fetch origin`: `origin/main` is `154753429c`, equal to `AKROGON_BASE`; rebase unneeded, no branch move.

## Known limitations

- Stated in design and carried: only `dirname(log_path)/<id>`-form run dirs are counted (`run_dir`, `report_dir`, `_variant-review`, 08-review dirs are not); after a halt a later failing run on the same unit+kind halts again until a run does not stage it; direct-mode verify runs never reach emit, so mini-blueprint walks get the bound via chart #816; a `rendered_review` round deferred behind `failing_checks` can halt on its first `rendered_review` appearance.

## Unverified criteria

None — all five done-criteria verified green on the committed head.

## check.fix, 2026-11-22 (F3 repair)

B's review-B.md handed one item to A: F3, proof-strength gaps in C2 and C4. B repaired F1, F2, F4, F5 itself (commits `789bec8b17`/`2ac7c7313d`, `2d3d7b2e0f`/`f9f17a5084`, `d3c13ac251`, `79db38f30e`/`72af59e833`, trailer cite `0dcae72b44`).

F3 repair, commit `3098c8e362` (`Test-Change:` trailer): T2's two newest same-gate envelopes are now non-operator `failing_checks` stagings, so the kind-only break is red; a new arm t2p holds two newest `producer: 'operator'` `rendered_review` repairs entries, so the producer-only break is red. T4's foreign-route envelopes now stage the same `rendered_review` kind as the current run (kind held constant, only route differs), so the route-only break is red; the different-blueprint arm is unchanged.

Break evidence (each discarded after the run):
- `check rrb-f3-kind: 1` — kind predicate removed: T2 red, `HALT: INCOMPLETE:u2` (implementation/check-rrb-f3-kind-1795347086879-2552377.log).
- `check rrb-f3-route: 1` — route predicate removed: T4 red, `HALT: INCOMPLETE:u4` (implementation/check-rrb-f3-route-1795347094571-2556295.log).
- `check rrb-f3-producer: 1` — producer predicate removed: T2 arm B red, `HALT: INCOMPLETE:u2b` (implementation/check-rrb-f3-producer-1795347100799-2559362.log).
- `check rrb-f3-green: 0` — restored product, all 45 tests pass on the test-only change before the commit (implementation/check-rrb-f3-green-1795347107641-2562521.log).

Post-repair: `akrogon verify` on head `3098c8e362`: **green** (`verify cheap: 0`). Refresh: `origin/main` still `154753429c` = `AKROGON_BASE`, no rebase needed. Prior reviewed head `2522801db3`, handed-off head `3098c8e362` (base unchanged).

## check.fix round 2, 2026-11-22 (F6 repair)

B's re-check handed one item: F6 — the C4 route fixture used a `rendered_review`/`content-writing-verify` pair the real CLI refuses (`UNMAPPABLE_FINDING`), so it proved nothing realistic.

Refresh: `origin/main` advanced to `9c9a9f63d7`; leaf branch rebased onto it (new `AKROGON_BASE` `9c9a9f63d7`), replayed commits 0fb9d6e4 through 6798d66d cleanly. Prior reviewed head `2522801db3`, rebased repair head `2c27fe72de`.

F6 repair, commit `2c27fe72de` (`Test-Change:` trailer): T4 split — the different-blueprint arm keeps exit 0; the route arm now stages two `development-render-verify` `rendered_review` stagings of u4 bracketing a real `content-writing-verify` receipt for `violations` (the pair that gate can emit), and the next render emit asserts exit 1 `HALT: INCOMPLETE:u4:rendered_review`, so a foreign receipt retained as an empty run goes red.

Break evidence: `check rrb-f6-emptyrun: 1` — foreign envelopes retained as non-staging runs: T4 route arm red, exit 0 against expected 1 (implementation/check-rrb-f6-emptyrun-1795347413527-2633273.log), diagnostic discarded. `check rrb-f6-green: 0` pre-commit and `check rrb-f6-restored: 0` post-restore — all 45 tests pass (implementation/check-rrb-f6-green-1795347406390-2630971.log, check-rrb-f6-restored-1795347420554-2635794.log).

Post-repair: `akrogon verify` on head `2c27fe72de`: **green** (`verify cheap: 0`, implementation/check-cheap-1795347446704-2638400.log).

## check.fix round 3, 2026-11-22 (F7, red merge exit)

Rejected land run `2ee7c4a4`, attempt `7578cbce`, base `9c9a9f63d7`, top `2c27fe72de`. Recorded command: `bun run framework:verify` (`check verify: 1`, implementation/check-verify-1795348275703-2663103.log). Red units: two gate-receipt replay tests (`epilogue-changed`), `wrangler-removed.fixtures.ts`, and `add-offer-sitemap.test.ts` (later-published-offer). B's judgment: factory and EmDash reds were inconsistent — both passed on the recorded base and in narrow retries (`rrb-merge-factory-retry`, `rrb-merge-emdash-retry`); F7 handed to A.

F7 root cause: the leaf's SKILL.md epilogue edit changed the live epilogue hash, so the committed `gate-run-receipts` replay fixture failed `epilogue-changed` — the sidecar's `declared_sha256` was the pre-leaf epilogue hash.

Reproducing command (narrowest failing): `bun test --timeout=30000 --isolate ./.claude/hooks/tests/gate-receipts-live-replay.test.ts` — red on rejected head per `check rrb-merge-gate-receipts: 1` (implementation/check-rrb-merge-gate-receipts-1795348405012-3343078.log).

Repair, commit `6b4951722d` (`Test-Change:` trailer): `receipt.epilogue-drift.json` `declared_sha256` set to the post-leaf epilogue hash `c69c55f…012b4` with the intentional-edit reason; receipt bytes, recorded hash, transcript and checker assertions unchanged (precedent `64d70cff08`).

Green rerun: `check rrb-f7-replay: 0` — both replay tests pass, drift-rejection assertion intact (implementation/check-rrb-f7-replay-1795348514058-3450636.log). `check rrb-f7-adapter: 0` — adapter suite still 45/45. `akrogon verify` on head `6b4951722d`: **green**.

## check.fix round 4, 2026-11-22 (recovery after failed-on-main disposition)

B's third red-merge record (land run `9decade8`, attempt `6a1ed3ba`, base `9c9a9f63d7`, top `6b4951722d`) dispositioned the leaf failed on an uncovered main test race: `.claude/skills/_shared/scripts/check-site-design.test.ts` creates `dev-render-satellite/renderers/1.99.9` inside the verify checkout and removes it in `finally` while parallel tests (`handoff-fit.test.ts:50`, `run-effort-guard-live.ts:133`) `cpSync` `.claude` — `ENOENT`. No item was handed to A; the leaf diff is unchanged.

Recovery action (nothing handed): refresh only. `origin/main` is `79ddb36cf2` (new `AKROGON_BASE`); the renderer-race writer and both copy sites are byte-identical to `9c9a9f63d7` there — the precondition fixture fix has not landed on main and remains a known live merge risk outside the leaf's diff. Leaf rebased onto `79ddb36cf2`: all 14 commits replayed cleanly, head `03a7a50230`.

Verification on rebased head: `check rrb-rebase-adapter: 0` — adapter suite 45/45 (implementation/check-rrb-rebase-adapter-1795360121426-3997921.log). `akrogon verify` on `03a7a50230`: **green**.

## check.fix round 5, 2026-11-22 (second recovery)

B dispositioned a fifth merge red (run `7b89271c`, attempt `9c45ad05`, base `793f363567`, top `74980c3ca9`) as failed on an uncovered main test regression: main `793f363567` raised the chain-replay worker deadline to 34 s while `chain-timeout.test.ts` kept a hardcoded 15 s probe, so its 17 s stall no longer crossed the bound; plus a `deploy-core.test.ts` settle-time measurement. No item handed to A; leaf diff unchanged.

Recovery action: refresh only. `origin/main` is now `f0c8cf52de` — the precondition fixes landed on main: `f0c8cf52de` makes `chain-timeout` read the probed limit from `chain-test.ts`, `bbc90fb60a` relaunches the shared capture browser after test-timeout kills. `AKROGON_BASE` = `f0c8cf52de`. Leaf rebased onto it: 14 commits replayed cleanly, head `c4386f5697`.

Verification on rebased head: `check rrb-rec2-adapter: 0` — adapter suite 45/45 (implementation/check-rrb-rec2-adapter-1795384191465-2816398.log). `akrogon verify` on `c4386f5697`: **green**.
