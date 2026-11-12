# Implementation report: inline-dispatch-finish

Serial-solo run (plan holds one interlocking unit). All implementation was produced TDD-style inside the plan.synthesis pass and committed here in plan order: tests first, then product.

## Branch state

- Refresh: prior base `aeb0b7f825`, prior head `fc5238de07` → rebased onto `origin/main` `7ec8aee5c6` cleanly, no conflicts. `AKROGON_BASE` now `7ec8aee5c6`.
- Head: `15120b28490c16e033ffc16954db71605fc3b387`
- Commits on the leaf branch:
  - `5db5bfa461` — test commit: red cases for criteria 1–4 plus `context: fork`/pin fixture corrections; `Test-Change:` trailers on every changed existing test file.
  - `0d0942de33` — product commit: posttool inline short-circuit, recheck inline kind, SKILL.md Return lines, advance-phase hints.
  - `15120b284` — test commit: `admin-mini-blueprint` added to `INLINE_POSITIONAL_SKILLS`; the skill landed on main during the refresh and the design binds criterion 1 to it once landed.

## Changed files and reasons

- `.claude/hooks/posttool/posttool-skill.ts` — inline branch after `stampDispatchForked`: no completion, no own output; keeps bookkeeping and drains queued notices (D1).
- `.claude/hooks/scripts/recheck-completion.ts` — `inlineAttempt = isInlineSkill(skill) || forked === false`, selected after eligibility and ahead of the unclaimed-fork and killed branches; claims with `claimDispatch` inside `withLeaseLock`, one `completeDispatchResult` `recheck: true` (D2/D3, K1/K2).
- `.claude/workflow/scripts/advance-phase.ts` — `recordReplayHint` appended to the zero-completed and checkpoint refusals for open records (K5, L1).
- `.claude/skills/dev-build-emdash/SKILL.md` — dropped the `run-verification-gates.ts --handoff` line; Return ends with the recheck command (D4/K3).
- `.claude/skills/dev-build-redirects/SKILL.md` — Return ends with the recheck command.
- Test files: new criterion cases plus fixture `context: fork`/pin corrections (D6) so they keep exercising forked completions under `isInlineSkill`.

## Proof results (rerun on rebased head 15120b284)

- `akrogon run-check --name impl-criteria -- bun test ./.claude/hooks/tests/{posttool-skill,lost-receipt-replay,phase-advance-decisions,hook-state,gate-runs-outside-hooks,declared-output-window,promotion-recheck}.test.ts` → exit 0, 295 pass. Log: `implementation/check-impl-criteria-1794502260276-989363.log`.
- `akrogon verify` on `15120b284` → green (fresh checkout, all `checks` incl. `framework:verify:cheap` selftest 5000+ cases). Receipt printed `verify leaf 15120b2849...: green`.
- Earlier this session: `hooks:typecheck` green; red run `check-plan-red-inline` (log `implementation/check-plan-red-inline-1794502116326-975184.log`) showed all 11 new cases red on the pre-product tree.

Criteria mapping: C1 → posttool-skill.test.ts three new cases; C2 → lost-receipt-replay six inline replay cases (incl. SKILL.md Return command executed, gates-before-claim, checkpoint arm, once-only); C3 → phase-advance-decisions two refusal cases; C4 → lost-receipt past-hour test; C5 → kept pinned-deferral and killed-run tests unchanged plus t8a fork-context recheck.

## Known limitations

- `print-plan builds the recorded research inputs` (satellite-live-replay) fails on any dirty worktree by its own dirty-tree guard; verified green on the clean base by stash/rerun. No cause in this diff, and `akrogon verify`'s fresh-checkout run is green.
- Design-stated limits unchanged: one-hour TTL parity (L2), HALT judged from log facts only (K8), blocked killed finish closes the window so recovery is a new Skill call (L6), K9 doc-search limit.

## Unverified criteria

None.

## check.fix round 1 (B-F1 handoff)

B's review found the `forked === false` disjunct in `inlineAttempt` let a pinned fork-context dispatch that ran host-inline complete without effort evidence — a defect class this leaf must not add (the brief keeps forked/pinned paths unchanged). B repaired product (`inlineAttempt` restricted to `isInlineSkill`), added regression `test(inline-dispatch-finish): preserve pending pinned rechecks`, and wrote the doc updates A's review named (invoke-contract, posttool/recheck headers, validation prose).

B handed A one item: `t8a-recheck` in `gate-runs-outside-hooks.test.ts` still expected exit 0 for a pinned dispatch carrying no worker transcript — an expectation the evidence guard must refuse. A corrected the fixture contract (test-expectation exception): the test now admits through `forkDispatch('recheck', PINNED)` + handback receipt + `runSubagentStop`, so the blocked record holds real fork evidence; recheck executes both missing gates, stamps them attempt-bound and completes, proving criterion 8 unchanged. Pin effort set to `medium` matching the transcript evidence the rebuild reads.

- Rebase at pass start: `15120b2849` → `2d0ba19de9` onto `origin/main` `84e53c1e11` (one new upstream commit `add issues`; clean).
- Repair commit: `be597f3f52` (test-only, `Test-Change:` trailer).
- `akrogon run-check --name checkfix-criteria`: all seven changed test files on `be597f3f52` → 295 pass, 0 fail. Log: `implementation/check-checkfix-criteria-1794503215455-1057305.log`.
- `akrogon verify` on `be597f3f52` → green.
- Prior head/base: `7ec8aee5c6`/`15120b2849`; handed-off head/base after repair: `84e53c1e11`/`be597f3f52`.
