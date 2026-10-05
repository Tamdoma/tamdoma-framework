# Brief 2 — callers, boilerplate and ownership record (W1-B)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/component-build-split-u2

## 1. Goal

Wire the new `component-build` route into the five blueprints, sanction self-ending entries in the shared dispatch contract, map the prohibitions library onto the page-assembly worker, and write the subroutine ownership record — plan D5, D10, D11 and done-criteria 4, 5, 6.

## 2. Acceptance criteria

- AC1. Each of these five files has `route: component-build` added to its `development-component-build` phase (same indentation level as its `scope:`/`skill:` keys):
  - `.claude/workspaces/website/blueprints/local-business-website.md`
  - `.claude/workspaces/website/blueprints/national-brand-website.md`
  - `.claude/workspaces/website/blueprints/ecommerce-website.md`
  - `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
  - `.claude/workspaces/global/blueprints/_template.md`
- AC2. `.claude/skills/_shared/common-boilerplate.md` Dispatch Contract required-behavior list gains exactly one sentence stating that a resolved route entry may end itself through its own written guard and must log that it did.
- AC3. `.claude/skills/dev-assemble-batch/SKILL.md` frontmatter `batch.libraries` gains `libraries/prohibitions.md` (parent-relative path, after the existing `libraries/` entries, before `../_shared/...`).
- AC4. `.claude/skills/dev-build-astro/kit/contracts.md:336` retargets its consumer reference from `subroutines/finalize/content-extraction-finalize.md` to `subroutines/finalize/coverage.md` (the step now owning the hero field gate).
- AC5. New file `.claude/skills/dev-build-astro/kit/ownership-record.md` holds one row per subroutine id listed below, columns: `id | fresh owner | resumed owner | offer-scoped owner | evidence`. Evidence column cites the named D&R log where one proves the row, else `skill text` — never invent run-log evidence.
- AC6. `bun run contracts:verify` and `bun run hooks:parity` exit 0 from the worktree.

## 3. Read-first

- `ponytail.md` in the skill folder.
- `.claude/workspaces/website/blueprints/local-business-website.md:125-180` — phase YAML shape (route placement pattern: e.g. line `route: data-extraction-prep` two lines above the target phase).
- `.claude/skills/_shared/common-boilerplate.md:80-92` — the Dispatch Contract bullet list the sentence joins.
- `.claude/skills/dev-assemble-batch/SKILL.md:15-24` — `batch.libraries`.
- `.claude/skills/dev-build-astro/kit/contracts.md:330-340` — consumer ref.
- `.claude/skills/dev-build-astro/SKILL.md` `## Subroutines` catalog — canonical id list (source of record for row coverage; the names below assume the sibling unit's additions).
- Evidence logs (read-only): `/home/ivan/Work/personal/Net Reach Consulting/D & R Maintenance & Office Cleaning/.spec/workspaces/website/logs/development/dev-build-astro/2026-09-09-dr-maintenance-{data-extraction-prep,component-library-analysis,component-build-c1,component-build-c2,data-extraction-finalize}.md`, `2026-09-10-dr-maintenance-{page-assembly-prep,page-assembly-finalize}.md`.

## 4. Change list and interfaces

Owned paths: the five blueprint files, `.claude/skills/_shared/common-boilerplate.md`, `.claude/skills/dev-assemble-batch/SKILL.md`, `.claude/skills/dev-build-astro/kit/contracts.md`, `.claude/skills/dev-build-astro/kit/ownership-record.md` (new). No shared test resource, no prerequisite unit (wave 1). Sibling unit W1-A owns the SKILL.md catalog and subroutine files — do not edit them.

Phase edits: `development-component-build` currently reads:

```yaml
  - name: development-component-build
    skill: dev-build-astro
    checkpoint: false
    scope: component-build
```

Add `route: component-build` after `scope:` (or after `skill:`/`scope:` wherever the file's other phases put `route:` — match that file's convention; in local-business `route:` follows `scope:`).

ownership-record.md shape (frontmatter-free doc under `kit/`; brief title + one intro line naming the routes, then the table):

