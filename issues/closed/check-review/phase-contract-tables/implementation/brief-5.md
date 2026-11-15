# Sub-brief U4: delete Phase Contracts authoring text from skills, README, orchestrator doc, and framework docs

## 1. Goal

Implement plan decisions D7-D9 and the last piece of criterion 4: every authoring instruction to write, repair, point at or halt on a Phase Contracts / Coverage table is removed from the named files, and the orchestrator's Phase Contracts Annotation section is deleted. This unit runs after U2 and U3 have landed (their files are already clean in the worktree you are reading; you verify nothing remains anywhere else).

## 2. Numbered acceptance criteria

1. The 12 files below no longer contain `Phase Contracts`, `PHASE_CONTRACT_UPDATE_REQUIRED`, or `phase-contracts` (case-insensitive on the first two; the literal on the third).
2. `meta-update-skill-subroutines/SKILL.md` Step 4.1 gate is gone and the `CONTRACTS_VERIFY_FAILED` halt still exists but drops the "Phase Contracts edits" wording.
3. `meta-create-extension/subroutines/finalize/routed-report.md` keeps the sentence about not pre-applying a consumer skill edit.
4. `compact-boundary-resume.md` has no `## Phase Contracts Annotation` section.
5. `! grep -rln -E "Phase Contracts|PHASE_CONTRACT_UPDATE_REQUIRED|phase-contracts" .claude docs shared integrations issues learnings` exits 0 (with the carve-outs listed in section 5).

## 3. Read-first list

- Each file's offending lines from the list below.
- `.claude/workflow/orchestrator/compact-boundary-resume.md` — `## Phase Contracts Annotation` section (the only one to delete whole).
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owned paths (edit only these 12 files):

1. `.claude/skills/meta-create-blueprint/SKILL.md`
   - Drop the `- Phase Contracts` bullet in the "Generate Blueprint Content" list (~line 288).
   - Delete the whole `### 4.1 Generate Phase Contracts (BLOCKING)` subsection (~lines 311-332).
   - Drop the checklist lines `- [ ] `## Phase Contracts` present with Blocking, Advisory, and No Blocking Cross-Phase Contract tables` and `- [ ] Every frontmatter phase classified in exactly one Phase Contracts table` (~lines 429-430).
   - Drop `- Complete Phase Contracts coverage that passes `bun run contracts:verify`` from "Good blueprints" (~line 474).
   - Drop `- Missing Phase Contracts section, prose-only cross-phase promises, or stale Phase Contracts that fail `contracts:verify`` from "Bad blueprints" (~line 481).
   - Renumber `### 4.5` → `### 4.1` if the file uses sequential numbering (check surrounding headings first).

2. `.claude/skills/meta-create-blueprint/libraries/blueprint-quickref.md`
   - Drop `- ## Phase Contracts` from the required-sections list (~line 29).
   - Delete the `## Phase Contracts` section (~lines 97-~121).
   - Drop pitfall `8. **Missing Phase Contracts coverage** - Every phase must be classified, and barrier-dependent `parallel-with` cohorts need deterministic-deliverable-verification rows` (~line 133).

3. `.claude/skills/meta-update-skill-subroutines/SKILL.md`
   - Drop the paragraph "It also preserves blueprint Phase Contracts when a created or updated subroutine is hard-pinned by a blueprint phase, or when the subroutine changes phase-level input/output semantics that downstream phases rely on." (~line 88).
   - Delete the `### Step 4.1: Blueprint Phase Contract Impact Gate (BLOCKING)` section (~lines 245-276).
   - Drop the checklist lines `- [ ] Affected blueprint Phase Contracts updated in the same pass, or `PHASE_CONTRACT_UPDATE_REQUIRED` halt emitted before writing` and `- [ ] `bun run contracts:verify` passes after any blueprint Phase Contracts edit` (~lines 391-392).
   - Drop the exit-code line `- `HALT: PHASE_CONTRACT_UPDATE_REQUIRED: [blueprint_path] [subroutine_id]` – A hard-pinned or phase-impacting subroutine change needs blueprint Phase Contracts updates that cannot be derived from the provided spec` (~line 456).
   - Fix `- `HALT: CONTRACTS_VERIFY_FAILED: [finding_kind] [blueprint_path]` – Phase Contracts edits do not pass the framework contract verifier` to say what the verifier checks now (e.g. `Blueprint or skill edits do not pass the framework contract verifier`), keeping the halt name (~line 457).

4. `.claude/skills/meta-create-extension/SKILL.md`
   - Remove the sentence "`extension.md` must include `## Phase Contracts` with a `### Coverage` table using only the `produced_by` and `consumed_by` columns for extension-internal phase boundaries." (~line 117).

