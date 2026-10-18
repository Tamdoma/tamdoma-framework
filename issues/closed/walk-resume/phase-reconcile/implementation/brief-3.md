# Worker brief U3 — Resume guidance docs

Worktree: `/home/ivan/.akrogon/worktrees/framework/phase-reconcile-u3` (detached at leaf HEAD `bb5e674fb`).

## 1. Goal

Plan decision D10: point the orchestrator's resume guidance at `bun .claude/workflow/scripts/reconcile-phase.ts` so a stale or unentered tuple discovered at resume has a named repair. Supports brief criteria 1 and 7 (discoverability only — no code).

## 2. Acceptance criteria

1. `.claude/workflow/orchestrator/startup.md` Resume Gate step 4 (`Verify:`) gains a check that a finite `phase_entered_at` is present.
2. Resume Gate step 6 ("If state and blueprint disagree, repair `state.md` before spawning anything") names `bun .claude/workflow/scripts/reconcile-phase.ts` as the repair for a stale index or missing entry time, keeping the hand-edit prohibition implied.
3. `.claude/workflow/orchestrator/invoke-contract.md` line ~182 ("never edit `current_phase_index`, `phase`, `phase_entered_at`, `blueprint`, or `blueprint_bindings` by hand") names `reconcile-phase.ts` alongside `advance-phase.ts` and `enter-blueprint.ts` as the checked writers that move those fields.

## 3. Read-first list

- `.claude/workflow/orchestrator/startup.md` — Resume Gate section (~:131-149) and related Session Resume Protocol.
- `.claude/workflow/orchestrator/invoke-contract.md` — the final paragraph (~:182) and the advance-phase mentions (~:27, :127) for style.
- `~/.pi/agent/skills/implement-issue/ponytail.md` — smallest edit that conveys it.

## 4. Change list and interfaces

Owns: `.claude/workflow/orchestrator/startup.md`, `.claude/workflow/orchestrator/invoke-contract.md`. Prose only. Match existing formatting (imperative numbered steps, `/.spec/...` and `bun .claude/...` literals as-is).

The operation it names: `bun .claude/workflow/scripts/reconcile-phase.ts` — no arguments; resolves the saved `phase` in the effective blueprint sequence, fixes `current_phase_index`, writes a fresh `phase_entered_at` when missing (records kept, old evidence does not count), remaps the live checkpoint gate and cohort tracker, arms a missing manual checkpoint gate, refuses a name absent or duplicated. Prints `reconcile-phase: refused: <reason>` on refusal. Keep doc wording to one or two lines per file — the script's own usage is the contract.

Prerequisite: U1 (the script exists). Shared test resource: none. Depends on: U1.

## 5. Do-not, reasons and exceptions

- No code, no test edits. Exception: none.
- No new runbook section, no duplicated contract prose — one or two lines each site. Exception: none (docs are already complete elsewhere).
- Do not document behaviors not in section 4's interface line (e.g. no `--at` flag). Exception: none.
- Restated: minimal authoritative pointers only; conflicts return to A as mismatch, resolved only by a revised brief.

## 6. Ordered steps

1. `startup.md`: extend step 4's verify list and step 6.
2. `invoke-contract.md`: extend the never-edit line.
3. Commit.

Advisory size: 2 files, under 8 turns.

## 7. Commands

None — prose only. `akrogon` checks (lint/contracts) run on A's side after landing.

## 8. Done-when, evidence and report

Both files carry the `reconcile-phase.ts` pointer in the locations in section 2; diff is a few lines; commit ID in report.

Changed files and reasons: <paths and why>
Tests run: <none — prose>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
