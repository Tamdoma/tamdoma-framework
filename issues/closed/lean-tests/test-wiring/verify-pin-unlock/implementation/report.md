# Implementation report: verify-pin-unlock

Serial-solo run (plan.md: one unit, one wave — A implemented with no workers).

## Base, head, refresh

- Opening refresh: branch `verify-pin-unlock` rebased from prior base `a68771f027` / prior head `a68771f027` onto `origin/main` `4726897681` (the scripted-class-cut leaf had merged after dispatch). No conflicts; the branch carried no commits before implementation.
- New base: `4726897681aa0f3478a50fa189bd500543b011eb`. Committed head: `9e3955f70bfba20c7fb516c984173d83f4316364`.
- Final refresh before verify: `origin/main` unmoved, no rebase needed.
- All proof runs are seconds; no minutes-sized commands, no paid calls, no credentials.

## Changed files and reasons

- `.claude/hooks/tests/verify-aliases.test.ts` — the leaf's whole product: pin narrowing per plan D4 (closure-presence gates on `test:schema-version-bumps`, `test:meta-content-coverage`, audit-satellite-network halves and `sb-hero-first-paint`, emdash-kit lane order, Formspark spec existence gate, wiring-file list reduced to `verify-aliases.test.ts`, rest-b lookup guarded, dev-build-emdash `> 30` floor dropped with directory-existence guard, namespace pin narrowed to subset), `scriptFileTargets` regex extraction replacing token extraction (plan D3), `runsOnlyDeletedFiles` reworked onto it, `onDemandExcused` added and applied in both the direct and composition-alias branches of `missingNames` (refinement recorded in plan.md Implementation notes), `readOnDemandList` plus the new criterion-5 validation case, and the dropped-script unit test's fixtures rewritten to `.claude/t/` paths with per-case trees (correction recorded in plan.md Implementation notes — the shared fixture could not express the spec-deleted/config-kept state; no existing expectation changed).
- `.claude/hooks/tests/verify-on-demand.txt` — new on-demand list, file paths only, seeded with the one entry migrated from the hardcoded `allowedOrphans` comment (prereq-fails cf-pages smoke).

No `package.json` line changed (design exclusion). No doc affected: the pin semantics live only inside the test file; `.claude/hooks/AREA.md` and docs/reference-index.md name no pin behavior.

Commit `9e3955f70b` carries `Test-Change: .claude/hooks/tests/verify-aliases.test.ts` citing the leaf and leaf-review B U1–U3.

## Commands run and results (kept logs under implementation/)

| Command | Commit | Result | Log |
|---|---|---|---|
| `AKROGON_BASE=HEAD bun run test:wiring-checks` (real worktree, pre-edit control) | rebased base | exit 0, 371 pass | check-wiring-baseline-rebased-1796394516330 |
| same, first run after edit | worktree | exit 1 — the new sh-case fixture was wrong (shared tree never made the config exist); corrected per plan Implementation notes, no existing expectation changed | check-wiring-after-edit-1796395223060 |
| same, after fixture correction | worktree | exit 0, 372 pass | check-wiring-after-edit-2-1796395315538 |
| `akrogon verify` on committed head | `9e3955f70b` | leaf green (setup 0, cheap 0) | check-setup-…-1344794, check-cheap-…-1344794 |

### Criterion proofs (scratch copies of the implemented tree, plant applied, `cd <scratch> && AKROGON_BASE=HEAD bun run test:wiring-checks`)

All sizes seconds. Control: pristine scratch copy of the implemented tree, exit 0 — check-proof-control-1796395418108.

