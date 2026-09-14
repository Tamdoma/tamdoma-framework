# Brief: frontmatter-evidence-inputs

## What
Review every subroutine document under `.claude/skills/*/subroutines/` and declare each path-typed evidence or reference input it reads in YAML frontmatter `inputs`, so `resolveEffectiveInputManifest` (`validate-handoff-schema.ts:1169`, via `subroutine-registry.ts:150-161`) requires it. The review is done by the implementing agent per file with a one-line rationale per declared key in the leaf report. Rules (B): a subroutine manifest replaces the skill manifest for that entry (`:1179`), so a new frontmatter block must carry the complete effective contract the subroutine needs, including inherited prerequisites such as `phase_handoff_path`, variants and one-of groups; an evidence input read under a condition expressible by `variants.when` (equality or membership of a handoff field or another input's value, `:705-712`; presence is not a supported predicate) is declared required inside that variant, never as an optional entry with the condition in prose; an evidence input read under any other condition, including presence of another input or content-dependent conditions, is declared required (B). The variant resolver is not changed. Start with `test-verify/subroutines/verify/proper-noun-consistency.md` (`proper_noun_evidence_path`). Extend `scan-skill-shape.ts` with one mechanical rule: every subroutine frontmatter `inputs` entry has a `key`, a `type` and a description (B: no catalog-table check, since catalog cells are prose). Run `bun run generate:deps`; a no-change result is valid because the producer map iterates `contract.produces` (B). Outcome: dispatching a route whose subroutine needs an evidence file blocks at validation when the file is not supplied.

## Why
Only frontmatter inputs reach the effective manifest. The proper-noun check names its evidence file in prose only, so it is never required, never in the producer map, and the worker improvises. Prose cannot be parsed mechanically, so declarations need an agent pass once and a mechanical shape check after.

## Operator inputs
None.

## Done-criteria
1. `proper-noun-consistency.md` has frontmatter declaring `proper_noun_evidence_path` (type path) and `phase_handoff_path`; a handoff on a route containing it without the evidence input fails validation with `Missing required input: proper_noun_evidence_path`, and a single-entry `resolveEffectiveInputManifest` call for the route `[verify/proper-noun-consistency]` alone lists both keys, so retention is proven before any union (B).
2. For every subroutine given new frontmatter, a single-entry effective-manifest assertion checks its inherited prerequisites, variants and one-of groups; a multi-entry route test then shows the union (B).
3. A variant-declared evidence input is required when its `when` condition holds and absent-tolerant when it does not (two tests, B).
4. The leaf report lists every subroutine reviewed with declared keys and a rationale; no subroutine is skipped.
5. The scanner rule fails on a fixture subroutine whose frontmatter input lacks a `type`, and passes the shipped set (test in `scan-skill-shape.test.ts`, B).
6. `git diff --stat -- .claude/workflow/skill-dependencies.yaml` shows only generated changes or nothing (B).
7. `bun run skills:scan`, `bun run hooks:selftest` exit 0.
