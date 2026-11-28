# Script outcome vs agent log edits (#877)

## Question

1. Where should a script's own outcome (result, coverage) live so that agent edits cannot change it?
   - 1a (recommended) `writeLogFacts` writes the facts to a sidecar beside the log that the agent contract never names; `readLogFacts` reads the sidecar when it exists; the repair lane and the completion hook read through `readLogFacts`; verify-network moves onto `writeLogFacts`, deleting its hand-written YAML. No new hook.
   - 1b The repair lane drops its log read and trusts the bound envelope; verify-network stops writing log facts and the agent owns the log.
   - 1c Tolerate edits in the repair lane, or forbid edits by rule or hook.

### Carries

- Signposts: 1a, 3a, 4a, 5a, 6a as in forks/required-facts-landable.md `### Carries`; 4a also keeps hooks for hard safety only.
- Operator words 2026-11-25 as there.
- Related: issues/open/one-home-copies/specs-hold-no-copies edits `batch-lane.ts` (file overlap only).

## Findings

Map and rebuttal sources as in forks/required-facts-landable.md. Main bc8ea67550, 2026-11-25.

Research (tier better-than-training, inspected code this repository, 2026-11-25):
- `verify-network.ts` hand-writes the log frontmatter (`result: DONE|FAILED`, `coverage: complete`); on halt it removes findings.json and repairs.json (A,B,C).
- `gate-repairs.ts emitRepairs` prints `HALT_NOOP` and writes no envelope on halt (A,C).
- `batch-lane.ts repair` checks `gate_handoff_id`, then reads the gate log with `matchHaltSignal` and `parseLogFacts`, refusing `FAILED` or residue as `GATE_LOG_HALTED` (A,B,C).
- `skill-completion.ts completeDispatchResult` reads `outputs.log_path` via `readLogFacts` and blocks on `LOG_RESIDUE`/`LOG_FACTS_UNRESOLVED`, which blocks `advance-phase.ts checkGateRule` (B rebuttal). So 1b leaves phase close broken.
- `test-verify` and `test-audit-design-impeccable` are agent-authored `repairs_with` gates guarded by `GATE_LOG_HALTED` (`gate-repairs-adapter.test.ts`) (B rebuttal). 1b drops that guard.
- `writeLogFacts` (`hooks/infrastructure/log-facts.ts`) is the one writer of the facts format, used by dev-cf-domain-purchase, deploy and rendered-review scripts (A,B); C conceded its earlier "only writer" claim (C rebuttal R1).
- Direct `parseLogFacts` readers besides `readLogFacts`: `batch-lane.ts`, `unit-outcomes.ts`, `seal-copy-review.ts`, `validate-log-route.ts`, three proof scripts in `workflow/scripts/` (A, grep 2026-11-25).
- `resolve-gate.ts` only reads `envelope.gate_handoff_id` (B rebuttal correction).
- The injected `## Log facts` contract invites residue while the script also writes: two writers on one file (B).
- Open, recorded only: whether the residue YAML parser should accept prose (C Q4).

## Taken

A's pick under full autopilot, not operator words: 1a, without B's write-block hook.

- Reason: an outcome the script computes lives where only the script writes it, and every reader reads only that (signpost 5a); the change sits once in the shared log-facts layer that every script writer and both readers already use (4a), and it deletes verify-network's hand-written YAML. Rejected: 1b, phase close still blocks on the agent's residue and agent-authored gates lose their halt guard; 1c, tolerating edits keeps two writers, and a guard hook is not hard safety (4a).
- Standing dissent (C, rebuttal R1): the sidecar is a third home beside findings.json `verdict` and the envelope, and changing `writeLogFacts` touches deploy-lane logs nobody reported. A's answer: findings.json is deleted on halt and absent for non-gate scripts, so neither is a dispatch outcome home; deploy lanes gain the same protection with no change to their callers.

Binding mechanisms carried into the leaf:
- The facts live only in the sidecar for script-written logs; the log keeps the free body, so no fact has two copies.
- `readLogFacts` is the one reader entry; `batch-lane.ts repair` and every direct `parseLogFacts` reader of a script-written log read through it (plan inventories each).
- The sidecar carries the run's handoff id and readers refuse a sidecar whose id differs from the dispatch's, so a stale sidecar from an earlier attempt refuses.
- verify.md says the script owns the outcome and the agent's notes go in the log body.

Correction 2026-11-25 (A's, after slots/final-shape-B.md D1 and D2; slots/final-shape-C.md agrees with 1a):
- `validate-log-route.ts validateLogRoute` does not parse facts from a log body when a valid script sidecar exists for that log path, so agent notes in the body are not blocked.
- `pretool-skill.ts` reads the already-DONE status through `readLogFacts`, not raw `extractFrontmatter`, so the duplicate-dispatch guard keeps working for script logs.
- `writeLogFacts` takes the handoff id from its caller (script callers hold the handoff), and `LogFactsContext`/`contextFromHandoff` carry it, so the stamp and the mismatch check work in fixture and CLI runs.
- `batch-lane.ts repair` skips `matchHaltSignal` on the log body when a script sidecar exists; the sidecar outcome decides.

Correction 2026-11-25 (A's, after slots/leaves-review-B.md R1 to R3-sidecar): every `writeLogFacts` caller passes its handoff id and their tests read facts through `readLogFacts`; `skill-completion.ts isStaleLog` also checks the sidecar's mtime against the dispatch's open time, so a same-handoff retry cannot pass off an old sidecar; verify-network passes the halt code as `facts.halt` on a halt verdict.
