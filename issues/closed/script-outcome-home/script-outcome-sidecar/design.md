# Design: script-outcome-sidecar

## Binding decisions, verbatim

### Script outcome vs agent log edits (#877) (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-content-lane/forks/script-outcome-home.md)

Question:

1. Where should a script's own outcome (result, coverage) live so that agent edits cannot change it?
   - 1a (recommended) `writeLogFacts` writes the facts to a sidecar beside the log that the agent contract never names; `readLogFacts` reads the sidecar when it exists; the repair lane and the completion hook read through `readLogFacts`; verify-network moves onto `writeLogFacts`, deleting its hand-written YAML. No new hook.
   - 1b The repair lane drops its log read and trusts the bound envelope; verify-network stops writing log facts and the agent owns the log.
   - 1c Tolerate edits in the repair lane, or forbid edits by rule or hook.

Taken:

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

Signposts carried (A's picks under full autopilot, /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-content-lane/forks/signposts.md `## Taken`): 1a one home per fact, one executable contract every side imports, a test only as a done-criterion's proof, new walks only with no migration code; 3a fix the earliest point and delete what it makes redundant; 4a fix once at the shared layer; 5a a fact a script computes lives where only the script writes it; 6a deterministic test at the real boundary over fixtures and recorded output. Operator words 2026-11-25: "Most elegant simple solutions always lean towards reducing the redundancy by removing redundant code and testing that everything works after. Only if new functionality is absolutely needed, add on to it. Stick to the core principles. Simplicity, clarity, elegance. Function over form. No flaky tests."

Standing design: /home/ivan/.akrogon/releases/4325f9ce566c5d8588f84b7a214422e1dffe62a0/skills/chart-issues/assets/standing-design.md. Here: no live or paid call; fixture handoffs, envelopes and logs drive the real repair lane, completion hook and pretool hooks; the halt-on-residue guard for agent-authored gates is a past regression and its tests stay; no new test machinery.

## Leaf architecture

Owned surfaces:
- `.claude/hooks/infrastructure/log-facts.ts`: `writeLogFacts` takes the handoff id from its caller and writes facts to the sidecar (path rule chosen by the plan, derived from the log path) plus the body to the log; `readLogFacts` prefers the sidecar and checks its handoff id; `LogFactsContext` and `contextFromHandoff` carry the handoff id; `renderLogFactsContract` stops inviting residue in script-owned logs.
- `.claude/hooks/posttool/skill-completion.ts` `completeDispatchResult`: reads through `readLogFacts` with the dispatch's id; `isStaleLog` also checks the sidecar's mtime against the dispatch's open time.
- `.claude/skills/_shared/scripts/batch-lane.ts` `repair`: reads the gate outcome through `readLogFacts`; skips `matchHaltSignal` on the body when a sidecar exists.
- `.claude/hooks/validation/validate-log-route.ts` `validateLogRoute`: skips body facts parsing when a valid sidecar exists for the path.
- `.claude/hooks/pretool/pretool-skill.ts`: DONE check through `readLogFacts`.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`: log write through `writeLogFacts`, `facts.halt` set on a halt verdict; hand-written YAML deleted.
- Other `writeLogFacts` callers pass the handoff id: `dev-cf-domain-purchase/scripts/check-domains.ts`, `purchase-domains.ts`, `domain-ready.ts`; `dev-cf-pages-deploy/scripts/deploy-core.ts`, `run-network.ts`; `dev-cf-workers-deploy/scripts/deploy-core.ts`; `dev-cf-workers-setup/scripts/setup-core.ts`; `test-audit-satellite-network/scripts/prepare-rendered-review.ts`, `verify-rendered-review.ts`. Their tests that call `parseLogFacts` on log bytes (`dev-cf-domain-purchase/test/purchase-domains.test.ts`, `domain-ready.test.ts`, `test-audit-satellite-network/test/run-fixtures.ts`) read through `readLogFacts`.
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md`: ownership text.

Consumers to inventory (Open for the plan): direct `parseLogFacts` readers `_shared/scripts/unit-outcomes.ts`, `write-review-copy/scripts/seal-copy-review.ts`, `workflow/scripts/run-residue-triage-proof.ts`, `run-log-facts-proof.ts`, `run-unit-outcome-proof.ts`, and `hooks/infrastructure/deliverable-verification.ts` (via `readLogFacts`): each that can read a script-written log moves to `readLogFacts`; each that only reads agent logs stays and the plan says why.

Exclusions: no write-block hook on the sidecar (A's pick, signpost 4a); the residue YAML parser accepting prose (C Q4) stays off route; no migration of existing logs (new walks only). File overlap: `batch-lane.ts` with issues/open/one-home-copies/specs-hold-no-copies; `skill-completion.ts` and `pretool-skill.ts` with per-batch-scratch (merge order only).
