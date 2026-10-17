# Implementation report: outcome-delivery

Mode: `implement: subagents`. Three units in two waves. U1 ran in wave 1. U2 and U3 ran in wave 2. Briefs are in `brief-1.md`, `brief-2.md` and `brief-3.md`. Each worker commit was cherry-picked onto the lane. Worker worktrees `outcome-delivery-u1`, `-u2` and `-u3` are removed.

## Base and head
- Pass start: base 4eb9edec683936980a17d0847b046959c891e41b. The first refresh (fetch, then rebase onto origin/main) found the branch up to date.
- Final refresh, after the last commit: origin/main had moved.
  - Base: 4eb9edec6 → 866a435b4b99e8a2b037782dfb30bb3021aa2461
  - Head: e3aa0257d → b668b8d6dfd47b2105f207bb016b5813ebb5aeea
  - Two conflicts, both on import lines, resolved by keeping both sides:
    - `pretool/pretool-skill.ts`: main's `blockLine` plus U1's `writeHookSpecificOutput`.
    - `pretool/pretool-read.ts`: main's `blockLine` stays, U2's removal of `updateToolCallCount` stays.
- Committed head for handoff: b668b8d6d. Every proof below was rerun on it.

## Changed files and reasons
- U1 (622b5d4f0, result notice and delivery, D1 to D7):
  - `posttool/skill-completion.ts`: adds `CompletionResult`, `CompletionFailureCode` and `formatCompletionNotice`. `completeDispatch` returns `string | null`. Every record gets `notice_line`.
  - `infrastructure/hook-state-tracking.ts`, `hook-state.ts`: `takeCompletionNotices`.
  - `userprompt/userprompt-controls.ts`: drain goes through the taker. D7 adds the per-record line on a task notification.
  - `posttool/posttool-skill.ts`: PostToolUse delivery. `pretool/pretool-skill.ts`: PreToolUse delivery on the allow exit. `posttool/posttool-failure-skill.ts`: PostToolUseFailure delivery. `types/index.ts`: `HookEventName` gains `PostToolUseFailure`.
  - `posttool/posttool-core.ts`: `blockedReason` at the blocked returns. `infrastructure/log-facts.ts`: `fact`.
- U2 (237498b6a, gate removal, D8 to D12):
  - Deleted `enforcement/rules/pending-log-read.ts` and its engine registration. Updated `gates.ts` and `types/index.ts`.
  - `hook-state-tracking.ts`: removed the pending-log functions. `windowCoversPath` stays.
  - `hook-state-core.ts`: removed `PendingLogReadState`, `updateToolCallCount` and the fields. Added the D9 deletes next to `last_routing_decision`.
  - `hook-state.ts`: re-exports. `pretool-read.ts`, `index.ts`: counter calls.
  - `posttool-read.ts`: now only reads stdin, refreshes the lease and allows.
  - `skill-completion.ts`: removed `recordSkillLog`. The killed-run INFO code is now `killed-run-no-log`.
  - Replay scripts: removed `clearPendingLogReads` and its calls. `selftest-timings.json`: removed the deleted test's entry.
- U3 (1bc06b049) plus A (3b0495be1), docs:
  - `invoke-contract.md`: result notice paragraph naming the 4 channels, gate line removed. A sharpened the killed-run sentence: NO_LOG is reported unless a context-delivery or Skill failure is reported first.
  - Gate and state lines removed from `interaction-checkpoints.md`, `state-and-modes.md`, `spec.md`, `architecture.md` and `validation.md`.
  - `halt.md` reworded to "Check the execution logs to see what was created".

## Test corrections by A (Test-Change trailers)
- 2338102b0 `deliverable-notice.test.ts`: expects `passed` and `VERIFICATION_FAILED`. Source: the D2 line format.
- 58d2463d4: pending-log expectations dropped ahead of the gate removal (D8). One trailer per file. Includes deleting `pending-log-read.test.ts` and the fixture recorder cleanup.
- b668b8d6d:
  - `posttool-skill.test.ts`: the fixture skill was renamed `test-pending-log` → `test-completion-log`. Real output (u2-c2-c3) showed the C2/C3 `not.toContain('pending-log')` check matched only the fixture's own name in a handoff-warning line.
  - `engine.test.ts`: the missing-ids case now expects `pending-halt`. A side effect of the fixture id rename to `checkpoint-gate`.
  - `verification-gates.test.ts`: the shared-promotion source check includes `blockedReason`, per D3.
- No reproduction tests were added. No product bugs were found beyond the planned work.

## Plan correction
C4 versus D9: the C4 grep matched the six D9 `delete state.…` lines in `hook-state-core.ts`. These lines retire legacy keys and never read the state. `plan.md` now has `## Implementation notes (2026-10-16)`, which filters exactly those lines out of the C4 proof. D9 is unchanged.

## Proofs on the final head b668b8d6d (base 866a435b4)
| Criterion | Command label | Result | Log |
|---|---|---|---|
| C1 | c1-result-notice | 0, 17 pass | check-c1-result-notice-1792160536571-2411068.log |
| C1, C2, C3 | c1-c3-hook-delivery | 0, 5 pass | check-c1-c3-hook-delivery-1792160537143-2411147.log |
| C1 | c1-background | 0, 24 pass | check-c1-background-1792160539089-2411429.log |
| C4 | c4-no-removed-state (corrected) | 0 | check-c4-no-removed-state-1792160536328-2410846.log |
| C5 | c5-docs-result-notice | 0 | check-c5-docs-result-notice-1792160536426-2410940.log |
| typecheck | typecheck (`bun run hooks:typecheck`) | 0 | check-typecheck-1792160536172-2410480.log |
| C2 regression, whole hook suite | hooks-selftest (`bun run hooks:selftest`) | 0, 3733 pass, 0 fail, wall 31s | check-hooks-selftest-1792160570654-2412309.log |
| checks.cheap | `akrogon verify` | `verify leaf b668b8d6d…: green`, wall 28s | check-cheap-1792160601233-2451688.log |

