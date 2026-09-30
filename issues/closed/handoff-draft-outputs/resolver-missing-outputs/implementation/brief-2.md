# Brief 2: drafting docs for missing outputs

## 1. Goal

Implement plan D12: document `provide_output` in `handoff-drafting.md` and fix the stale `deliverable_path` example in `input-resolution.md`.

## 2. Acceptance criteria

1. `handoff-drafting.md` gains an Outputs paragraph after the ResolverReport section stating missing output keys return in `missing_fields` with one `provide_output` next step per key, and the orchestrator supplies them via existing handoff or overlay per invoke-contract Step 5, asking the user only when no authorized destination exists.
2. `input-resolution.md` example no longer contains `outputs.deliverable_path`; it shows `outputs.deliverable_dir` with a directory value `/.spec/[category]/deliverables/[skill-name]/[name]/`.
3. `grep -rn deliverable_path .claude/workflow/orchestrator/input-resolution.md` returns no hit; `grep -n provide_output .claude/workflow/orchestrator/handoff-drafting.md` returns at least one hit.

## 3. Read-first

- `.claude/workflow/orchestrator/handoff-drafting.md` — insertion point after ResolverReport JSON block
- `.claude/workflow/orchestrator/input-resolution.md:195-215` — stale example block
- `.claude/workflow/orchestrator/invoke-contract.md:89-103` — Step 5 wording to reference
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/workflow/orchestrator/handoff-drafting.md`, `.claude/workflow/orchestrator/input-resolution.md`. No other paths. Prereqs: none. Independent of brief-1 and brief-3.

No code interfaces. Keep edits to one paragraph plus one example key/value change.

## 5. Do-not, reasons and exceptions

- Do not touch code, tests, or checksums — owned by brief-1/brief-3 and A.
- Do not rewrite surrounding doc sections or fix unrelated stale claims — design limits scope to the note plus one example.
- Do not invent a new supply mechanism — the locked path is existing handoff or overlay per Step 5.
- A conflict with the plan returns as mismatch with evidence; exception is a revised brief from A.

Restated: two files only, note plus one example, Step 5 supply path; conflicts are mismatches.

## 6. Ordered steps

1. Read both files around the target lines (criteria 1-2).
2. Add the Outputs paragraph to `handoff-drafting.md` (criterion 1).
3. Replace the example key and file value with the directory key and value in `input-resolution.md` (criterion 2).
4. Verify with the two grep commands (criterion 3).

Advisory size: 2 files, under 8 turns.

## 7. Commands

```bash
AKROGON_BASE=7025ba6787cbb129d131ebc6fe745ae3f29ca93a bash -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
grep -n provide_output .claude/workflow/orchestrator/handoff-drafting.md
grep -n deliverable_dir .claude/workflow/orchestrator/input-resolution.md
```

Run from the brief worktree root. Install deps there first with `bun install`.

## 8. Done-when, evidence and report

Criteria 1-3 hold; pasted grep outputs and parity/contracts result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