5. `.claude/skills/meta-create-extension/subroutines/finalize/write-definition.md`
   - In the "Write:" list remove items 3, 4 and 5 (`## Phase Contracts`, `### Coverage`, the table description) and renumber the remaining items (keep 1, 2, 6).
   - Remove the sentence "When the extension has one inserted phase and no internal boundary, the coverage table still exists with no data rows." (~line 56).
   - Remove the checklist line `- [ ] `extension.md` includes `## Phase Contracts` and `### Coverage`.` (~line 80).

6. `.claude/skills/meta-create-extension/subroutines/finalize/routed-report.md`
   - Change "It must not pre-apply a consumer skill edit or bypass the target skill's Phase Contracts impact gate." to "It must not pre-apply a consumer skill edit." (~line 41).

7. `.claude/extensions/README.md`
   - Change `extension.md    # Phase Contracts + rationale doc (required)` to `extension.md    # rationale doc (required)` (~line 15).
   - Drop the `- Phase Contracts: `extension.md` must carry `## Phase Contracts` with a `### Coverage` table using `produced_by` and `consumed_by` columns.` bullet (~line 25).

8. `.claude/workflow/orchestrator/compact-boundary-resume.md`
   - Delete the `## Phase Contracts Annotation` section (from its heading through the end of the file or the next `## ` heading).

9. `.claude/docs/concepts.md`
   - Drop the glossary row `| Phase-boundary contract coverage | Blueprint-authored `## Phase Contracts` section scanned by `framework:verify` |` (~line 12).
   - Delete the `## Phase-Boundary Contract Coverage` section (~lines 20-24).

10. `.claude/docs/extensions.md`
    - Change ``extension.md` - required `## Phase Contracts` coverage using the extension `### Coverage` table grammar, plus human rationale for the definition.` to ``extension.md` - human rationale for the definition.` (~line 13).
    - Drop the paragraph ``framework:verify` auto-discovers registry definitions, validates `extension.yaml`, and checks `extension.md` Phase Contracts coverage for extension-internal phase boundaries. Extension coverage uses a `### Coverage` table with `produced_by` and `consumed_by` columns.` (~line 79).

11. `.claude/docs/llm-context.md`
    - Drop the bullet `- Every cross-phase promise in a blueprint must be declared in the blueprint's `## Phase Contracts` section and owned by an existing enforcement layer.` (~line 165).

12. `.claude/docs/framework-overview.md`
    - Delete the `## Verification` paragraph about blueprints carrying a `## Phase Contracts` section (~lines 538-540). Keep the rest of `## Verification`.

Shared test resource: none. Depends on: U2 and U3 already landed (verify with `! grep -rln "Phase Contracts" .claude/workspaces .claude/extensions .claude/hooks/tests/fixtures/extension-verify-gates` — must exit 0 before you run the final sweep).

## 5. Do-not, reasons and exceptions

- Do NOT delete `CONTRACTS_VERIFY_FAILED` — the halt stays; only the "Phase Contracts edits" wording goes.
- Do NOT delete `direct_mode_or_whole_skill_impact` from the spec schema — only the gate that consumed it dies.
- Do NOT touch PCC-* codes, `issues/`, `learnings/`, `.spec/`, `.pi-command-logs`, fixture `client-voice-spine`, `composition-spine`, `declared-surfaces`, `finished-site-review` — carve-outs for the sweep.
- Do NOT delete `.claude/docs/concepts.md` `## Verification` or other sections — only the one named.
- Do NOT write or edit any test.
- Exception: if a named line contains additional content clearly not about phase contracts, return a mismatch with the file and line.

## 6. Ordered steps

1. Apply each edit above.
2. Verify U2+U3's files are clean (they should be — they landed on the leaf branch before this worktree was created).
3. Run the final `! grep` command.

Advisory size: 12 files, ~12-16 turns.

## 7. Commands

- `! grep -rln -E "Phase Contracts|PHASE_CONTRACT_UPDATE_REQUIRED|phase-contracts" .claude docs shared integrations` — excluding `.claude/hooks/tests/fixtures/client-voice-spine`, `.claude/hooks/tests/fixtures/composition-spine`, `.claude/hooks/tests/fixtures/declared-surfaces`, `.claude/hooks/tests/fixtures/finished-site-review`, `.claude/workspaces/*/logs`, `learnings/`, `issues/`, `.spec/`, `.pi-command-logs/` from the search paths or pipe.

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

- `! grep` exits 0.
- `git diff --stat` shows only the 12 files changed.
- Commit on this detached worktree with message `chore(phase-contract-tables): delete Phase Contracts authoring instructions from skills and docs`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
