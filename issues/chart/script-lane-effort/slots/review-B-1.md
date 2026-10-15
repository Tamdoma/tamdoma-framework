# Direct review B — fork-only-effort-pin

Verdict: **ready**

Base: `28d1f011c533ef9cd30bf86c6ecb561652dc11db`
Reviewed head: `2be7b5245a75df63b6a174f0fbab350c3528d2da`
Worktree: `/home/ivan/.akrogon/worktrees/framework/fork-only-effort-pin`
Review date: 2026-10-15

## Findings

No Fixes or Nits.

Reviewed all 13 changed files against `forks/guard-predicate.md` Taken and `direct/plan.md` criteria 1–5. The chart has no separate draft brief/design files. Its direct plan explicitly identifies the Taken as its contract, which I used with `direct/report.md`.

The shared pin reader now rejects non-fork pins for every caller. Admission distinguishes readable inline frontmatter from unreadable frontmatter and forces the existing pin requirement for slot handoffs. A null inline pin returns before pin-specific override, cap and model checks, while host-version and ordinary enforcement remain outside that early return. The existing posttool fallback therefore ignores stray inline effort without changing stored launch-time expected pins. I traced the getter's admission, completion, handoff-validation and verification-gate callers.

The tests exercise the real hook boundary for the shipped inline skill, the same skill changed to an unpinned fork, an inline worker behind a slot, and stray inline effort. The existing fork guard cases remain applicable after the fixture frontmatter correction. The posttool regression checks both absence of pending completion and absence of effort failure.

The unchanged documented slot/model/effort matching rule in `.claude/workflow/effort-pins/dev-extract-batch.md:7-10` remains true. No documented behavior outside the chart's intended correction changed. No AREA.md changed.

## Verification evidence

- Confirmed the worktree HEAD equals the requested reviewed head and the worktree is clean.
- Inspected the implementation report's current-head evidence: 384 targeted tests passed, zero failed, across 19 files; `bun run hooks:typecheck` passed.
- The tests-first commit `05bc34bf83c50525a9a7777b81cedbf67abef6f2` precedes the product fix. The report records four regressions red against base code and green at reviewed head, plus a deliberate slot-predicate break making its regression red. No later test/helper change appears after the recorded green head.
- The report records the cheap check failing for missing `AKROGON_BASE`, then passing with the supplied base. This is not a full verification receipt. The plan schedules `akrogon verify --holder <chart>/direct`, including the full hook selftest, at landing after rebase. That remains outstanding and must pass there.
- I did not rerun already-green suites or run a live model session. The code and existing proof supplied no unresolved concern requiring either. Unreadable-frontmatter behavior is directly supported by the reader's null result and `!isInlineSkill` requirement; its lack of a dedicated case is not a blocking finding.

## Test-Change trailers

All trailers occur on `05bc34bf83c50525a9a7777b81cedbf67abef6f2`. Paths below are under `.claude/hooks/tests/`:

| Changed test | Trailer source/reason reviewed | Judgment |
| --- | --- | --- |
| `checkpoint-skip.test.ts` | Taken Q2 and contracts-verify's rejection of effort without fork; pinned fixture gains fork context | Accepted |
| `effort-failures.test.ts` | Same source; pinned fixtures gain fork context | Accepted |
| `foundation-split-acceptance.test.ts` | Same source; pinned fixture gains fork context | Accepted |
| `phase-advance-replays.test.ts` | Same source; three pinned fixtures gain fork context | Accepted |
| `session-lease-replay.test.ts` | Same source; pinned fixture gains fork context | Accepted |
| `subagent-stop-completion.test.ts` | Same source; two pinned fixtures gain fork context | Accepted |
| `subagent-stop-handler.test.ts` | Same source; three pinned fixtures gain fork context | Accepted |
| `posttool-skill.test.ts` | Same fixture correction plus criterion 4's stray-inline completion case | Accepted |
| `pretool-skill.test.ts` | Same fixture correction plus criteria 1–4's admission cases | Accepted |
| `effort-guard.test.ts` | Existing cases retain required-pin meaning; new null optional-pin case covers criteria 1 and 4 | Accepted |

The fixture changes align synthetic pinned skills with the real shipped fork contract. They do not delete assertions or weaken the original guarded behaviors. No test-change trailer is missing for a changed test file.

Last operation: direct implementation review completed, ready.
Next: chart door landing and planned verification. No phase command or commit performed.
