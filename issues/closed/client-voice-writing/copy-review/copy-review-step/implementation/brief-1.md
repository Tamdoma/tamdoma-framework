# Brief 1: write-review-copy skill (unit U1, wave 1)

## 1. Goal

Create the skill `write-review-copy`. It reads finished copy the way a careful editor would and fixes concrete defects in place in four lanes: website, landing, pitch and satellite. This covers plan decisions D1, D2, D4, D5, D6, D7, D8, D9, D10 and IN4. Blueprint wiring, the oracle and live runs belong to other units.

## 2. Numbered acceptance criteria

1. `.claude/skills/write-review-copy/SKILL.md` exists, and `bun run skills:scan`, `bun run sections:scan`, `bun run skills:typecheck` and `bun run generate:deps` pass.
2. `generate:deps` changes `.claude/workflow/skill-dependencies.yaml` in at most one way: it may add nothing at all. The skill has no `produces`, and the producer of `content_path` stays `write-content`.
3. Frontmatter:
   - `name: write-review-copy`, `version: 1.0.0`, a `description` of 200-600 chars
   - `model: claude-opus-5-5`, `effort: medium`
   - `tools: Read, Write, Edit, Glob, Grep, Bash`, `allowed-tools: [Read, Write, Edit, Glob, Grep, Bash]`
   - `output-type: log`, `workspace: writing`, `context: fork`, `argument-kind: handoff`
   - `routes:`, each mapping to one subroutine: `default: [lanes/website]`, `website: [lanes/website]`, `landing: [lanes/landing]`, `pitch: [lanes/pitch]`, `satellite: [lanes/satellite]`
   - `inputs.required`: `phase_handoff_path`, `previous_phase_handoff_path`, `writer_brief_path`
   - `inputs.optional`: `writer_brief_section`, `business_data_path`, `voc_research_path`
4. `scripts/check-review-edit.ts` implements `record <lane> <target> <out.json>` and `check <lane> <target> <before.json>`. `check` exits 1 printing one `REVIEW_EDIT_FINDING <kind> <page> <detail>` line per finding, and exits 0 when clean. Lane rules are in section 4.
5. `.claude/hooks/tests/review-copy-edit.test.ts` checks two things per lane, using copies of the real stage-4 recordings in a `mkdtempSync` dir:
   - record and then check on unchanged copy is clean, and a prose-only edit is still clean;
   - one deliberate break per lane yields a finding: website approved span changed, landing `**Page Title:**` changed, pitch `clip_kind` changed, satellite `[[BODY_LINK_HOST]]` removed from a body.

## 3. Read-first list

- Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/copy-review/copy-review-step/plan.md`. Read D1-D10 and IN4.
- Pattern to copy for shape, the inject-context lines and routes: `.claude/skills/test-verify/SKILL.md`, plus `.claude/skills/_template/SKILL.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/guides/creating-skills.md` and `.claude/skills/AREA.md`.
- The writer briefs. The skill text points at these by path. Never copy their content.
  - website `.claude/skills/write-content/libraries/writer-brief.md`. The approved-marker forms are at :48-67.
  - landing `.claude/skills/write-draft-landing-copy/SKILL.md` `## Writer brief`
  - pitch `.claude/skills/write-draft-pitch-copy/SKILL.md` `## Process`
  - satellite `.claude/skills/write-satellite-content/kit/quickref.md` `## Writing brief`
