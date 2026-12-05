# Review B — deferral-unit-supersede

Date: 2026-12-03. Phase: check.review. Verdict: **ready**.

Base: `8db219ee4b6b06c4abc6b573b2a798843cde317f`.
Reviewed head: `126cf6472368c7c5df61c38ebf89bf26ae1f2e5b`.

## Findings

No Fixes, Nits or operator actions. Reviewed the whole four-file diff against the brief, design, plan and implementation report without reading the peer review.

The extracted replacement predicate retains the existing complete/current outcome and winning-attempt membership checks. Deferrals additionally require their own recorded opening time, nonempty handoff units and a manifest. Candidates come from live dispatch records of the matching blueprint and phase, must name the same worker skill, open strictly later and complete clear. The deferred attempt cannot prove itself. The added nonempty guard does not change the old proof caller: `recordExcusedByProof` already rejects empty unit lists before calling `unitsProvenComplete`.

The close sweep reuses blueprint/phase attribution and slot retention. Only the checked CLI close opts in. Both hook callers omit the option, preserving the design's explicit limitation for unproven deferrals during automatic advancement. Final-phase records remain for the existing receipt/entry sweep as designed. Missing handoff files retain their prior skip behavior.

## Verification

Read the kept evidence through `akrogon log` using the absolute leaf paths. Relative `implementation/...` paths initially failed to resolve from the worktree, then resolved with the authoritative leaf prefix.

| Evidence under implementation/ | Result |
| --- | --- |
| `check-deferral-criteria-proof-1796295115363-446704.log` | All eight cases pass, covering all four brief criteria. |
| `check-replays-full-1796295195489-489654.log` | 64 pass, 0 fail, including all new cases and existing deferral/replay behavior. |
| `check-decisions-rerun-1796295374671-591650.log` | 140 pass, 0 fail after the fixture correction. |
| `check-deferral-c1-red-1796294351005-341300.log` | Real close refuses after a covering rewrite on the base, demonstrating the original bug. |
| `check-deferral-c4-nosweep-red-1796294615555-362711.log` | Close advances but the unswept entry fails the state assertion. |
| `check-deferral-c3e-red-1796294581431-361609.log` | Treating absent opening time as zero incorrectly allows close and fails the negative case. |
| `check-cheap-1796295645059-633768.log` | Configured cheap check completes green, including hooks typecheck. |

The authoritative `issues/verify-runs.jsonl` receipt `c8daeb9b-8a95-491c-97c7-faaba6e4f563` records setup 0 and cheap 0 at the reviewed head, scope leaf, with the reviewed base. No known-red exception is used. Worktree is clean and `git diff --check` passes.

The report's focused pattern `deferral-unit-supersede` selects the eight planned cases despite their more specific final names. The subsequent unfiltered full-file run also includes every case selected by the plan's broader `deferral` pattern. No planned case or runner configuration was disabled. The criterion tests/helpers are unchanged from the planning commit. The later fixture-only change is in a separate test file and cannot affect their recorded results. The changed decisions fixture has its own later green run. Existing green evidence suffices, so no rerun or paid/live operation was launched in review.

## Test-Change trailers

- `ae0a0f1dc4009edd5cb26a0084f056133a586af1`: `Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts plan.synthesis: adds the eight deferral-unit-supersede close cases (one/split rewrite clears, five blocking negatives, the sweep and next-walk close), no existing expectation changed`. Valid: additions implement brief criteria 1–4 and retain existing expectations.
- `126cf6472368c7c5df61c38ebf89bf26ae1f2e5b`: `Test-Change: .claude/hooks/tests/phase-advance-decisions.test.ts brief criterion 3: the seeded deferral pointed at a clean record's handoff with an earlier opened_at — the legitimate supersede shape that must advance — so the fixture is corrected to the production shape (deferral opened_at copied from its own blocked dispatch), no expectation weakened`. Valid: `skill-completion.ts` copies `dispatch.opened_at` when writing the deferral. Both refusal/drained assertions remain. The corrected fixture tests self-proof refusal while C1/C2 test legitimate later rewrites.

Both changed existing test paths match the installed `src/test-files.ts` rule and have their trailers in the final trailer block. No tests, fixtures or recorded outputs were removed.

## Documentation and scope

Opened `docs/reference-index.md`, the hook/workflow area entry points, `.claude/docs/phase-lifecycle.md` and the close contract in `.claude/workflow/orchestrator/parallel.md`. The latter already requires failed records to be excused by acceptance or proof. No documented close contract needs correction. No AREA.md or lesson file changed in this diff. No reusable Nit remains to record.
