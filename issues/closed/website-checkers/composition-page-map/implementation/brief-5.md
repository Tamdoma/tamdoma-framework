# Brief 5 — U5: contract text (composition-page-map, wave 2)

## 1. Goal

Plan D8: update the three contract docs so binding records carry `unit_id` and the pre-page gate's composition-primary command drops `--composition-maps-path`.

Worktree: `/home/ivan/.akrogon/worktrees/framework/composition-page-map-u5` (checked out at the leaf HEAD including U1–U3 product code; install deps there first).

## 2. Acceptance criteria

1. `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`:
   - Step 7 (line ~206, "Record the page binding"): the binding shape `{route, data_file, template, sources}` gains `unit_id` — text updated to `{route, data_file, template, sources, unit_id}` where `unit_id` is the manifest `unit_id` of the assembled unit.
   - Step 8 (line ~256, "Record one binding per collection entry"): same addition — `unit_id` = the collection entry's member unit id.
   - Output paragraph (line ~396, "The batch result also carries one binding per assembled page"): shape updated to `{route, data_file, template, sources, unit_id}` with `unit_id` named the page's/collection entry's unit id.
2. `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`:
   - Step 11 (~line 325, where finalize-appended status-page bindings are described): status/generated bindings append `unit_id: null`; the binding shape text `{route, data_file, template, sources}` gains `unit_id` (null for finalize-owned status pages).
   - Validation checklist (~line 380): the `.page-bindings.json` line names `unit_id` (`{route, data_file, template, sources, unit_id}`).
   - The "Output" paragraph (~line 351/356): binding shape updated the same way.
3. `.claude/skills/dev-build-astro/subroutines/phases/pre-page-gate.md` line ~83: the composition-primary command `bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <project-path> --component-library-path <library-path> --composition-maps-path <composition-path>` loses `--composition-maps-path <composition-path>` with a one-line reason added (checks 16–18 resolve through `.page-map.json`, which does not exist before pages are assembled).
4. `verification-gates.json` is NOT changed; no other doc is touched.

## 3. Read-first

- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` — lines 200-260 (steps 7, 8) and 390-400 (Output)
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — lines 320-385 (step 11, Output, validation checklist)
- `.claude/skills/dev-build-astro/subroutines/phases/pre-page-gate.md` — lines 70-95
- `.claude/skills/dev-build-astro/kit/pattern-page-map-writer.cjs` — the enforced binding shape (`unit_id` required, string or null)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

Three markdown files, surgical line edits only — keep surrounding wording, tables, and checklists intact.

## 5. Do-not

- Do not rewrite sections, reorder steps, or touch `verification-gates.json` or any other doc.
- Do not claim `.page-map.json` exists pre-assembly — it is written at `astro:build:done`.
- Return a mismatch with evidence to A instead of changing scope; the exception is a revised brief from A authorizing that change. Restated: these exclusions bind; the only override is a revised brief.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree (only needed if you run a check; doc edits need none).
2. Edit `page-assembly.md` (criterion 1).
3. Edit `page-assembly-finalize.md` (criterion 2).
4. Edit `pre-page-gate.md` (criterion 3).
5. `grep -n "unit_id" ` on all three files to confirm presence; `grep -n "composition-maps-path" pre-page-gate.md` shows it gone from the command block.
6. Commit the three files.

Advisory size: 3 files, under 15 turns.

## 7. Commands

No targeted tests — doc-only unit. The mechanical checks in step 5 are your verification.

## 8. Done-when, evidence and report

Three docs updated; commit on detached HEAD; report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