- Approved-conflict convention: `.claude/skills/write-batch/SKILL.md:70,84`.
- Satellite assembly: `.claude/skills/write-satellite-batch/SKILL.md:73,88`, `write-satellite-content/scripts/assemble-page.ts:1-25`, `finalize-network.ts:1-11`, `verify-network.ts:424-482`.
- Recordings for tests, all under `.claude/hooks/tests/fixtures/client-voice-spine/`:
  - website: `website/refine/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/` (homepage.md has a block approved span at :16-18 and an inline one at :32)
  - landing: `landing/happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/`
  - pitch: `recordings/stage-4-pitch/accept/output/pitch-copy.json`
  - satellite: `satellite-write/recording/{bodies,pages}/`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/write-review-copy/**` and `.claude/hooks/tests/review-copy-edit.test.ts`. This unit has no prerequisite and no shared test resource.

- **SKILL.md** body has these sections: Purpose, Input, Process, Output, Validation Checklist, Handoff Requirements, and a `## Subroutines` catalog with the four lane rows. Process:
  1. Read the handoff and `previous_phase_handoff_path`. Read `writer_brief_path` whole, or only its `writer_brief_section` heading's section when that input is set. The writer brief is the rule, and the review keeps no second copy.
  2. Load the lane subroutine. It names the target, the voice source, the fact sources and the structure to keep.
  3. Run `bun .claude/skills/write-review-copy/scripts/check-review-edit.ts record <lane> <target> <log_path stem>.before.json`.
  4. Review in batches (D8): sibling pages of one `page_type`, up to 8 pages. A type with more than 8 pages carries its distinctive passages forward into the next batch of that type.
     - Ask the four questions of each passage: does it make sense; is every claim backed by a record; does it sound like the voice owner; did the writer miss what the brief asked for.
     - Seven Sweeps is the reader's lens, not a checklist.
     - Edit concrete defects in place. A claim no record supports is removed or narrowed to what the record supports, never left with a note.
     - Approved text is never edited, only flagged. On website that means inside either approved-marker form. On landing and pitch it means lines that quote the exact-wording part of `approved-copy.md`.
     - Titles are never edited: website frontmatter/meta-mapping titles, the landing `**Page Title:**` line, the satellite frontmatter `title`.
     - Taste remarks go to Handoff Notes.
  5. Write the log at `outputs.log_path` with these sections:
     - `## Edits`: one row per edit with page, lens, passage before, passage after, source (path:line or brief heading) and reason
     - `## Approved-text conflicts`
     - `## Handoff Notes` with `- Completed / - Decisions / - Open`
  6. Run `check-review-edit.ts check ...`. On a finding, fix your own edit and rerun. If it still fails, stop with `HALT` and the finding lines. Never restore from the before record.
  7. The reply ends with one `APPROVED_TEXT_CONFLICT <page>` line per conflict.

  There is no repairs.json and no repair loop.
- **kit/quickref.md**: a short summary of the four questions, the edit rules and the log format.
- **subroutines/lanes/website.md**
  - Target: `outputs.deliverable_dir`, the pages dir.
  - Voice: each unit's manifest `source_paths`, read in order and whole. The manifest is `manifest.yaml` beside the pages.
  - Facts: business-folder records, plus `voc_research_path` when present.
  - Keep frontmatter, `<!-- section: id -->` markers, `<!-- METADATA -->` and approved spans.
- **subroutines/lanes/landing.md**
  - Target: the project copy dir.
  - Voice: `/.spec/shared/business/brand/approved-copy.md`.
  - Keep the `##` section headings and the `**Page Title:**` line.
- **subroutines/lanes/pitch.md**
  - Target: `output_path` from the previous handoff.
  - Voice: `<business_data_path>/brand/approved-copy.md`, then `voice.md`. This is the agency folder.
  - Facts: the agency records and `source_manifest_path`. Keep agency and prospect ownership separate.
  - Edit only `sections[].headline`, `body` and `narration`.
- **subroutines/lanes/satellite.md**
  - Target: `network_root`.
  - Voice: each brief's `editorial_identity`, never the client's.
  - Facts: brief/dossier `claim_bindings`.
  - Per edited page (D9):
    1. Edit `bodies/<slug>.body.md`, keeping `[[BODY_LINK_HOST]]` and every dilutor link target.
    2. Update the evidence draft's `claim_bindings` and `anchor_judgments_body_sha256`. Set `session_id`/`tool_use_id` to the review session's own.
    3. Run `bun .claude/skills/write-satellite-content/scripts/assemble-page.ts <brief_path> <body_path> <evidence_path>` until it prints `ASSEMBLY_OK`.
  - After all pages, run `bun .claude/skills/write-satellite-content/scripts/finalize-network.ts <network_id>` once.
- **scripts/check-review-edit.ts**: pure functions plus a thin CLI.

  ```ts
  export type ReviewLane = 'website' | 'landing' | 'pitch' | 'satellite';
  export type EditFinding = { kind: string; page: string; detail: string };
  export type LaneRecord = { lane: ReviewLane; pages: Record<string, PageInvariants> };
  export function recordLane(lane: ReviewLane, target: string): LaneRecord;
  export function compareLane(before: LaneRecord, after: LaneRecord): EditFinding[];
  ```

  Lane invariants:
  - **website** (every `.md` under target except `manifest.yaml`): exact frontmatter block, ordered section-marker ids, METADATA delimiter count of exactly 1, and the ordered list of approved spans with exact bytes. Approved spans cover both block and inline forms. Use the regex in `.claude/skills/dev-build-astro/scripts/extract-template-family.ts:77-78` or `writer-extractor.ts:212`, and reuse an exported helper if one exists.
  - **landing** (`landing-page.md`): ordered `##` headings and the `**Page Title:**` line.
  - **pitch**: the JSON parses; the deep-equal of everything except `sections[].headline/body/narration`; and each of those three is a non-empty string.
  - **satellite** (each `*/04-content/`): per body, the sentinel count and the sorted dilutor link targets; per page, the frontmatter `title`.

  Kinds: `frontmatter_changed`, `section_markers_changed`, `metadata_delimiter`, `approved_text_changed`, `heading_changed`, `page_title_changed`, `structured_field_changed`, `prose_field_empty`, `link_sentinel_changed`, `link_targets_changed`, `title_changed`, `page_missing`.
  - Parse with existing deps (yaml is installed; use the frontmatter helper already used by the satellite scripts, `parseMarkdownDocument`, when it fits).

## 5. Do-not, reasons and exceptions

- Do not edit any writer skill, writer brief, blueprint, `contracts-verify.ts` or pin test. Those belong to other units or leaves, and parallel workers would conflict. Exception: none.
- Do not add a `produces` entry. A `content_path` key would silently replace write-content as the producer (`generate-skill-deps.ts:64-89`). Exception: none.
- Do not copy writer-brief prose into the skill. The plan requires one home for the rule. Exception: a path plus a one-line pointer.
- Do not add fallbacks, broad try/catch or a restore step. Repo rules forbid them. Exception: none.
- If an interface above conflicts with the live code (for example, a validator rejects a frontmatter key), return a mismatch with evidence instead of changing scope. Exception: a revised brief from A.

These exclusions protect sibling units, keep the producer graph honest and follow the repo's error rules. The only exception is a revised brief from A.

## 6. Ordered steps

1. Write `review-copy-edit.test.ts` first (criterion 5). It should go red because the script is missing.
2. Write `check-review-edit.ts` until the test is green. Then show the deliberate breaks are red, which they are by construction.
3. Write SKILL.md, quickref and the four lane subroutines (criteria 1 and 3).
4. Run the scans, `generate:deps` and the changed-tests command. Commit with the message `feat(writing): write-review-copy skill reviews finished copy in place (U1)`.

Advisory size: about 8 files and under 40 turns.

## 7. Commands

```sh
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && AKROGON_BASE=d112fde3ade107402c0655d4e1670fa62ac36ae1 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
bun test --isolate .claude/hooks/tests/review-copy-edit.test.ts
bun run skills:scan && bun run sections:scan && bun run skills:typecheck && bun run generate:deps
```

## 8. Done-when, evidence and report

All criteria have pasted results, and one commit is on your worktree. This commit adds a new test file, so it needs no `Test-Change` trailer. Add no co-author line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
