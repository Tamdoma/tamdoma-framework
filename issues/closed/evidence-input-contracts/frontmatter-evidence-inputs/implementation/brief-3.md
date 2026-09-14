# Implementation brief-3: subroutine review — test-* skills

## 1. Goal

Every path-typed evidence or reference input read by a `test-*` skill subroutine is declared in that subroutine's frontmatter `inputs`. Plan D2, D3.

## 2. Acceptance criteria

1. Every `.md` under these `subroutines/` trees is reviewed: `test-verify` (14 files; `verify/proper-noun-consistency.md` may already be done by brief-1 — verify, don't duplicate), `test-content-quality` (3), `test-audit-backlink-portfolio` (34), `test-audit-deliverable` (6), `test-audit-journey-strategy` (21), `test-audit-satellite-network` (19), `test-audit-technical-seo` (20).
2. Each reviewed file either gains a correct `inputs:` block, has its existing `inputs:` extended, or is recorded as needing none — with a one-line rationale per file in the review table.
3. Declared entries follow placement rules: unconditional read → `required`; condition expressible as `variants.when` equality/membership on a handoff field or another input's value → `variants[].required`; any other condition (presence of another input, content-dependent) → `required`; read only when supplied → `optional`. Every entry has `key`, `type`, `description`.
4. A new `inputs:` block carries the complete contract for that entry: every inherited prerequisite the subroutine reads (e.g. `phase_handoff_path`) plus `variants`/`one_of` it participates in — a subroutine manifest replaces the skill manifest for that entry.
5. Review table written to `implementation/review-tests.md` in the worktree: one line per file — path, declared keys (or `none`), rationale.
6. `bun run skills:scan` exits 0 after the edits.

## 3. Read-first

- `issues/open/evidence-input-contracts/frontmatter-evidence-inputs/plan.md` (authoritative checkout) — D2/D3 expected declarations for `test-verify`
- `.claude/skills/test-verify/SKILL.md` — `inputs:` manifest and `routes:` map
- `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md` — existing frontmatter shape
- `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md` — conditional `proper_noun_evidence_path` case
- `.claude/hooks/types/contracts.ts` — `InputManifest` shape
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Subroutine `.md` files under the listed skills: frontmatter additions/extensions only.
- `implementation/review-tests.md` (worktree): the review table.
- Skill manifest `inputs:` for each skill: read it before judging a subroutine — inherited prerequisites come from there.
- `variants[].optional` exists in live YAML though the TS type under-models it; declare it when the read-conditional-optional case applies.

## 5. Do-not, reasons and exceptions

- Do not declare non-path inputs (arrays, strings, objects like `affected_files`, `operator_invariant_refs`): the brief scopes to path-typed evidence/reference inputs. Exception: a non-path input already inside an `inputs:` block you extend stays as-is.
- Do not declare output destinations (`log_path`, `deliverable_dir`, report paths) as inputs: they are outputs. Exception: a path the subroutine reads as input (e.g. `execution_plan_path` read from the apply-phase log) is an input.
- Do not declare repo-resident files the subroutine reads by fixed path (e.g. `.claude/skills/_shared/...` catalogs): only handoff-supplied inputs. Exception: none.
- Do not copy the whole skill manifest into a subroutine: only what the subroutine reads. Exception: none.
- Do not weaken an existing `required` to `optional` or vice versa without recording why in the rationale. Exception: none.
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

## 6. Ordered steps

1. Read each skill's `SKILL.md` `inputs:` and `routes:` first.
2. Per subroutine file: read the doc, list path inputs it reads, decide per placement rules, edit frontmatter, append the table row.
3. After all files: `bun run skills:scan` (exit 0) and the commands below.

Advisory size: ~117 files reviewed, most read-only; under 60 turns.

## 7. Commands

- `bun run skills:scan`
- `AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec` then `bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All listed files reviewed, table complete, `skills:scan` exit 0, test_changed green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