1. Criterion 1 — `test:renderer-expectations` token removed from `framework:verify:rest-d`, `record-expectations.ts` appended to the on-demand list: exit 0 — check-proof-c1-1796395438141. Red-before pair from planning: check-c1-red (exit 1 naming the script despite the list).
2. Criterion 2 — same token removed, list entry absent: exit 1 and the diff output names `test:renderer-expectations` — check-proof-c2-1796395456298. The c1/c2 contrast (same script, only the list entry differs) is the case that a partial or absent listing never excuses.
3. Criterion 3a — `blueprint-resolution.test.ts` deleted and removed from the `test:wiring-checks` arguments and the `hooks:selftest` ignore arguments (zero remaining refs): exit 0, 363 pass — check-proof-c3a-1796395495392. Red-before: check-c3a-red (hardcoded wiring file list failed).
4. Criterion 3b — `test:e2e:emdash-kit` definition and lane token removed, `e2e.spec.ts` and `playwright.config.ts` deleted: exit 0, 372 pass — check-proof-c3b-1796395509631. Red-before: check-c3b-red2 (missingNames plus lane-order pin failures).
5. Criterion 4 — the existing case `verify-aliases > a red cheap stage stops the staged verify run before core starts` spawns the real `.claude/hooks/scripts/run-verify-stages.ts` against a scratch fixture root with a failing first stage and asserts non-zero exit, `verify-stage core not_run`, `core did not run: cheap failed` and that the core script never ran; it passes in the implementation-end run — pass line quoted from check-proof-control-1796395418108: `(pass) verify-aliases > a red cheap stage stops the staged verify run before core starts [11.48ms]`. Staged-runner behavior is unchanged (no edit to that code).
6. Criterion 5 — bogus entry `.claude/skills/dev-render-satellite/test/no-such-file.ts` appended to the list: exit 1 and the failure names the path (`on-demand entries that are not files in the tree` / `[".claude/skills/dev-render-satellite/test/no-such-file.ts"]`) — check-proof-c5-1796395624578. Red-before from planning: check-c5-red2 (exit 0 — validation absent).

## Known limitations and unverified criteria

- None unverified; all five criteria have recorded proof runs on the implemented tree.
- L1 — The verify-lane-namespace pin narrowed to subset direction (plan N2): leaves adding `framework:verify*` scripts cannot pass without editing this file; exposure ends at verify-root-collapse. Recorded for review.
- L2 — Several `akrogon run-check` first attempts printed only `Bun v1.4.5` with no `check <label>:` line while the sibling `scripted-class-cut` merge land run held the repo lock; every such attempt left no capture pair (searched the leaf folder and run_root), was retried after the lock drained per the lifecycle-rules wait rule, and produced the recorded log. The one earlier timeout at planning (`check-c3b-red2`'s first capture) was the same contention.
- L3 — The proof scratch copies live at `/home/ivan/.akrogon/scratch-verify-pin-unlock` during the pass and were deleted after the last proof; the plant recipes are in plan.md (D7) and the scenario diffs are reproducible from the recorded plants above.
- Composition-alias excuse refinement and the unit-fixture correction are recorded under plan.md `## Implementation notes` as required.

## check.fix round 1

Head: `a1c9e261ed73c94359d3efde68dbf5f20a204554`.

- B F1 (Formspark attribution pin rejected a supported on-demand move): repaired in commit `a1c9e261ed` — the pin now also skips when `test:lead-trigger` is out of the verify closure (`reachableScriptNames`), while asserting attribution whenever the script is wired. Proof on scratch copies of the committed head, full unfiltered wiring command `AKROGON_BASE=HEAD bun run test:wiring-checks`:
  - `check fix-a-on-demand-spec-pin: 0` — B's recorded scenario replayed: runner token out of rest-a, runner plus all six `lead-trigger/e2e/*.spec.ts` files listed, 372 pass green.
  - `check fix-a-unlisted-drop: 1` — same plant with the list untouched: exit 1, output names `test:lead-trigger` and its spec files.
  - `check fix-a-control: 0` — pristine tree with the repaired pin, 372 pass green.
- A Fix 1 was routed to B and repaired by B in commit `e96d882246` (see review-B.md); both Fixes of the round are closed.
- `akrogon verify` on committed head `a1c9e261ed`: green (setup 0, cheap 0), kept logs under implementation/.
- Limitation L1 from round 1 stands; no new limitations.
