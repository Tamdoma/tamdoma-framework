# Brief 2: pitch outline, setup halt and docs (U2)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/pitch-writing-brief-u2
Base for changed tests: AKROGON_BASE=b2a54c47402d645c0d639b1ea7a152385af49ea2

## 1. Goal

Make `dev-create-pitch` read the pitching agency's folder. Setup and outline halt when the agency has no voice source, outline drafts speak in the agency's voice, and prospect material enters only through the source manifest. Plan decisions D1, D2, D6 and D12.

## 2. Acceptance criteria

1. `dev-create-pitch/SKILL.md` frontmatter `inputs.required` gains `business_data_path`, type `path`, description "Agency business folder (.spec/shared/business/). In a pitch consumer this is the pitching agency, never the prospect." Existing entries stay as they are.
2. In `dev-create-pitch/SKILL.md`, Startup (lines 135-141) step 3 also resolves `business_data_path`. A new step after it, for the `setup` and `outline` routes only:
   - Voice source is `<business_data_path>/brand/approved-copy.md` first, then `<business_data_path>/brand/voice.md`.
   - When neither file exists, HALT with `MISSING_VOICE_SOURCE` before writing any file. The halt names the two ways to unblock: add `brand/voice.md` (with its approval declaration) or `brand/approved-copy.md` to the agency folder.
   - Other routes skip this check.
3. `subroutines/composition/draft-pitch-outline.md` says:
   - Headline and narration-script drafts speak as the agency in `business_data_path` to the prospect, in the agency's voice: approved copy first, then voice.md, each read whole, with exact-wording passages verbatim and tone examples guiding tone only.
   - Prospect facts come only from the source manifest.
   - The outline still validates against `pitch-outline.schema.json`, which is unchanged.
4. `subroutines/prep/discover-pitch-sources.md` says:
   - Prospect material (discovery notes, the prospect's own business records, audit findings, screenshots, site URLs, operator uploads) enters only through the source manifest it writes.
   - `business_data_path` is the pitching agency's folder and is never read or listed as the prospect.
5. `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` body gets one sentence after the paragraph at line 53: "In a pitch consumer `.spec/shared/business/` is the pitching agency's folder and supplies the pitch's voice; the prospect's material arrives through the source manifest." The frontmatter and contract tables stay unchanged.
6. `.claude/docs/framework-overview.md` "Pitch Workspace" section (around line 417) gets the same fact in one sentence.
7. `git grep -n "brand_voice\b" -- .claude/skills/dev-create-pitch .claude/workspaces/pitch` prints nothing.

## 3. Read first

- /home/ivan/.claude/skills/implement-issue/ponytail.md
- `.claude/skills/dev-create-pitch/SKILL.md` (whole file, 150 lines)
- `.claude/skills/dev-create-pitch/subroutines/composition/draft-pitch-outline.md`, `subroutines/prep/discover-pitch-sources.md`
- `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`
- `.claude/docs/framework-overview.md` lines 410-420
- `.claude/skills/write-content/SKILL.md` lines 40-60 (input declaration pattern)

## 4. Change list and interfaces

- The five files named in criteria 1-6.
- Halt code: `MISSING_VOICE_SOURCE`, the same code the pitch writer uses.
- The resolver fills `business_data_path` from `.claude/workflow/skill-dependencies.yaml:43` (exact contract). Do not add it to blueprint phase `inputs:`.
- Owned paths: `.claude/skills/dev-create-pitch/SKILL.md`, the two subroutine files, `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`, `.claude/docs/framework-overview.md`. Prerequisites: none. Shared test resources: none.

## 5. Do-not, reasons and exceptions

- Do not touch `write-draft-pitch-copy`, `pitch-outline.schema.json`, `client-pitch-presentation-config.json`, the contract rows or any test file. Other units own them, and the plan says the schema and config do not change. There is no exception.
- Do not add a neutral-draft input or any other new handoff key. The design says "No new key". There is no exception.
- Do not change the model or effort pin (`claude-opus-5-5/medium`). There is no exception.
- Do not edit `_shared/business-data-discovery.md`, which other leaves own. There is no exception.
- A requirement that conflicts with the live code goes back as a mismatch with evidence. The exception is a revised brief from A.

Restated: other units' files, schema and config, new keys, the pin and the shared discovery table stay untouched. Mismatches go back to A.

## 6. Ordered steps

1. Read the files in section 3.
2. Edit the SKILL.md frontmatter and Startup (criteria 1-2).
3. Edit the two subroutines (criteria 3-4).
4. Add the blueprint and framework-overview sentences (criteria 5-6).
5. Run the grep (criterion 7) and the changed-test command.
6. Commit without a co-author line.

Advisory size: 5 files, under 20 turns.

## 7. Commands

First run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'` in the worktree. Then:

`AKROGON_BASE=b2a54c47402d645c0d639b1ea7a152385af49ea2 flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`

## 8. Done-when, evidence and report

Criteria 1-7 hold, with pasted grep and changed-test output, and the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