All logs are under this `implementation/` folder.

Earlier runs: the same proofs were green on the pre-refresh head e3aa0257d (`check-hooks-selftest-1792160505649-2365839.log`: 3720 pass, 0 fail, wall 34s).

Worker logs (on worker heads):
- U1: u1-c1, u1-delivery, u1-neighbours, u1-typecheck.
- U2: u2-typecheck, u2-c2-c3, u2-c4, u2-hooks (`check-u2-hooks-1792160323446-2244778.log`: 3715 pass, 5 fail).
  - Four of those failures were wrong planned expectations, fixed by A in b668b8d6d. The fifth was bun-pin, explained next.
- U3: u3-c5 (`check-u3-c5-1792160074530-2120002.log`).

## bun-runtime-pin note
`bun-runtime-pin.test.ts:47` failed in u2-hooks, in u2-rerun-bunpin and in the lane's `rerun-bunpin` (`check-rerun-bunpin-1792160460532-2363583.log`). The cause was how the test was invoked, not the leaf diff:
- Those runs called the global `bun` (1.4.3, revision c6da4a4d3).
- The repo pins Bun as a devDependency (`node_modules/.bin/bun`, 1.4.3-canary.1+620b50f6a), and the `bun run` scripts resolve that binary.
- Run through `bun run hooks:selftest`, the test passes. The two hooks-selftest logs above have 0 fail.

## Known limitations
- A CLI completion with no dispatch record still has no delivery channel. This is the open limitation from plan.md.
- `pretool-skill.ts` collects line-only notices in a module-level `recordlessNotices` array, not through the AdmissionOutcome returns. Each hook run is its own process, so the array never outlives one call.
- Blocked lines remove the words `complete` and `passed` from the evidence detail. Some details read awkwardly as a result.
- No dedicated `recheck-completion` test exercises the notice. `failure_evidence` text is unchanged, so its readers are unaffected.

## Unverified criteria
None.

## check.fix (2026-10-16)
Input: the `Handed to A` list from the newest review-B.md entry (check.repair). B had already repaired B-F1, B-F2 and A-F1.

Bases and heads:
- Prior reviewed: base 866a435b4, head b668b8d6d.
- B's repaired head: 160cf8ea8.
- Opening refresh: base 866a435b4 → 4e003b6752707a5c39257df6d6382316bf2a2e5e, head 160cf8ea8 → 78ae65af0. Clean rebase, no conflicts.
- Repair commit: 38985e4ad.
- Closing refresh: already up to date.
- Handed-off: base 4e003b675, head 38985e4ad26ea9d38d1ce58960d946a208e66f69.

Repair: one commit, 38985e4ad, `test(outcome-delivery): read hook diagnostics from stderr and parse whole stdout as the result JSON`. It carries one Test-Change trailer per file, nine in total. Source for all: B-F1 moved `emit` and the direct diagnostics to stderr, following the Claude Code hook JSON-output contract.
- `posttool-skill.test.ts`: `deliveredContext` now parses the whole stdout as one JSON object and asserts the event name. The killed-run, async and step-commit diagnostic checks read stderr.
- `step-commit.test.ts`, `step-commit-baseline.test.ts`: the capture helper spies on `console.error` and is renamed `captureStderr`.
- `frontmatter-fence-closure.test.ts`, `paths.test.ts`: the warning capture spies on `console.error`.
- `subagent-stop-completion.test.ts`, `effort-evidence-reconcile.test.ts`: the diagnostic line is read from stderr.
- `registry-path-normalization.test.ts`: both probes return stderr, so warning presence and absence checks read the diagnostic channel.
- `pretool-bash-lease.test.ts`: the WARN is read from stderr. `stderr === ''` becomes "no `[BLOCK]` on stderr". The no-permissionDecision check on stdout is kept.
- No behavior or warning-count assertion was removed.

Proof:
| Check | Head | Result | Log |
|---|---|---|---|
| Whole suite before the correction (`bun run hooks:selftest`) | 78ae65af0 | 1, 3713 pass, 22 fail, wall 34s | `check-fix-hooks-before-1792161334964-2759324.log` |
| Whole suite after the correction | working tree, identical to 38985e4ad | 0, 3735 pass, 0 fail, wall 21s | `check-fix-hooks-after-1792161421779-2803036.log` |
| typecheck | 38985e4ad | 0 | `check-typecheck-1792161439325-2843035.log` |
| C4 | 38985e4ad | 0 | `check-c4-no-removed-state-1792161439492-2843182.log` |
| C5 | 38985e4ad | 0 | `check-c5-docs-result-notice-1792161439590-2843285.log` |
| C1 | 38985e4ad | 0, 17 pass | `check-c1-result-notice-1792161439739-2843408.log` |
| C1, C2, C3 | 38985e4ad | 0, 6 pass | `check-c1-c3-hook-delivery-1792161440327-2843492.log` |
| C1 background | 38985e4ad | 0, 44 pass | `check-c1-background-1792161442237-2843791.log` |
| `akrogon verify` | 38985e4ad | `verify leaf 38985e4ad…: green`, wall 27s | `check-cheap-1792161472200-2844895.log` |

Notes on the proof commands:
- The C1, C2, C3 filter also matches B's mixed-stdout reproduction, which is why it shows 6 cases.
- The background command adds `dispatch-outcome.test.ts`, which holds B's F2 reproduction.