Rows required (one per subroutine id — the post-split catalog):
- Existing: `phases/environment-check`, `phases/font-setup`, `phases/mockup-analysis`, `phases/component-library-analysis`, `phases/component-build`, `phases/content-extraction`, `phases/page-assembly`, `phases/build-mockup`, `phases/plugin-dependency-setup`, `phases/media-asset-integration`, `phases/image-prop-wiring`, `phases/team-data-integration`, `phases/build-verify`, `phases/version-migration`, `phases/whole-skill-default`, `prep/offer-reservation`, `prep/shared-data-prepass`, `prep/compute-content-batch-assignments`, `prep/compute-batch-assignments`, `finalize/page-assembly-finalize`, `finalize/forms-declaration`, `targeted/apply-change`, `targeted/apply-site-annotations`, `targeted/failing-checks`, `targeted/missing-fields`, `analytics/apply-config`, `analytics/consent-lifecycle`, `analytics/ga4-direct`, `analytics/gtm`
- New: `phases/setup`, `phases/tailwind-setup`, `phases/content-collections`, `phases/content-rendering-helpers`, `phases/layouts`, `phases/islands`, `phases/fidelity-gate`, `phases/pre-page-gate`, `phases/post-build-gate`, `finalize/completion-check`, `finalize/coverage`

Owner values = the blueprint phase name that runs it (`development-data-extraction-prep`, `development-component-build`, `development-data-extraction-finalize`, `development-page-assembly-prep`, `development-page-assembly`, `development-page-assembly-finalize`) or `default/direct` for whole-skill, mockup-analysis, build-mockup, version-migration, targeted/*, analytics/*, forms-declaration (`development-forms-declaration`), content-extraction (batch workers → `development-data-extraction`), page-assembly (`development-page-assembly` workers), whole-skill-default (`default route / direct mode`).

Evidence column examples (use the actual log filename, e.g. `2026-09-10-dr-maintenance-page-assembly-prep.md`):
- phases/environment-check → D&R: prep, c1, c2 logs (ran in all three)
- phases/font-setup → D&R: c1, c2 (ran inside component build)
- phases/component-library-analysis, phases/component-build, phases/content-rendering-helpers (markdown.ts created in c1) → D&R c1/c2
- phases/media-asset-integration, phases/team-data-integration (skipped but invoked), finalize/completion-check, finalize/coverage → D&R data-extraction-finalize log
- phases/plugin-dependency-setup (Step 1b plugin check), phases/layouts (Step 2 BaseLayout), prep/compute-batch-assignments → D&R page-assembly-prep log
- finalize/page-assembly-finalize, phases/build-verify (`npx astro build` in the afinalize log) → D&R page-assembly-finalize log
- prep/compute-content-batch-assignments → D&R data-extraction-prep log (Step 3)
- Everything else → `skill text`

Resumed and offer-scoped columns: same owner as fresh unless the subroutine's own text says otherwise; rows for `prep/offer-reservation`/`phases/setup`/guarded entries note `guarded self-end (skill text)`; evidence column for these columns is `skill text` per design (D&R proves the old run only).

## 5. Do-not, reasons and exceptions

- Do NOT add `inputs:` to blueprint phases — criterion 4 names only the route line.
- Do NOT edit `dev-build-astro/SKILL.md`, any `subroutines/` file, tests, or `dev-extract-batch` — sibling units own them.
- Do NOT touch `.claude/hooks/` source.
- Do NOT invent log evidence — cite `skill text` where no log proves a row.
- Do NOT add more than the one sanctioned sentence to common-boilerplate.
- A conflict returns a mismatch with evidence; the exception is a revised brief.

## 6. Ordered steps

1. Read the local-business phase YAML region, then apply the `route:` edit to all five blueprint files (AC1).
2. Insert the boilerplate sentence into the required-behavior bullet list, after the "Resolved route with entries" bullet (AC2). Suggested: `A resolved route entry may end itself through its own written guard; when it does, the run must log the guard's result.` — adapt only to keep it one sentence and consistent with the list's phrasing.
3. Add `libraries/prohibitions.md` to `batch.libraries` (AC3).
4. Retarget `kit/contracts.md:336` (AC4).
5. Write `kit/ownership-record.md` covering every row above (AC5). Verify no row is missed by diffing against the catalog list when done.
6. Run `bun run contracts:verify && bun run hooks:parity` (AC6). Commit `feat(blueprints): route development-component-build + ownership record`.

Advisory size: 6 files + 1 new, ~20 turns.

## 7. Commands

```bash
export AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All ACs pass; both commands exit 0; commit lands on worktree HEAD. No `Test-Change:` trailer (no test files owned).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
