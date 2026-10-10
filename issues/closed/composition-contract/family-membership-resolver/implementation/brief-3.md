# Brief 3: dev-build-astro instruction readers rewire to the resolver

## 1. Goal

Rewire every dev-build-astro instruction file that decides family membership (plan D8; design readers list). Membership comes from the resolver CLI output — template composition `pages[]`, explicit secondary list, writer `unit_id` join — never `page_type`, IA pageType, folder names or data files.

## 2. Numbered acceptance criteria

1. `compute-content-batch-assignments.md` Step 1 classifies pages from the resolver output: family = member of a `families` entry, custom = `custom` set, secondary = `secondary` set. `script_families` maps family name → its resolved member unit_ids (the work list `extract-template-family.ts` consumes).
2. `compute-content-batch-assignments.md` Step 2 no longer classifies by writer `page_type`; it joins manifest pages to resolved sets by `unit_id`/`slug`.
3. `compute-batch-assignments.md` (:51 area) gains/runs the resolver check before assembly enumeration; the rerun-on-consumed-revision rule is stated there (it runs before extraction dispatch).
4. `coverage.md` coverage scope = resolved member set (custom + family + secondary from the resolver), so a stale family data file cannot count as coverage for a moved member.
5. `page-assembly.md` file-strategy table and `getStaticPaths` guidance source membership from the resolved set (`pages[]` in the template composition drives the dynamic-route collection); folder/data-file scans never decide membership.
6. `whole-skill-default.md` (:356-370, :550-557, :896-897) reads writer `units[]` census and resolves membership through the resolver rather than `page_type` classification.
7. Resolver invocation is stated concretely once (the `family-membership.ts check` CLI below) and referenced by name elsewhere; each file states which inputs it passes (`--compositions`, `--writer-manifest`, `--secondary` source).
8. Doc-grep checks stay green: `contracts:verify`, `hooks:parity`.

## 3. Read-first

- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` (:39, :81-89 Step 1/Step 2, :105-110, :132-147 `script_families`/`manifest.yaml`, :157-200 fit)
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` (:40-60)
- `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md` (:50-80)
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` (:125-140 file strategy table, :300-315 getStaticPaths)
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (:350-375, :545-560, :890-900)
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` header + :526-579 (the CLI it documents — another worker rewires its internals; this brief only fixes the doc contract)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owns (no other worker touches):
- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md`
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`
- `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`
- `dev-build-astro/SKILL.md` and `dev-build-astro/kit/contracts.md` only where they state a membership/`page_type` claim contradicted by the resolver rule — grep first; if none, record "no stale claim" in the report.

Resolver CLI (parallel worker implements; doc against this):
`bun .claude/skills/_shared/scripts/family-membership.ts check --compositions <dir> --writer-manifest <manifest.yaml> --secondary <unit-id list file>` → exit 0 prints `{families: {type: [unit_id...]}, custom: [...], secondary: [...]}`; exit 1 prints named errors routed to producers. Errors: `FAMILY_MEMBER_NO_WRITER_PAGE`, `UNASSIGNED_PAGE`, `UNIT_NO_ARTIFACT_NO_ASSIGNMENT`, `PAGE_IN_TWO_FAMILIES`, `CUSTOM_AND_FAMILY`, `DUPLICATE_UNIT_ID`, `DUPLICATE_ROUTE`, `EMPTY_FAMILY`.

Source of `--secondary` at build time: the planner's `secondary_pages.pages` from page-planner plan YAML (state that; at finalize it is `ia_pages` SECONDARY rows — different owner, same list semantics).

Also state in `compute-content-batch-assignments.md` (it documents the extractor run): `extract-template-family.ts` takes `--members <json file>` = the resolved member list for that family plus `--writer-manifest`; it no longer scans `page_type` frontmatter.

## 5. Do-not

- Do not edit `extract-template-family.ts` or any `.js`/`.ts` — code rewires belong to another worker.
- Do not edit files under `design-create-compositions/` or `design-compose-batch/` — another worker owns them.
- Do not change the manifest.yaml `units[]` schema beyond what the membership fix requires (`script_families` values become resolver member lists).
- Keep diffs surgical.
- Restating: owned files only; contradictions return as mismatch with evidence.

## 6. Ordered steps

1. `compute-content-batch-assignments.md`: rewrite Step 1 classification around the resolver call; update Step 2 join and `script_families` semantics; add the extractor `--members` contract note.
2. `compute-batch-assignments.md`: resolver check step before assembly enumeration + consumed-revision rerun rule.
3. `coverage.md`: resolved-member scope line in Step 4.
4. `page-assembly.md`: file strategy + getStaticPaths sourcing.
5. `whole-skill-default.md`: three listed regions.
6. `dev-build-astro/SKILL.md`/`kit/contracts.md`: grep `page_type|pageType|membership`, fix stale claims only.
7. Run commands; commit one commit.

Advisory size: 5-7 files, under 45 turns.

## 7. Commands

- `bun install` first in your worktree.
- Changed-tests: `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All named regions rewired; checks green; commit ID returned; report ends with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
