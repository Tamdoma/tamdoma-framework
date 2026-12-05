# Q3 scaling: merged (A, B, C, D), 2026-12-05

Sources: q3-scale-{B,C,D}.md.

## Agreed
- Hand-kept list 2 is the scaling problem (B, C, D): 20 skills, 253 step rows, 301 step-library pairs; 239 listed but never named in the step text; 81-102 named but not listed (counts by method). The verify scanner `hooks/tests/scan-context-loading.ts` did not stop the drift and pushed authors to add rows (123 of 253 empty) (B F3). Adding one step touches five places today (B F4).
- Remove list 2; the step owns its libraries (B, C, D). Keep list 1 (`routes:`): it is the blueprint contract and holds order (B X2, D2).
- Keep kit quickref/contracts and `always` fixed in this change; audit separately (B, D).
- One check only: every declared library path exists; refuse naming step and path; never refuse on prose, growth or missing optional fields (B, C, D).
- Deletable: scan-context-loading.ts and its report, map arm of `skill-registry.ts:526-558`, map fixtures; `replay-injection.sh:93` updated (B, C, D). D: `contracts-verify.ts:307-318` checks mode, not list 2; keep.

## Differ
- How the step declares: B reads library paths from the step text. C and D use one explicit frontmatter field in the step (`libraries:` C, `preload:` D). D's counterexample: `arch-create-ia/subroutines/targeted/apply-change.md:24-27` names seven guides and reads one; B's own count: 36 of 240 references sit on "if/when/only" lines, and journey-strategy `reality-pr` would grow 19,871 -> 81,495 bytes. A takes the field: required-at-start is a different fact from mentioned, and the field holds only the first. Name: `libraries:` (C), matching the existing skill-level key.
- Migration: C, D copy all 301 pairs into the steps first (no silent drop), compare packets per route, then trim. B migrates by rewriting text. A takes C, D.
- Old consumers: D keeps reading the old map until old and new cannot be paired; B a one-line refusal naming the key and fix. A takes 7a: the loader reads an old `context_loading` block and prints one line naming the move, until the lean-ship-deletions release that removes it.

## Other scale limits (later forks)
- `whole-skill-default.md` catch-all steps restate phase steps (5 files, 121 KB; `route: default` 35 times in blueprints) (B X1).
- Ten loader lines per SKILL.md (792 lines in 78 files) (B X3).
- Batch writers copy parent text (11 batch skills) (C, D).
- No byte-identical library copies (B X4, D).

## Authoring files that change
Rulebook `workflow/skill-shape-contract.md`; `schemas/skill.schema.yaml:134-197`; `skills/_template/SKILL.md`; meta-create-skill kit templates, `libraries/skill-quickref.md`, `subroutines/phases/whole-skill-default.md`, its SKILL.md; meta-update-skill-subroutines kit spec template, schema, validate-schema, subroutine-file writer, skill-table updater, legacy migration, its SKILL.md; guides `guides/creating-skills.md`, `docs/creating-components.md`, `workflow/guides/skill-partitioning-migration.md`, `workflow/orchestrator/handoff-schema.md`, `_shared/subroutines/loading/kit-quickref.md`, `_shared/libraries/r1-r7-execution-method.md:459`; kit text in write-content and test-audit-technical-seo; meta-create-blueprint's own map (B, C, D).

## Research
- agent-ecosystem skill-validator README, 2026-10-18: paths in text count as references (B).
- Safeguard.sh, 2026-10-18: malformed YAML must fail, not fall back (C).
- WireCatLabs cli-docs #666, 2026-11-17: links resolve; readable is not required at startup (D).
