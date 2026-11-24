# step-outcome final-shape check, slot B

Checked at HEAD on 2026-11-23. Paths are under `.claude/`. Problems only.

## Q1

- P1 (part 1), coverage unstated. A halt must write `coverage: complete`: `log-facts.ts:162-163` rejects residue with any result but `PARTIAL`, and `writeLogFacts` throws on an invalid log. Fix: state the value, and that a failed log write never replaces the halt's own message and exit.
- P2 (part 1), "every exit" is unbuildable before the handoff is read (`INVALID_GATE_HANDOFF`, `INVALID_PREP_HANDOFF`): no log path exists yet. Fix: "every exit after the handoff is read".
- P3 (part 2), pitfall left open. `subagentstop-skill.ts:84` calls `recordAgentStop` before the dispatch is resolved at `:90`. A refused stop would leave a `terminal` stop event on the ledger while the worker keeps running. A parent's stop then judges that child terminal (`hook-state-tracking.ts:1925-1931`). Fix: pre-judge with the pure `evaluateAgentStop` (`:1949`), refuse before `recordAgentStop`, and write no stop event for a refused stop.
- P4 (part 2 with Q4), the once-rule drops an obligation when a stop lacks its log and has a running shell. Fix: one refusal names every unmet obligation.
- P5 (part 3), two readers missing. `workflow/scripts/advance-phase.ts:594` (`isKilledRecord`, `startsWith('killed run:')`) and `workflow/scripts/stop-excluded-worker.ts:251` (`/taskstop|killed run/i`). Fix: add both to the list.

## Q2

- P6, contradicts HEAD. "Per-site `design` findings always write `design-review-request.json`" skips the allowance: `verify-rendered-review.ts:798-806` writes a blocked row when `repairs_used` has reached it. Fix: "route as today: a request, or a blocked row when the allowance is spent".

## Q3

No problem.

## Q4

- P7, "id and command" is not in hand. The payload carries `id`, `type`, `status` and `description` (`tests/fixtures/fork-terminal-stop/events-p6.jsonl`), and `backgroundTasksOf` drops `description` (`subagentstop-skill.ts:38-49`). Fix: say "id and description" and keep that field.
- P8, probe dropped. If a forked worker's tool list cannot stop a shell, the refusal only spends a turn. Fix: add C's probe to the same block probe.

## Q5

- P9 (part 1), the fallback root is too broad. The only root the blueprint holds is `artifact_root: seo/` (`workspaces/seo/blueprints/satellite-network-v2.md:8`). `bindings` holds names, not paths. A sweep under `seo/` commits other networks' files. Fix: name a new bound-root field as part of the leaf, or sweep nothing when no handoff declares a root. Never fall back to `artifact_root`.
- P10 (part 1), three close sites. `deleteBlueprintPhaseRecords` is called from `posttool-core.ts:497`, `advance-phase.ts:1198` and `hook-state-checkpoint.ts:618`, each inside a state callback that must make no git call. Fix: the function returns the swept roots, and one commit helper runs after the write at all three sites.
- P11 (part 2), redundant. The sweep at every slot close already commits `actor: system` phases, and part 2 also starts per-dispatch commits in 12 system phases across blueprints. Fix: drop part 2.
- P12 (part 3), regression, and a correction to my own notes. Direct-mode dispatches commit per dispatch (`skill-completion.ts:887-889`) and have no slot close. `resolveRetryTransfers` is their only path to commit a failed attempt's pages on a same-handoff retry. Fix: keep `resolveRetryTransfers` and `terminal_snapshot`. Delete only `stageDeletedDispatchFiles` and the root holds.
