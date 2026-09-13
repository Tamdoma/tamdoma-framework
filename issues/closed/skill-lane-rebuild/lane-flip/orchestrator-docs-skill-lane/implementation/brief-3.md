# Unit 3: parallel.md + batching.md

## 1. Goal

Rewrite `parallel.md` to the batch-model contract and update `batching.md` for the Skill lane (plan D3, D6 partial). Work in the worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/orchestrator-docs-skill-lane`.

## 2. Acceptance criteria

1. `grep -n 'Agent tool\|subagent_type\|\.libraries\.md\|SubagentStart\|spawn ledger\|Harness Probe\|#17283' .claude/workflow/orchestrator/parallel.md .claude/workflow/orchestrator/batching.md` returns nothing.
2. `parallel.md` describes: prep/execution/finalize phases per parallelizable phase; contiguous batches of `units_per_agent_per_round` (8 default, audits 3); `parallel_max` as concurrency only (2 until a recorded probe says otherwise); one dispatch message per round carrying all Skill calls; one status line per completed batch while a queue drains; re-dispatch only for pending units; repair lane (`repair {kind, items}`, `targeted/<kind>.md`, `repairs_with`, `make-repair-handoffs.sh`); `make-batch-handoffs.sh` writes one handoff per contiguous batch; workers never write the manifest, finalize derives status from disk.
3. `parallel.md` contains no `subagent_type`, no `.libraries.md` prompt sentence, no `total_rounds`/`round-robin` state fields, no blueprint `subroutines:` examples (phases name `route:`), no N-agents-for-N-units pattern.
4. `batching.md` keeps the BATCH_CONTINUE/BATCH_COMPLETE/BATCH_FAILED protocol but re-spawns via Skill invocation with a handoff; no Agent-lane references.

## 3. Read-first list

- `issues/open/skill-lane-rebuild/lane-flip/orchestrator-docs-skill-lane/plan.md` (registered checkout) — D3, L4.
- `issues/open/skill-lane-rebuild/batch-model/batch-skills/brief.md` — `<prefix>-<verb>-batch` skills: `context: fork`, `background: true`, `allowed-tools` minimal, two-turn task, no manifest writes, `Route:`/`Turns:` log lines, `parallel_max: 2`, `units_per_agent_per_round` 8 (audits 3).
- `issues/open/skill-lane-rebuild/batch-model/batch-scripts/brief.md` — `make-batch-handoffs.sh`, `make-repair-handoffs.sh`, `sync-manifest.sh <manifest>`, `probe-fork-concurrency.sh` signatures.
- `issues/open/skill-lane-rebuild/batch-model/blueprint-phase-split/brief.md` — `<phase>-prep`/`<phase>`/`<phase>-finalize` triple, `repairs_with`, `route:` on phases.
- `issues/open/skill-lane-rebuild/batch-model/run-trace-and-advance/brief.md` — one status line per completed batch; phase advance after DONE log.
- `.claude/hooks/validation/validate-parallel-execution.ts` — unit-evidence signals, mandate, `options.parallel_override`.
- `.claude/skills/write-content/SKILL.md` — live `unit_execution`/`parallel_max` example.
- `.claude/workflow/phase-decomposition-rules.md` — SPLIT-01.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

`.claude/workflow/orchestrator/parallel.md`: full rewrite around the batch model. Keep: scope/trigger (`work.items.length >= 3` or `parallelizable: true`), the mandate carve-out (four unit-evidence signals, `options.parallel_override` with `reason`/`authorized_by`/`applies_to_round`), `parallel-with` cohort semantics (reworded: phases name `route:`, not `subroutines:`), multi-skill sequential patterns, step-level parallelism convention (Skill-lane wording). Replace: all spawn templates (Skill invocation, no `subagent_type`, no `.libraries.md` sentence), the bounded-batching section (new prep/execution/finalize contract), state examples (drop `total_rounds`/`round-robin`; `parallel_execution` block tracks `current_round` and per-batch status), checkpoint formats (keep, reworded), the onboarding checklist (repoint at batch skills + phase split + `route:`), phase-decomposition section (SPLIT-01 applied to every parallelizable phase in all six blueprints plus `global/_template`). Document the scripts as the fixed contract: `make-batch-handoffs.sh <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>`, `make-repair-handoffs.sh <repairs> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>`, `sync-manifest.sh <manifest>`, `probe-fork-concurrency.sh` (result line `fork-concurrency <date> <version> flat=<n> nested=<n>` appended to `learnings/LESSONS.md`).

`.claude/workflow/orchestrator/batching.md`: keep the emergency-fallback framing and the BATCH_* protocol; replace "sub-agent"/"agent" wording with skill worker; the continuation spawn becomes a Skill invocation with a handoff carrying the batch-continuation context; drop the token-budget table's "Agent + Skill definitions" row wording (keep the budget concept).

## 5. Do-not, reasons and exceptions

- Do not document `parallel_max` as batch size — concurrency only; `units_per_agent_per_round` is the batch size.
- Do not keep `subroutines:` in blueprint phase examples — phases name `route:`.
- Do not describe batch scripts as existing on disk — they are the fixed contract ahead of the batch-model leaves (limitation L4); phrase as contract, not "run this now".
- Do not edit `phase-decomposition-rules.md` — not in the owned list.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B authorizing that change.

## 6. Ordered steps

1. Rewrite `parallel.md` (criteria 2, 3).
2. Update `batching.md` (criterion 4).
3. Run the greps and the changed-test command.

Advisory size: 2 files, under 25 turns.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/orchestrator-docs-skill-lane
AKROGON_BASE=5627bf042482a42b976dfb16f2b64bd348b8754f bash -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
grep -n 'Agent tool\|subagent_type\|\.libraries\.md\|SubagentStart\|spawn ledger\|Harness Probe\|#17283\|total_rounds\|round-robin\|subroutines:' .claude/workflow/orchestrator/parallel.md .claude/workflow/orchestrator/batching.md
grep -n 'prep\|execution\|finalize\|units_per_agent_per_round\|parallel_max\|dispatch message\|status line\|repair' .claude/workflow/orchestrator/parallel.md
```

## 8. Done-when, evidence and report

Criteria 1–4 pass with pasted grep output and the changed-test command result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
