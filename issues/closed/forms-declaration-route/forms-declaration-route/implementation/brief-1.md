# Brief 1: forms-declaration subroutine + page-assembly-finalize + SKILL.md + forms-config.md

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/forms-declaration-route`

## 1. Goal

Create `finalize/forms-declaration` as the single writer of `forms.yaml` (plan D1), make `page-assembly-finalize` collect and log `form_entries` instead of writing the file (D2), register the route in `dev-build-astro/SKILL.md` (D3), and update the writer name in `forms-config.md` (D6).

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md` exists: frontmatter `inputs.required` = `workspace` (type `string`) and `form_entries_log` (type `path`); `outputs_written` = one entry `/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml`; `outputs` = `log_path` only. Body: read `form_entries` from the log at `form_entries_log`; absent/empty → write nothing; else read existing `forms.yaml` or start `$schema: forms-config-v1`, merge keyed by (`action`, `source`) — replace on match, append otherwise, never drop entries outside this run — update `generated`, write once. Return `DONE\nLog: [handoff.outputs.log_path]`.
2. `page-assembly-finalize.md` no longer names `forms.yaml` in its outputs: Step 9 collects entries and emits a fenced ` ```yaml ` block in the execution log whose top-level key is `form_entries:`; `forms.yaml` removed from the Step 11 return block, the Output section, and the validation checklist; frontmatter `outputs:` gains `form_entries` (type `array`). `outputs_written` unchanged.
3. `dev-build-astro/SKILL.md`: `routes:` gains `finalize/forms-declaration: [finalize/forms-declaration]`; `context_loading.targets.subroutines` gains `finalize/forms-declaration` with `libraries: []`; the `## Subroutines` catalog table gains one row for `finalize/forms-declaration`.
4. `forms-config.md` Single-Writer Rule (:79-82) names `dev-build-astro` `finalize/forms-declaration` instead of `finalize/page-assembly-finalize`.
5. A `bun -e` exercise calling `validateHandoffSchema` on a direct-mode handoff (`skill: dev-build-astro`, `route: finalize/forms-declaration`, `outputs.deliverable_dir: /.spec/workspaces/website/deliverables/development/forms/`, `outputs.log_path`, `inputs.workspace: website`, `inputs.form_entries_log` pointing at a real temp file, `verified_inputs: ["form_entries_log"]`) produces NO `output-parity-mismatch` and NO `phase-route-unknown` errors. Other errors may be reported and explained; these two must be absent.

## 3. Read-first list

- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — Step 9 is the text being moved; copy its frontmatter conventions.
- `.claude/skills/dev-build-astro/subroutines/finalize/content-extraction-finalize.md` — sibling finalize shape to mirror (frontmatter keys, `outputs: log_path`, step structure, validation checklist).
- `.claude/skills/dev-build-astro/SKILL.md` — `routes:` map (:338-360), `context_loading.targets.subroutines` (:179-300), catalog table (:381-406).
- `.claude/skills/_shared/schemas/forms-config.md` — entry shape and merge semantics (:30-82).
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `substituteTemplateSegments` (:67): `[workspace]` in `outputs_written` resolves from `inputs.workspace`.
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- NEW `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md` — frontmatter mirrors `content-extraction-finalize.md` shape (`name: finalize/forms-declaration`, `parent_skill: dev-build-astro`, `version: "1.0.0"`, `description`, `inputs.required`, `outputs_written`, `outputs`). Body sections: Purpose / When to Use / Input table / Process (read `form_entries` block from `form_entries_log`; merge per forms-config; write once) / Return / Output / Validation Checklist.
- EDIT `page-assembly-finalize.md` — Step 9 retitled (e.g. "Collect Form Declarations"): collect the `forms-config-v1` entries returned by page batches and emit them in the log as a fenced yaml block `form_entries:`; state that `finalize/forms-declaration` is the single writer. Step 11 return block: drop `forms.yaml when form entries were merged`. Output section: drop the `forms.yaml` clause. Validation checklist: replace the `forms.yaml` line with one asserting `form_entries` are emitted in the log and `forms.yaml` is never written here. Frontmatter `outputs:` += `- key: form_entries, type: array, description: forms-config-v1 entries collected from page batches, emitted in the log for finalize/forms-declaration`.
- EDIT `dev-build-astro/SKILL.md` — three spots only (see criterion 3). Catalog row: `| finalize/forms-declaration | Single-writer merge of collected form declarations into forms.yaml. | Form entries were collected by page-assembly-finalize. | yes | workspace, form_entries_log | see subroutine outputs |`.
- EDIT `.claude/skills/_shared/schemas/forms-config.md` — Single-Writer Rule writer name only.

## 5. Do-not, reasons and exceptions

- Do NOT touch `phases/page-assembly.md`, `dev-assemble-batch/SKILL.md`, or `formspark.md` — page batch contracts are excluded by design; the batch still hands entries to the finalize collector.
- Do NOT add `deliverable_dir` or extra keys to the subroutine `outputs:` — it lists log-returned keys, not handoff outputs.
- Do NOT change `outputs_written` on `page-assembly-finalize` — it already matches what the subroutine writes; that parity is the fix.
- Do NOT edit any blueprint or hook file — later units own those.
- Do NOT write anything under `issues/` in the worktree — issue artifacts live only in the registered checkout.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: exclusions exist because batch contracts, handoff schema, and other units' files are out of this unit's scope; only a revised brief from B authorizes otherwise.

## 6. Ordered steps

1. Read the read-first files. (criteria 1-4)
2. Write `forms-declaration.md` per criterion 1. (criterion 1)
3. Edit `page-assembly-finalize.md` per criterion 2. (criterion 2)
4. Edit `SKILL.md` per criterion 3. (criterion 3)
5. Edit `forms-config.md` per criterion 4. (criterion 4)
6. Verification: create a temp log file under `.temp/` (gitignored is fine; clean up after), then run the criterion-5 `bun -e` exercise importing `validateHandoffSchema` from `./.claude/hooks/validation/validate-handoff-schema.ts`. Paste the error list; assert the two named errors are absent. Remove the temp file. (criterion 5)
7. Run the section-7 command; paste results.

Advisory size: about 4 files, under 20 turns.

## 7. Commands

```
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

with `AKROGON_BASE=3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65`, plus the criterion-5 `bun -e` exercise as the derived changed check.

## 8. Done-when, evidence and report

All five criteria hold; the `bun -e` output is pasted showing the two named errors absent; the section-7 command output is pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
