# Brief 2 — U2: page-assembly-finalize Step 8 authors the panel

Worktree: `/home/ivan/.akrogon/worktrees/framework/status-panel-from-design-u2` (created detached at `82919badaf`, the leaf HEAD). Implement there; never in the leaf worktree.

## 1. Goal

Lock #775 D2 in `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`: `StatusPanel.astro` is a project component authored in Step 8 before the generator runs, never produced by the generator. Port the doc hunks of Buffalo commit `f772a0b07` — NOT its forms-declaration or `--schema-facts` hunks, which belong to sibling leaves and are absent on main.

## 2. Acceptance criteria

- `outputs_written` `[output_path]/src/components/StatusPanel.astro` description reads: "Status panel component authored in Step 8 from the design's opening hero component when the project ships none; generated page bodies render it exclusively". The entry itself stays.
- Step 8 intro: "`src/components/StatusPanel.astro` when present" → "`src/components/StatusPanel.astro`"; "When a route's data file or the StatusPanel is absent the generator produces it" → "When a route's data file is absent the generator produces it".
- A new paragraph before the numbered list (after "generated page bodies render components only." and before "On offer-bound runs…"): the panel must exist before the generator runs; when the project has none, author it on the opening hero component the design uses on its plainest pages (for example the one `privacy` or `terms` starts with) so a status page sits under the header like every other page; never a generic light panel (a transparent header would be invisible on it); one `data` prop rendering `data.hero` (`eyebrow`, `title`, `lead`), `data.block` (`heading`, `body`) and `data.home` as the home link label; defined tokens and existing components only; the generator halts `STATUS_PANEL_MISSING` and writes nothing when absent.
- Step 8 list item 2: "They render `src/components/StatusPanel.astro` (authored when present, produced by the generator when absent) fed by…" → "They render `src/components/StatusPanel.astro` fed by…".
- Step 8 list item 3: report keys drop `components_written` → `(`written`, `written_data`, `preserved`, `skipped`, `findings`)`.
- Validation checklist: "(the `StatusPanel` component is produced when the project has none)" → "(`StatusPanel.astro` must exist before the generator runs; Step 8 authors it when the project ships none)".
- Everything else in the file byte-identical: Step 2's "render `StatusPanel` only" line stays (true — page bodies render it), Step 6 forms text untouched, no `--schema-facts` anywhere.

## 3. Read-first

- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` (the file you edit)
- Buffalo reference diff (read-only): `git -C "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" show f772a0b07 -- .claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — port the #775 hunks only; skip the Step-6 `form-keys.yaml`/`declare-forms.ts` hunks and every `--schema-facts` hunk.
- This skill folder's `ponytail.md`.

## 4. Change list and interfaces

One file: `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`. Doc-only — no code interface. Owned paths: this file only. Shared test resource: none. Prerequisite chunks: none. Worktree created at `82919badaf`.

## 5. Do-not, reasons, exceptions

- Do NOT port Buffalo's Step-6 forms-declaration rewrites (`form-keys.yaml`, `declare-forms.ts`) — sibling leaf `forms-declared-by-script` owns them.
- Do NOT add `--schema-facts`, `inject-schema-facts.ts` or `application/ld+json` text — sibling leaf `status-page-schema-graph` owns them.
- Do NOT remove the `outputs_written` entry — the entry stays; only its description changes (`deliverable-verification.ts` requires it).
- Do NOT touch the Validation Checklist's other lines or Step 2 — they stay true.
- Do NOT run `git stash` — every worktree shares one stash; set work aside as a WIP commit, then `git reset --soft 82919badaf` and make your one commit before returning.
- Do NOT edit `generate-status-pages.mjs` — that is the sibling unit's file; edits there collide on cherry-pick.
- Doc-claim drift: after your edit, grep the file for any remaining claim that the generator produces `StatusPanel` — none may remain (that stale wording is a recorded port defect, plan D6).

Restated: doc-only, #775 hunks only, no stash, one file.

## 6. Ordered steps

1. Read `outputs_written` (line ~51), Step 8 (lines ~170–240), and the validation checklist (~line 337).
2. Apply the six edits above.
3. Grep the file for `components_written`, "produces it" near StatusPanel, "produced by the generator" — confirm none claim the removed behavior.
4. Commit once on the detached HEAD, e.g. `docs(status-panel-from-design): finalize Step 8 authors the panel (D2)` (no test-file changes → no trailer needed).

Size: 1 file, under ~8 turns.

## 7. Commands

No test command — doc-only unit. A runs all proofs. You may run the greps in step 3 directly.

## 8. Done-when, evidence, report

Done when all acceptance criteria hold and your commit lands. Report below:

Changed files and reasons: .claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md — all six #775 D2 hunks ported: outputs_written description, Step 8 intro wording, new panel-authoring paragraph, list items 2 and 3, validation checklist line.
Tests run: greps for components_written, "produces it", "produced by the generator", schema-facts/form-keys.yaml/declare-forms/ld+json — clean; no remaining claim that the generator produces StatusPanel; doc-only, no test command. Commit d0e6bac438 on detached HEAD, worktree clean.
Known limitations: ponytail.md does not exist in this skill folder (read-first item absent); Buffalo commit f772a0b07 contains no checklist hunk, so the checklist line was applied from the brief's exact replacement text.
Unverified criteria: none
