# Brief 1 — forms-empty-map U1: no-forms contract text in the two subroutines and SKILL.md

Worktree: `/home/ivan/.akrogon/worktrees/framework/forms-empty-map-u1`
Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal

Make every statement of the no-rendered-forms outcome in
`prep/forms-provision` say the same thing: it writes `form-keys.yaml` as an
empty `form-keys-v1` map (`$schema: form-keys-v1` + `forms: []`) at the
declared unit-specs path, skips the provision call (zero network), returns
DONE, and replaces any earlier map. State in `prep/compute-batch-assignments`
Step 4.4 that a present map with `forms: []` is zero forms. Plan decisions
D1, D2, D3.

## 2. Numbered acceptance criteria

1. `.claude/hooks/tests/forms-empty-map.test.ts` (already committed on the
   branch) passes in your worktree — every pin holds:
   `$schema: form-keys-v1`, `forms: []`, `zero network`,
   `replaces any earlier map` present in forms-provision.md;
   `provision_result` description names the no-provision-run case;
   none of `write nothing`, `nothing written`, `nothing when`,
   `no file is written` appears anywhere in forms-provision.md;
   Step 4.4 of compute-batch-assignments.md contains `forms: []` and
   `zero forms`.
2. Every surface that mentions the no-forms outcome says the same thing:
   frontmatter `description`, `provision_result` outputs description,
   Step 3 no-forms bullet, `## Output`, checklist line, `Return Values`
   DONE row, and the `prep/forms-provision` row in `dev-build-astro/SKILL.md`'s
   subroutine table.
3. Halt semantics unchanged: `FORMSPARK_INPUT_PROBLEMS`,
   `FORMSPARK_PROVISION_ACTION_NEEDED`, `FORMSPARK_PROVISION_FAILED` still
   fire before Step 3 and write no map.

## 3. Read-first list

- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md`
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` (Step 4.4, ~line 160)
- `.claude/skills/dev-build-astro/SKILL.md` (subroutine table, ~line 410)
- `.claude/hooks/tests/forms-empty-map.test.ts` (the pins)
- Pattern to copy: the Step 3 `ok: true` yaml block already in forms-provision.md
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md`
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`
- `.claude/skills/dev-build-astro/SKILL.md`

Concrete edits:

forms-provision.md:
- frontmatter `description:`: note that with no rendered forms the run writes
  an empty `forms: []` map without a network call.
- `provision_result` description: e.g. `Parsed provision stdout result
  (status, entries, actions, problems, info); `null` on the no-forms branch —
  no provision run happened.` (must contain `no provision`).
- Step 3 no-forms bullet: replace `skip the call entirely (zero network),
  write nothing, return DONE.` with wording that writes the empty map, e.g.
  `**No rendered forms** → skip the provision call (zero network), write the
  empty `form-keys-v1` map (`$schema: form-keys-v1`, `forms: []`) at the same
  path — a no-forms rerun replaces any earlier map — and return DONE.`
- `## Output`: `form-keys.yaml` is always written; on no forms it is the
  empty `form-keys-v1` map (`forms: []`).
- Checklist line `No rendered forms → zero network, nothing written, DONE` →
  `zero network, empty `form-keys-v1` map (`forms: []`) written, DONE`.
- `Return Values` DONE row: `map written — an empty `form-keys-v1` map
  (`forms: []`) when no forms are rendered`.

compute-batch-assignments.md Step 4.4, first paragraph: after the absent-file
sentence add: a present file whose `forms` is `[]` means zero forms — read it
and continue normally (no unit is stamped); the absent case stays the skip.

SKILL.md subroutine table row for `prep/forms-provision`: append the
empty-map clause, e.g. `... publishes form-keys.yaml (form-keys-v1) for batch
workers — an empty `forms: []` map when no forms render.`

No new files, no code, no other files.

## 5. Do-not, reasons and exceptions

- Do not touch `deliverable-verification.ts` or any `.ts` file: the checker is
  unchanged by design.
- Do not edit any test file: a red planned test is a mismatch returned to A.
- Do not weaken halt semantics or remove the single-writer lines.
- Do not add a conditional `outputs_written` field: rejected by design.
- Mismatch, not scope change: if a criterion cannot be met as written, return
  the conflicting text and evidence instead of improvising.
- Restated: exclusions hold because the leaf is instruction-text only; the
  only exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree (needed
   for the test run).
2. Edit `forms-provision.md` per section 4 (criteria 1, 2).
3. Edit `compute-batch-assignments.md` Step 4.4 and `SKILL.md` (criteria 1, 2).
4. Run the command in section 7; it must pass (criterion 1).
5. Commit your two-or-three file diff on the detached HEAD; return commit id.

Advisory size: about 3 files and under 20 turns.

## 7. Commands

```
akrogon run-check --name u1-doc-pins -- bun test ./.claude/hooks/tests/forms-empty-map.test.ts
```

Cite the printed `check u1-doc-pins: <exit> <path>` line.

## 8. Done-when, evidence and report

Green run of the command above on your committed diff; all three doc files
edited only as described; commit id returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
