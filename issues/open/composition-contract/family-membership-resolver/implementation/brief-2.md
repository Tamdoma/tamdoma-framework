# Brief 2: planner handoff, composer reads, composition `pages[]`, finalize gate

## 1. Goal

Make the planner hand the composer the complete member list (plan D5, design leaf-architecture): template manifest units gain `members`, `design-compose-batch` reads them, template compositions gain `pages[]`, and the finalize validator runs the complete-assignment check via the new resolver CLI.

## 2. Numbered acceptance criteria

1. `page-planner.md` instructs writing `members: [{ unit_id, route, source_ref }]` per `unit_type: template` manifest unit — every member of the family, complete, beside `content_files` (which stays the 2-3 shape samples). `unit_id` is the writer `units[].unit_id`; `route`/`source_ref` come from the writer manifest unit (`route`, `path`).
2. `page-planner.md` `template_types` plan-YAML block carries the full member list per type so the manifest step can fill `members`.
3. `design-compose-batch/SKILL.md` `batch.reads.create` gains `members` (member `source_ref` paths are read by the composer worker on create).
4. `template-composition.md` Step 5 example JSON gains `"pages": [...]` listing every member unit_id; the doc states `pages` is authoritative family membership joined on writer `unit_id`, and `content_files` remains samples only.
5. `kit/contracts.md` `pages` required-field line states the entries are writer `units[].unit_id` values.
6. `composition-validator.md` gains a Gate (first gate) running `bun .claude/skills/_shared/scripts/family-membership.ts check --compositions <output_path> --writer-manifest <writer manifest.yaml> --secondary <secondary unit ids file>`; any error is a HALT naming the error and routed producer. Document that `--secondary` comes from `ia_pages` rows with `pageType: SECONDARY` and that a missing composition never counts as SECONDARY.
7. `design-create-compositions/SKILL.md` Step 5 names the assignment check and its rerun-on-consumed-revision requirement; grep the skill for membership/`page_type` claims and fix stale lines in scope.
8. Tests: `bun test --isolate ./.claude/hooks/tests/` contract/doc-grep tests that cover these files still pass (`contracts:verify`, `hooks:parity`). These are doc edits — no new test files needed; green existing checks are the proof.

## 3. Read-first

- `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md` (`template_types` ~:97-105, `content_files` ~:171, manifest example ~:117-175, Check Batch Fit ~:200-220)
- `.claude/skills/design-compose-batch/SKILL.md` (:15-24 frontmatter `batch.reads`, Turn 1 work rules)
- `.claude/skills/design-create-compositions/subroutines/build/template-composition.md` (:41-70 inputs/Step 1, :184-220 Step 5)
- `.claude/skills/design-create-compositions/kit/contracts.md` :160-180
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` (:8-20 inputs incl. `ia_pages`, :55-70 Gate 1, :204-207, :246-265)
- `.claude/skills/design-create-compositions/SKILL.md` (:200-210, :340-395 Step 5)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owns (no other worker touches):
- `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md`
- `.claude/skills/design-compose-batch/SKILL.md`
- `.claude/skills/design-create-compositions/subroutines/build/template-composition.md`
- `.claude/skills/design-create-compositions/kit/contracts.md`
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`
- `.claude/skills/design-create-compositions/SKILL.md`

Interface contract (parallel worker implements it; write docs against this CLI, do not implement it):
`bun .claude/skills/_shared/scripts/family-membership.ts check --compositions <dir with custom/ and templates/> --writer-manifest <manifest.yaml> --secondary <file, one unit_id per line>` → exit 0, JSON `{families, custom, secondary}` on stdout; exit 1 with JSON error list `{error, unit, producer, detail}[]` on stderr. Error names: `FAMILY_MEMBER_NO_WRITER_PAGE` (composer), `UNASSIGNED_PAGE` (planner), `UNIT_NO_ARTIFACT_NO_ASSIGNMENT` (writer), `PAGE_IN_TWO_FAMILIES` (composer), `CUSTOM_AND_FAMILY` (composer), `DUPLICATE_UNIT_ID` (writer), `DUPLICATE_ROUTE` (writer), `EMPTY_FAMILY` (composer). Census = writer `units[]`; units marked `generated:` are excluded (generated 404/thank-you/form-error keep their finalize producer); a writer-authored 404 without `generated` and without assignment fails.

`members` item shape: `{ unit_id, route, source_ref }` where `source_ref` is the member's writer content path (`units[].path`).

## 5. Do-not

- Do not implement the resolver; docs reference the CLI above only.
- Do not change `batch-lane.ts`, `batch-size-fit.ts`, `check-batch-reads.ts`.
- Do not touch `content_files` semantics — it stays the 2-3 sample list; membership completeness lives in `members`.
- Do not edit dev-build-astro files — another worker owns those.
- Keep diffs surgical; no reformatting, no prose rewrites outside the changed contract lines.
- Restating: owned docs only; contradictions return as mismatch with evidence.

## 6. Ordered steps

1. `page-planner.md`: `template_types` block gains `members`; manifest template unit gains `members`; note under Check Batch Fit that `members` entries enlarge `work.items` so an oversized family is refused/split by fit with its named reason, never trimmed to samples.
2. `design-compose-batch/SKILL.md`: `reads.create` gains `members`.
3. `template-composition.md` Step 5 example gains `pages`; one line in inputs/steps saying member content files are read via `members[].source_ref` for census/completeness reference while shape sampling stays on `content_files`.
4. `contracts.md`: tighten the `pages` line to writer `unit_id` join.
5. `composition-validator.md`: new assignment gate (Gate 0 or first gate) with the exact CLI, `--secondary` provenance, and error→producer routing table.
6. `design-create-compositions/SKILL.md`: Step 5 + any stale `page_type`-membership prose (grep `page_type|pageType|membership|template type` in the skill dir, fix only membership-authority claims in scope).
7. Run the commands below; commit one commit.

Advisory size: 6 files, under 40 turns.

## 7. Commands

- `bun install` first in your worktree.
- Changed-tests: `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Changed docs consistent with the CLI contract above; checks green; commit ID returned; report ends with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
