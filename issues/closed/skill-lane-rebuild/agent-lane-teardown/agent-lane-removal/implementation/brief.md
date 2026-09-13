# Implementation brief: agent-lane-removal

## 1. Goal

Delete the Agent lane end to end per `../plan.md` decisions D1–D15: hooks, rules, spawn ledger state, SubagentStart wiring, `.libraries.md` sidecar lane, `reentry_reference` park role, cross-skill lane sentence flip, doc prose, test dispositions, checksums, leaf log. Plan is authoritative; this brief only sequences it into three units.

## 2. Acceptance criteria

Same as plan.md Acceptance criteria 1–7 (greps empty, files absent, leaf log complete, merge-recipe ≤ 9, typecheck/selftest/parity/contracts green, scan-skill-shape clean).

## 3. Read-first list

`../plan.md` (authoritative decision list), `../design.md`, `../brief.md` (done-criteria), `learnings/LESSONS.md` active lines, `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Units

- brief-1: code surgery (plan D1–D9 code parts). ~25 files.
- brief-2: test dispositions + scan-skill-shape flip (plan D10 scanner/test, D13). ~26 files.
- brief-3: docs, skills, schema prose, checksums, leaf log (plan D8/D10/D11/D12/D14/D15 doc parts). ~25 files.

## 5. Do-not

- Do not edit `.claude/agents/` (kept per D12), `docs/reference-packs/` (frozen), or `issues/` inside the worktree.
- Do not weaken or delete surviving behavior: pending_halt, parallel_override, checkpoint, compact-boundary, task-notification handlers stay.
- Mismatch → return evidence to B, do not improvise scope.

## 6. Order

brief-1 → brief-2 → brief-3, sequential in this worktree. B runs the full suite + all blocking checks after brief-3.

## 7. Commands

Changed-test command for every worker:

```text
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

with `AKROGON_BASE=7ea1523ee72e1c01cf3346fb73c6fa7ec8c9f1f4`.

## 8. Done-when

All plan acceptance criteria green; leaf log records dispositions verbatim; committed on the leaf branch; `akrogon phase agent-lane-removal check.review --slot B`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
