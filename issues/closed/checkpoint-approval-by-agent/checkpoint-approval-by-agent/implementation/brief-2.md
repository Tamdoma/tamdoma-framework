# Brief 2 — U3: prose updates (plan D12 prose part, criterion 7)

## 1. Goal

Replace every prose line that asks for a fixed checkpoint letter/word or describes the removed `reviewing`/`changes_requested` states with a pointer to the approve script.

## 2. Numbered acceptance criteria

1. No owned doc asks for a fixed checkpoint word/letter or describes `reviewing`/`changes_requested`.
2. Each doc names `bun .claude/workflow/scripts/approve-checkpoint.ts --phase <phase>` as the approval path, and keeps SKIP/RESUME/stopped semantics accurate.

## 3. Read-first list

`.claude/workflow/orchestrator/interaction-checkpoints.md` (the A/B/C/D menu ~line 284), `.claude/docs/phase-lifecycle.md`, `.claude/schemas/blueprint.schema.yaml` (`approval_skill` description), `.claude/workflow/templates/state-template.md` (status values ~lines 69,85), `.claude/skills/admin-satellite-approve/SKILL.md` (step 5), `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: the five files above only.

- `interaction-checkpoints.md`: the gate stays `awaiting_user`; the A/B/C/D menu and reviewing/changes_requested rows go; approval = the orchestrator runs the script after the operator approves in words; SKIP/RESUME/`stopped` stay as-is.
- `phase-lifecycle.md`: same sweep — any fixed-word approval or deleted-state mention → script pointer.
- `blueprint.schema.yaml`: `approval_skill` description — approval of such a phase happens only through the named skill (unchanged semantics; reword only if it mentions words/menus).
- `state-template.md`: `pending_checkpoint.status` values → `awaiting_user | approved | stopped` (drop reviewing/changes_requested; keep whatever else the file lists as live).
- `admin-satellite-approve/SKILL.md` step 5: point the approval step at the satellite resolve-gate script (phase `network-human-gate`, owner `admin-satellite-approve`), not at prompting APPROVE — check what step 5 says first.

Prerequisite: none (prose describes the script; it need not exist for this unit). Shared resource: none.

## 5. Do-not, reasons and exceptions

- Do NOT touch code or tests.
- Do NOT rewrite unrelated sections — smallest diff that removes the stale contract.
- `CHECKPOINT OVERRIDE: SKIP`, `RESUME`, `stopped` prose stays unless it describes the word match.
- Do NOT `git stash` — commit WIP and `git reset --soft <creation commit>` before returning, then commit once.
- Restated: mismatch → return it with evidence; only a revised brief authorizes scope change; never stash; no test or code edits.

## 6. Ordered steps

1. Read all five files fully. 2. Edit each stale line to the script-pointer wording. 3. Re-grep the five files for `APPROVE`, `A/B/C/D`, `reviewing`, `changes_requested`, `approve` to confirm nothing stale remains.
Size: 5 files, ~20 turns.

## 7. Commands

- `grep -rnE "reviewing|changes_requested" .claude/workflow/orchestrator/interaction-checkpoints.md .claude/docs/phase-lifecycle.md .claude/schemas/blueprint.schema.yaml .claude/workflow/templates/state-template.md .claude/skills/admin-satellite-approve/SKILL.md` — expect no hits after edits.
- `grep -rniE "type .A.|APPROVE\b|A/B/C/D" <same five files>` — expect hits only where the line is about the script or clearly unrelated context.

No test suite for this unit; the greps are the check.

## 8. Done-when, evidence and report

AC1–2 with pasted grep output. Commit on your worktree. Files here are docs, not test-matched paths — no `Test-Change:` trailer needed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
