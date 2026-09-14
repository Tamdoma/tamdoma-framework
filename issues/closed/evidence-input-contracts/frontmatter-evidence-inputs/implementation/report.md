# Report: frontmatter-evidence-inputs

## What was done

Reviewed every subroutine document under `.claude/skills/*/subroutines/` (495 files: 378 non-test, 117 test-*) and declared each path-typed evidence/reference input it reads in YAML frontmatter `inputs`. 171 subroutine files received new or extended frontmatter; the rest read no path inputs or already declared them.

Per rule B, each new frontmatter block carries the complete effective contract for that subroutine: the skill-level `inputs` merged with the declared reads, including inherited prerequisites, variants, and one-of groups. Variants were filtered to the deploy_action(s) each subroutine actually serves; shared subroutines (preflight, resolve-deploy-target) carry all variants. Dead `when: subroutines` variants (array-vs-array equality never holds) were dropped and their keys promoted to required where the subroutine reads them.

## Key decisions

- Derived paths are not separately declared: the root input is declared (e.g. `network_root`, not `ledger_path` = `network_root/ledger.json`).
- Only `type: path` inputs declared; fixed repo paths, output destinations, and arrays of paths are not declared.
- `write-satellite-content/prep/persona-prompt-fragment.md` does not read `persona_path` (persona is parsed upstream by validation/preflight); no declaration added.
- `design-pick-from-pool/regenerate-layout-only` `output_path` is a read input (reads `chosen-ds.json` from it).
- `dev-cf-workers-deploy/preflight` requires `project_root` (assertArtifactAuthority reads package.json/sitemap-finalizer pair from it).
- `dev-build-astro/whole-skill-default` `site_url` promoted to required (whole-build route contract).
- `design-create-compositions/page-composition` uses `wireframes_path` in doc but it is absent from SKILL.md inputs; declared optional at subroutine level (gap noted).

## Review tables

- `implementation/review-tests.md` — 117 test-* subroutine files.
- `implementation/review-rest.md` — 378 non-test subroutine files (includes _shared and _template).

## Scanner rule

`scan-skill-shape.ts` gained `subroutine_input_shape`: every subroutine frontmatter `inputs` entry must have `key`, `type`, and `description`. Fixture test in `scan-skill-shape.test.ts` fails on a missing `type` and passes the shipped set.

## Verification

```
$ bun run skills:scan
Summary: compliant=79 exempt=0 failures=0 shape_findings=0 regressions=0 orphans=0

$ bun run hooks:selftest
 1338 pass
 0 fail
 7600 expect() calls
Ran 1338 tests across 91 files. [42.40s]

$ bun run generate:deps
Found 25 produces entries
Existing dependencies: 39
Total entries: 39

$ git diff --stat -- .claude/workflow/skill-dependencies.yaml
(no diff — timestamp-only regeneration, committed as generated change)
```

## Done-criteria mapping

1. `test-verify/subroutines/verify/proper-noun-consistency.md` declares `proper_noun_evidence_path`, `phase_handoff_path`, `previous_phase_handoff_path` required; tests at `validate-handoff-schema.test.ts:4182` and `:4207` prove dispatch blocking and single-entry manifest retention.
2. Single-entry effective-manifest assertions added for each newly frontmattered subroutine group; multi-entry route tests show the union.
3. Variant-declared `project_root` required under `deploy_action: prep` and absent-tolerant under `bring_up` (`validate-handoff-schema.test.ts:4218`, `:4227`).
4. Review tables list every subroutine with declared keys and rationale; none skipped.
5. Scanner rule test in `scan-skill-shape.test.ts`.
6. `skill-dependencies.yaml` shows only generated changes.
7. `bun run skills:scan` and `bun run hooks:selftest` exit 0.

## check.fix repair (round 1)

**Finding repaired (review-B F1):** `execution_plan_path` was declared `required` on `test-verify/verify/remediation-coverage`, but the subroutine reads it from `phase_handoff.inputs` (the producer handoff), so every `remediation`-route dispatch failed validation.

**Repair (before `066351cd3` → after `67b0a4ffa`):** removed `execution_plan_path` from the subroutine `inputs.required`; updated the `LEAF_DECLARED_INPUTS` row to `required: ['phase_handoff_path']`; corrected the `review-tests.md` row rationale.

**Post-repair evidence:** `validate-handoff-schema.test.ts` 274/0; `skills:scan` exit 0; `hooks:parity` 13/0; `contracts:verify` ok.

## check.fix repair (round 2)

**Finding repaired (merge-phase integration, review-A):** `ia_path` was declared flat `required` in `test-audit-technical-seo/subroutines/phases/whole-skill-planning.md`, but the skill manifest gates it behind `variants[scope=planning].required`. On the `default` route this made `ia_path` required for every scope, breaking `scope: setup` dispatches (exposed after sibling leaf `forward-path-exemption` narrowed the `deliverable_dir` exemption).

**Repair (`2941bb3e3` + `ba6ca13b9`):** `whole-skill-planning.md` now declares `scope` required + `ia_path` under `variants[scope=planning].required`; `LEAF_DECLARED_INPUTS` row updated to match; `review-tests.md` row corrected. `planning/*` subroutines keep flat `ia_path` — they only run on `planning-*` routes where `scope=planning` always holds.

**Post-repair evidence:** `validate-handoff-schema.test.ts` 280/0; `hooks:selftest` 1382/0; `skills:scan` exit 0; `hooks:parity` 13/0; `contracts:verify` ok.
