# Unit 4: small docs + agent-only sweep + leaf log

## 1. Goal

Update the seven remaining docs for the Skill lane, run the agent-only doc sweep, and write `implementation/leaf-log.md` (plan D6, D7, D8). Doc edits happen in the worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/orchestrator-docs-skill-lane`; the leaf log is written in the registered checkout at `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-lane-rebuild/lane-flip/orchestrator-docs-skill-lane/implementation/leaf-log.md`.

## 2. Acceptance criteria

1. `grep -rn 'Agent tool\|subagent_type\|\.libraries\.md\|SubagentStart\|spawn ledger\|Harness Probe\|#17283' .claude/workflow/` returns nothing (whole tree, all 13 docs done).
2. `interaction-checkpoints.md` names the Skill-lane gate set instead of the spawn-authority classifier; no PROCEED instructions; checkpoint gate, first-item checkpoint, and compliance metrics kept.
3. `mini-blueprint-plan.md` plan YAML drops `subroutines:` (mini-blueprint handoffs always resolve the skill's `default` route — no blueprint phase record exists); `deliverable_path` → `deliverable_dir`; spawn via Skill tool.
4. `delegation.md`, `patterns.md`, `halt.md`, `compact-boundary-resume.md`, `resume-round-trip-example.md` carry no Agent-lane references; `halt.md` re-spawns via the Skill lane with no PROCEED.
5. `implementation/leaf-log.md` records verbatim: the agent-only-docs sweep result (empty = "none"), the `docs:check-merge-recipe-coverage` baseline count (9) and post-change count, and limitations L1–L6 from the plan.

## 3. Read-first list

- `issues/open/skill-lane-rebuild/lane-flip/orchestrator-docs-skill-lane/plan.md` (registered checkout) — D6, D7, D8, L1–L6 verbatim.
- `.claude/hooks/infrastructure/enforcement/engine.ts` `RULE_PRIORITIES` — Skill-applicable rules list for the checkpoint doc.
- `.claude/hooks/userprompt/userprompt-controls.ts` — live user controls (A/Approve, RESUME, CHECKPOINT OVERRIDE: SKIP, PARALLEL OVERRIDE: ALLOW_SEQUENTIAL).
- `issues/open/skill-lane-rebuild/agent-lane-teardown/agent-lane-removal/brief.md` — what the sweep list feeds.
- `learnings/LESSONS.md` — verbatim-recording lesson.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

- `orchestrator/interaction-checkpoints.md`: replace "spawn authorization classifier"/PROCEED language with the Skill-lane gate set (pending-log-read, checkpoint-gate, pending-halt, user-phase-gate, verification-gate-failure, handoff-schema, phase-sequence, manifest-enforcement, context-embed, parallel-execution); pre-phase validation stays (input checklist, blocking on missing/unclear inputs); post-phase checkpoint gate unchanged; "worker spawned through the canonical `Agent` spawn lane" → Skill lane; example flow reworded.
- `orchestrator/delegation.md`: drop the `disable-model-invocation` table row; "canonical `Agent` spawn lane" → Skill lane.
- `orchestrator/mini-blueprint-plan.md`: plan YAML drops `subroutines:`; state that mini-blueprint handoffs resolve the `default` route; `deliverable_path` → `deliverable_dir`; Step 4 spawn via Skill tool (drop "confirm `Agent` is reachable"); subroutine-validation section becomes route/default-route wording.
- `patterns.md`: example spawn prompts use the Skill lane (`Skill` invocation with handoff path argument).
- `orchestrator/halt.md`: re-spawn via Skill lane; remove PROCEED references (the `pending-halt` block message mentions PROCEED — note the halt blocks further Skill calls until resolved; do not document PROCEED as the resolver since nothing consumes it on the Skill lane — describe gathering inputs and re-dispatching; the 30-min TTL gap is limitation L2, recorded in the leaf log).
- `orchestrator/compact-boundary-resume.md`: "Agent dispatch gate" → the dispatch gate on the Skill lane.
- `orchestrator/resume-round-trip-example.md`: "canonical `Agent` spawn lane" → Skill lane.

Sweep (D7): `grep -rln 'Agent tool\|subagent_type\|SubagentStart\|spawn ledger\|Harness Probe' .claude/workflow/ .claude/docs/ .claude/guides/` after edits; judge each hit — a doc whose entire purpose was the Agent lane goes on the deletion list for agent-lane-removal; docs serving the Skill lane after rewrite do not. Expected result: none.

Leaf log (D8): `implementation/leaf-log.md` in the registered checkout leaf dir with: summary, the agent-only-docs list verbatim, baseline coverage count 9 and post-change count (run the command), limitations L1–L6 verbatim from the plan, and the check results.

## 5. Do-not, reasons and exceptions

- Do not edit files outside the seven named docs — owned surface; `input-resolution.md`, `handoff-drafting.md`, `templates/state-template.md`, `docs/*` stay stale (limitation L5).
- Do not delete any doc — deletions belong to agent-lane-removal.
- Do not document PROCEED/SPAWN OVERRIDE/SPAWN GRANT as live controls — Agent-lane only.
- Do not write the leaf log inside the worktree `issues/` — issue artifacts live in the registered checkout only.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B authorizing that change.

## 6. Ordered steps

1. Update the seven docs (criteria 2–4).
2. Run the tree-wide grep (criterion 1) and the sweep (D7).
3. Run `bun run docs:check-merge-recipe-coverage` in the worktree; count `"passed": false` occurrences; record the number.
4. Write `implementation/leaf-log.md` in the registered checkout (criterion 5).
5. Run the changed-test command.

Advisory size: 7 docs + 1 log, under 25 turns.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/orchestrator-docs-skill-lane
AKROGON_BASE=5627bf042482a42b976dfb16f2b64bd348b8754f bash -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
grep -rn 'Agent tool\|subagent_type\|\.libraries\.md\|SubagentStart\|spawn ledger\|Harness Probe\|#17283' .claude/workflow/
bun run docs:check-merge-recipe-coverage 2>&1 | grep -c '"passed": false'
```

## 8. Done-when, evidence and report

Criteria 1–5 pass with pasted grep output, coverage count, and the changed-test command result; the leaf log exists in the registered checkout with the verbatim list and counts.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
