# Brief-1: team-data contract plus parser and schema docs

## 1. Goal

Move the `team_data_path` contract to the workspace deliverable path and update the two agent docs that name the artifact location. Plan D1, D2, D3. No hook source change.

Binding facts: new pattern `/.spec/workspaces/[workspace]/deliverables/development/data/team-data.json`. Operator inputs (CSV, `team/` dir, photos) stay in `/.spec/shared/business/team/`. `producer_skill` stays `null`.

## 2. Numbered acceptance criteria

- AC1: `.claude/workflow/skill-dependencies.yaml` `team_data_path` entry has `canonical_paths[0]` and `output_path_pattern` equal to the new `[workspace]` pattern, `producer_skill: null`, no `shared_business_mode` key, and the `note` line still mentions `/.spec/shared/business/team/`.
- AC2: `.claude/skills/_shared/subroutines/prep/parse-team-csv.md` shows `output_path` example `/.spec/workspaces/<ws>/deliverables/development/data/team-data.json`, keeps `csv_path`, `photos_dir`, `When to Use`, and both `"source"` examples on the business path, and carries one Invocation rule: the orchestrator dispatches a Skill subagent whose handoff declares `outputs.deliverable_dir` covering the target dir plus `outputs.log_path`; the main session never Writes the artifact.
- AC3: `.claude/skills/_shared/schemas/team-data.md` Purpose names the new workspace deliverable artifact location, keeps the `"source"` JSON example on the business CSV, and leaves the three `grep <team_data_path>` commands unchanged.
- AC4: `bun run contracts:verify` exits 0 (yaml not stale).

## 3. Read-first list

- `.claude/workflow/skill-dependencies.yaml` (lines 266-274, the `team_data_path` entry)
- `.claude/workflow/scripts/generate-skill-deps.ts` (manual-only entries preserved verbatim; copy this understanding, do not edit the script)
- `.claude/skills/_shared/subroutines/prep/parse-team-csv.md` (lines 28-45, 84-92)
- `.claude/skills/_shared/schemas/team-data.md` (lines 13-16, 44-52)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

- `.claude/workflow/skill-dependencies.yaml`: rewrite only the `team_data_path` entry to:
  ```yaml
  team_data_path:
    canonical_paths:
      - /.spec/workspaces/[workspace]/deliverables/development/data/team-data.json
    description: Structured provider data with location assignments
    fallback_option: null
    note: Parsed from provider CSV in /.spec/shared/business/team/
    output_path_pattern: /.spec/workspaces/[workspace]/deliverables/development/data/team-data.json
    producer_skill: null
  ```
  Keep keys alphabetical, keep the entry in place, do not touch `last_updated` or any other entry. Direct edit is correct: no skill `produces` this key, so the generator preserves the entry verbatim.
- `.claude/skills/_shared/subroutines/prep/parse-team-csv.md`: change only the `output_path` table row example to the new `<ws>` path; add one short Invocation paragraph after `When to Use` with the subagent rule from AC2.
- `.claude/skills/_shared/schemas/team-data.md`: extend the Purpose sentence to name the new artifact location, e.g. "written to `/.spec/workspaces/<ws>/deliverables/development/data/team-data.json`"; nothing else changes.
- Chunks that must land first: none. Paths this unit owns: the three files above. Shared resources: none. Consumed output: none.

## 5. Do-not, reasons and exceptions

- Do not set `producer_skill` to a skill name: the producer is orchestrator prep, not a skill; `null` is the contract. Exception: a revised brief from A.
- Do not move source CSV, `team/` dir, or photos examples out of the business root: they are operator-owned inputs. No exception.
- Do not change subroutine frontmatter keys (`required: [csv_path]`, `optional: [team_members_path, photos_dir]`): the handoff-schema test pins them. No exception.
- Do not touch hook source, `dev-build-astro/`, or any test file: other units own tests, and hook source is frozen. Exception: a revised brief from A.
- Do not run `bun run generate:deps` unless `contracts:verify` reports stale yaml: regen rewrites `last_updated` noise. Exception: stale verdict, then the only extra delta allowed is `last_updated`.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: no producer name, no source moves, no frontmatter changes, no hook or test edits, no unneeded regen; mismatch goes back to A.

## 6. Ordered steps

1. Read the three files plus the generator preservation logic (AC1-AC3).
2. Edit the yaml entry (AC1), then run `bun run contracts:verify` for red/green evidence.
3. Edit `parse-team-csv.md` (AC2) and `team-data.md` (AC3).
4. Grep your three files for `business/team/team-data.json` and confirm zero hits; grep them for `shared/business/team` and confirm source mentions remain.
5. Run the section 7 command.
- Advisory size: 3 files, under 12 turns.

## 7. Commands

From the worktree root only:

```text
export AKROGON_BASE=e9b0104bd61490c3cbe5abf4145e93412c3bdc58
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run `bun install` in the worktree first when `node_modules` is absent. Do not run the full suite; A runs it.

## 8. Done-when, evidence and report

Done when AC1-AC4 hold with pasted command results. Link each AC to its file diff line or command output. No end-to-end artifact applies.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
