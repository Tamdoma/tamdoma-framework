# Brief-2: doc path updates (plan items 3-6)

## 1. Goal

Move every agent-doc reference to the media manifest from the business root to the workspace deliverable pattern (plan D2, D5, D7). Photos and brand source dirs stay.

Binding facts: new pattern `/.spec/workspaces/[workspace]/deliverables/development/media/media-manifest.json`, resolved at runtime against the active workspace. Old literal `business/media/media-manifest.json` must vanish from the 4 owned files. Photo folder `/.spec/shared/business/media/photos/` and brand dir stay.

## 2. Numbered acceptance criteria

1. `media-manifest.md` states the new canonical path and names the `dev-build-astro` declared subagent (via `media/resolve-assets`) as creator; photo source folder references unchanged.
2. `resolve-assets.md` Phase C, Output table, and Validation checklist name the new resolved path and keep the `output_path_pattern` cross-reference true.
3. `media-asset-integration.md` Step 1A sets `media_manifest_path` to the new workspace-resolved path, states the `outputs.deliverable_dir` coverage precondition, and states main-session writes stay denied.
4. `input-verification-prompts.md` media Glob uses the new pattern and Producer reads `dev-build-astro`.
5. `grep -rn "business/media/media-manifest.json"` over exactly the 4 owned files returns nothing; no `business/media/photos/` or brand-assets line in them is altered.

No new test file: criterion 5 is the check (doc edits verified by grep; brief-3 adds the repo scan test).

## 3. Read-first list

- Plan D2, D5, D7 (same leaf folder as brief-1)
- The 4 owned files as they are now (read before editing)
- `.claude/workflow/orchestrator/handoff-schema.md` Outputs section (deliverable_dir recursive authority; one paragraph is enough)
- This skill folder's `ponytail.md`. Open the reference index only for a gap.

Pattern to copy: other kit entries in `input-verification-prompts.md` using the `/[workspace]/` placeholder form.

## 4. Change list and needed interfaces

Owns (repo-relative, worktree given at spawn):

- `.claude/skills/_shared/schemas/media-manifest.md` — Purpose line (~:15) and Canonical path (~:17). Keep `source`/`public_base` examples and the photos folder sentence.
- `.claude/skills/_shared/subroutines/media/resolve-assets.md` — Phase C write path (~:141) + its `output_path_pattern` sentence, Output table (~:231), Validation checkbox (~:245). State the writer resolves `[workspace]` from the active workspace.
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md` — Step 1A item 3 (~:123): set `media_manifest_path` to the resolved new path; add the precondition that the running handoff's `outputs.deliverable_dir` covers `/.spec/workspaces/<ws>/deliverables/development/media/` so the existing declared-output-window gate admits the write, and that main-session writes stay denied.
- `.claude/workflow/orchestrator/kit/input-verification-prompts.md` — media_manifest_path Glob (~:180) to the new pattern; Producer line to `dev-build-astro`.

No prerequisite chunks. Shared resource: none (brief-1 owns SKILL.md + yaml; no overlap).

## 5. Do-not, reasons and exceptions

- Do not touch `skill-dependencies.yaml`, any SKILL.md, or any test file (reason: wave independence; conflicting pick). Exception: none.
- Do not move or rename photo/brand paths (`business/media/photos/`, brand assets) (reason: D7, operator-owned facts stay). Exception: none.
- Do not add hook logic, window mechanics, or a migration procedure (reason: D4/D6 exclusions). Exception: none.
- Do not grep-assert repo-wide absence of the old literal (reason: the yaml still carries it until brief-1 lands; scope the absence grep to the 4 owned files). Exception: none.
- Do not change scope or interfaces; return a mismatch with evidence to the plan author instead. Exception: a revised brief from A authorizing the change.

Restated: only the 4 owned files, photos/brand untouched, no hook/migration content, absence grep scoped to owned files, mismatches return with evidence unless A revises this brief.

## 6. Ordered steps

1. Read the 4 files fully (all criteria). Edit `media-manifest.md` (criterion 1).
2. Edit `resolve-assets.md` Phase C + Output + Validation (criterion 2).
3. Edit `media-asset-integration.md` Step 1A + precondition (criterion 3).
4. Edit `input-verification-prompts.md` Glob + Producer (criterion 4).
5. Run the scoped absence grep over the 4 files (criterion 5); run a confirming grep that `business/media/photos/` lines in them are intact.

Advisory size: 4 files, under 16 turns.

## 7. Commands

`export AKROGON_BASE=e9b0104bd61490c3cbe5abf4145e93412c3bdc58; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` (run from the worktree root).

## 8. Done-when, evidence and report

Done when criteria 1-5 hold and the section-7 command passes. Report pastes both greps with results and the changed hunks summary. No end-to-end artifact required.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
