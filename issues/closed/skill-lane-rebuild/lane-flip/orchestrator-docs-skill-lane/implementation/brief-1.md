# Unit 1: invoke-contract.md + orchestrator.md

## 1. Goal

Rewrite the two core docs for the Skill lane (plan D1, D2). Work in the worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/orchestrator-docs-skill-lane`.

## 2. Acceptance criteria

1. `grep -n 'Agent tool\|subagent_type\|\.libraries\.md\|SubagentStart\|spawn ledger\|Harness Probe\|#17283\|#39814\|disable-model-invocation\|SPAWN OVERRIDE\|SPAWN GRANT\|spawn-gate\|library-injection' .claude/workflow/orchestrator/invoke-contract.md .claude/workflow/orchestrator.md` returns nothing.
2. `invoke-contract.md` Step 6 states: invoke with the Skill tool, argument is the handoff path; a `lane: script` skill is run by the orchestrator as two Bash calls (run the script, read the log).
3. `orchestrator.md` Runtime Model describes: handoff JSON → `Skill` invocation → pretool-skill validation + declared-output window → forked skill with `!`-line injected context → posttool-skill log/checkpoint/phase-advance → orchestrator reads log and verifies.
4. No `subroutines`/`--subroutines`/`handoff.subroutines` instructions remain in either file (route-based dispatch only); `deliverable_path` does not appear (only `deliverable_dir`).

## 3. Read-first list

- `issues/open/skill-lane-rebuild/lane-flip/orchestrator-docs-skill-lane/plan.md` (registered checkout) — D1, D2, interfaces, L1–L6.
- `.claude/hooks/pretool/pretool-skill.ts`, `posttool/posttool-skill.ts` — the live lane.
- `.claude/hooks/infrastructure/enforcement/engine.ts` `RULE_PRIORITIES` + `rules/*.ts` `appliesTo.tools` — Skill-applicable rules: pending-log-read, checkpoint-gate, pending-halt, user-phase-gate, verification-gate-failure, handoff-schema, phase-sequence, manifest-enforcement, context-embed, parallel-execution.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` — `Skill` → `skill`/`args`→`handoffPath`.
- `.claude/skills/_shared/scripts/inject-context.ts` — route resolution and printed sections.
- `.claude/skills/admin-project-status/SKILL.md` — script-lane example.
- `.claude/skills/write-content/SKILL.md` — fork-lane example (`context: fork`, `allowed-tools`, `!` lines).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

`.claude/workflow/orchestrator/invoke-contract.md`: rewrite the intro (Skill lane is canonical; drop rename-history/`#17283` paragraphs); keep Steps 0–3 (phase reset, revision scope, choose skill, resolve inputs, verify on disk) and the workspace launch gate; delete Step 4 spawn-authority classification and replace with a short "Skill-lane gates" paragraph naming the Skill-applicable rules and the remaining user controls (A/Approve, RESUME, CHECKPOINT OVERRIDE: SKIP, PARALLEL OVERRIDE: ALLOW_SEQUENTIAL); Step 5 keeps handoff writing minus `subroutines`/`--subroutines`/`libraries` prose (the resolver rejects `--subroutines`; the handoff carries id, blueprint, phase, objective, inputs, verified_inputs, outputs); Step 6 = the Skill invocation + script-lane rule + declared-output window + DONE/Log return format; delete Harness Probe Protocol; rewrite Unit-Execution Skill Spawning to route-based dispatch (phase `route:` names the route; batch handoffs carry `work.items` and batch inputs); keep Steps 7–8; update Enforcement Summary and Related Runbooks.

`.claude/workflow/orchestrator.md`: rewrite Runtime Model paragraph, flow diagram, and numbered steps for the Skill lane; delete the `disable-model-invocation` paragraph; update "canonical spawn lane" mentions to the Skill lane; keep Skill-Category Mapping, Core Responsibilities, Browser Access, Runbook Trigger Map (update wording where it names Agent-lane mechanics), Modes, Mandatory Skill Delegation, Commands, Reference Files.

Interfaces: `Skill` tool `args` = handoff path (marker-rooted `/.spec/...` or repo-relative). `inject-context.ts <skill> <handoff-path> [route-name]` prints principles/quickref/contracts/libraries/subroutine docs into the fork. `posttool-skill` sets `pending_log_read` from `outputs.log_path`, runs `verification-gates.json` blocking gates, sets `checkpoint_gate` on `checkpoint: true`, auto-advances non-parallelizable phases, emits `parallel-worker-done` for parallelizable phases (orchestrator advances when no pending units), sets `pending_halt` on HALT output.

## 5. Do-not, reasons and exceptions

- Do not edit any file other than the two named docs — owned surface; exception: revised brief from B.
- Do not document PROCEED/SPAWN OVERRIDE/SPAWN GRANT/disable-model-invocation as live mechanisms — Agent-lane only.
- Do not claim `parallel_max` means batch size — it is concurrency only.
- Do not describe `user_confirmation.proceed` as authority — compatibility metadata only.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B authorizing that change.

## 6. Ordered steps

1. Rewrite `invoke-contract.md` (criteria 2, 4).
2. Rewrite `orchestrator.md` Runtime Model + flow + trigger map (criterion 3).
3. Run the greps (criteria 1, 4) and the changed-test command.

Advisory size: 2 files, under 25 turns.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/orchestrator-docs-skill-lane
AKROGON_BASE=5627bf042482a42b976dfb16f2b64bd348b8754f bash -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
grep -n 'Agent tool\|subagent_type\|\.libraries\.md\|SubagentStart\|spawn ledger\|Harness Probe\|#17283\|#39814\|disable-model-invocation\|SPAWN OVERRIDE\|SPAWN GRANT\|spawn-gate\|library-injection' .claude/workflow/orchestrator/invoke-contract.md .claude/workflow/orchestrator.md
grep -n 'subroutines\|deliverable_path' .claude/workflow/orchestrator/invoke-contract.md .claude/workflow/orchestrator.md
```

## 8. Done-when, evidence and report

Criteria 1–4 pass with pasted grep output and the changed-test command result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
