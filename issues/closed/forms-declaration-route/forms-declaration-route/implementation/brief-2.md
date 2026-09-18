# Brief 2: five blueprints gain development-forms-declaration

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/forms-declaration-route`

## 1. Goal

Insert the `development-forms-declaration` step between `development-page-assembly-finalize` and `development-render-verify` in all five blueprint files, with Phase Index and Phase Contracts tables updated (plan D4). Depends on brief 1's route existing in `dev-build-astro/SKILL.md` (`routes: finalize/forms-declaration`).

## 2. Numbered acceptance criteria

1. Each of the four real blueprints — `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — gains a frontmatter `phases:` entry placed immediately after `development-page-assembly-finalize` and before `development-render-verify`:
   ```yaml
   - name: development-forms-declaration
     skill: dev-build-astro
     checkpoint: false
     scope: forms-declaration
     route: finalize/forms-declaration
   ```
2. Each real blueprint's Phase Index table gains a row for `development-forms-declaration` (skill `dev-build-astro`, type matching the file's convention for dev-build-astro finalize rows, checkpoint `No`), numbered per that file's local convention (insert and renumber, or use the file's existing sub-numbering style — match what the file already does).
3. In each real blueprint's Phase Contracts `### Blocking` table: the existing `*-page-render-handoff` row's `produced_by` changes from `development-page-assembly-finalize` to `development-forms-declaration` (handoff-schema rows name adjacent spawn boundaries), and a new row is added: `<prefix>-assembly-forms-handoff | development-page-assembly-finalize | development-forms-declaration | - | - | handoff-schema | hook | validate-handoff-schema | <code> | .claude/hooks/validation/validate-handoff-schema.ts` with code `PCC-LBW-030`, `PCC-NBW-041`, `PCC-ECOM-041`, `PCC-LAND-030` respectively.
4. `.claude/workspaces/global/blueprints/_template.md` gains the same step in its example `phases:` block between `development-page-assembly-finalize` and `development-render-verify` (with `checkpoint: false`); its placeholder contract table is untouched.
5. `bun run contracts:verify` passes: no `unclassified-phase`, `unknown-phase`, `malformed-row`, or `duplicate-failure-code` findings on the edited files.
6. Rows whose `produced_by`/`consumed_by` are artifact endpoints (`image-slot-coverage`, `consent-lifecycle-closure`, `nav-render-coverage`, `rendered-output-omission-example`, `meta-slice-omission-example`, `site-annotation-proof`) keep `development-page-assembly-finalize`/`development-render-verify` — do NOT retarget them.

## 3. Read-first list

- `.claude/workspaces/website/blueprints/local-business-website.md` — phases (:144-170), Phase Index (:465-505), Phase Contracts (:1438-1495).
- `.claude/workspaces/website/blueprints/national-brand-website.md` — phases (:140-165), index (:455-490), contracts (:1460-1490).
- `.claude/workspaces/website/blueprints/ecommerce-website.md` — phases (:140-165), index (:455-490), contracts (:1375-1405).
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — phases (:110-130), index (:280-315), contracts (:1178-1230).
- `.claude/workspaces/global/blueprints/_template.md` — example phases (:75-105).
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts` — `checkUnclassifiedPhases` (:396-434): every phase must appear in exactly one classification category; blocking rows classify both endpoints.
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Five files, same three-part edit each (template: one part). The step YAML is verbatim from criterion 1. Contract row shape is verbatim from criterion 3. Phase Index row format follows each file's existing columns (LBW: `| # | YAML Name | Skill | Type | Checkpoint |`; LAND has an extra column — read the header before editing).

## 5. Do-not, reasons and exceptions

- Do NOT renumber or reorder unrelated phases or rows — minimal diff.
- Do NOT retarget artifact-endpoint rows (criterion 6) — their endpoints describe artifact flow, not spawn adjacency.
- Do NOT add `inputs:` to the new step — `form_entries_log` is supplied by the orchestrator at dispatch from the finalize log; blueprint inputs are static paths only.
- Do NOT touch `_template.md`'s contract table — it is placeholders, not real phases.
- Do NOT edit skills, hooks, or tests — other units own those.
- Do NOT write anything under `issues/` in the worktree.
- Return a mismatch with evidence to the plan author instead of changing scope; the exception is a revised brief from B authorizing that change.

Restated: exclusions keep the diff to the five named files and the locked step/row shapes; only a revised brief from B authorizes otherwise.

## 6. Ordered steps

1. Read each file's phases block, Phase Index header, and contract table before editing. (criteria 1-3)
2. Edit `local-business-website.md` (criteria 1-3, PCC-LBW-030).
3. Edit `national-brand-website.md` (PCC-NBW-041).
4. Edit `ecommerce-website.md` (PCC-ECOM-041).
5. Edit `advertising-landing-page.md` (PCC-LAND-030).
6. Edit `_template.md` example phases block (criterion 4).
7. Run the section-7 command; paste results. If `contracts:verify` reports findings on the edited files, fix and rerun. (criterion 5)

Advisory size: 5 files, under 25 turns.

## 7. Commands

```
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

with `AKROGON_BASE=3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65`.

## 8. Done-when, evidence and report

All six criteria hold; `contracts:verify` output pasted clean for the edited files.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
