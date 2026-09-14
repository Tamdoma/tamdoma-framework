# Implementation brief-4: subroutine review — all remaining skills

## 1. Goal

Every path-typed evidence or reference input read by a subroutine outside the `test-*` skills is declared in that subroutine's frontmatter `inputs`. Plan D2.

## 2. Acceptance criteria

1. Every `.md` under `subroutines/` is reviewed for: `admin-bootstrap-operator-ds` (8), `admin-satellite-network-decommission` (23), `arch-create-analytics-config` (16), `arch-create-ia` (15), `arch-create-wireframe` (8), `arch-design-landing-wireframe` (4), `cast-draft-changelog` (7), `cast-satellite-status-report` (12), `design-bootstrap-image-slots` (2), `design-create-components` (10), `design-create-compositions` (6), `design-create-design-system` (5), `design-create-mockup` (14), `design-pick-from-pool` (2), `dev-anonymize-dom` (3), `dev-build-astro` (28), `dev-build-redirects` (3), `dev-cf-domain-purchase` (15), `dev-cf-pages-deploy` (11), `dev-cf-workers-deploy` (15), `dev-cf-workers-setup` (6), `dev-create-pitch` (19), `dev-index-urls` (2), `dev-lens-connector` (8), `meta-create-blueprint` (4), `meta-create-extension` (4), `meta-create-skill` (3), `meta-update-skill-subroutines` (4), `write-content` (28), `write-draft-landing-copy` (11), `write-network-link-plan` (5), `write-satellite-content` (24), `write-satellite-publish-cadence` (19), plus `.claude/skills/_shared/subroutines/` (31) and `.claude/skills/_template/subroutines/` (3).
2. Each reviewed file either gains a correct `inputs:` block, has its existing `inputs:` extended, or is recorded as needing none — with a one-line rationale per file in the review table.
3. Placement rules: unconditional read → `required`; condition expressible as `variants.when` equality/membership on a handoff field or another input's value → `variants[].required`; any other condition (presence of another input, content-dependent) → `required`; read only when supplied → `optional`. Every entry has `key`, `type`, `description`.
4. A new `inputs:` block carries the complete contract for that entry: every inherited prerequisite the subroutine reads plus `variants`/`one_of` it participates in — a subroutine manifest replaces the skill manifest for that entry.
5. Review table written to `implementation/review-rest.md` in the worktree: one line per file — path, declared keys (or `none`), rationale.
6. `bun run skills:scan` exits 0 after the edits.

## 3. Read-first

- `issues/open/evidence-input-contracts/frontmatter-evidence-inputs/plan.md` (authoritative checkout)
- `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md` — existing `inputs:` + `one_of` shape
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` — existing `inputs:` shape
- `.claude/hooks/types/contracts.ts` — `InputManifest` shape
- Each skill's `SKILL.md` `inputs:` and `routes:` before judging its subroutines
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Subroutine `.md` files under the listed skills: frontmatter additions/extensions only.
- `implementation/review-rest.md` (worktree): the review table.
- `variants[].optional` exists in live YAML though the TS type under-models it; declare it when the read-conditional-optional case applies.
- `_shared`/`_template` subroutines are never routed; declare only when the doc reads a handoff-supplied path input, else record `none`.

## 5. Do-not, reasons and exceptions

- Do not declare non-path inputs: the brief scopes to path-typed evidence/reference inputs. Exception: a non-path input already inside an `inputs:` block you extend stays as-is.
- Do not declare output destinations (`log_path`, `deliverable_dir`, report paths) as inputs. Exception: a path the subroutine reads as input is an input.
- Do not declare repo-resident files read by fixed path. Exception: none.
- Do not copy the whole skill manifest into a subroutine: only what the subroutine reads. Exception: none.
- Do not weaken an existing `required` to `optional` or vice versa without recording why in the rationale. Exception: none.
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

## 6. Ordered steps

1. Read each skill's `SKILL.md` `inputs:` and `routes:` first.
2. Per subroutine file: read the doc, list path inputs it reads, decide per placement rules, edit frontmatter, append the table row.
3. After all files: `bun run skills:scan` (exit 0) and the commands below.

Advisory size: ~375 files reviewed, most read-only; under 80 turns.

## 7. Commands

- `bun run skills:scan`
- `AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec` then `bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All listed files reviewed, table complete, `skills:scan` exit 0, test_changed green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
