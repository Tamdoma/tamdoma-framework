# Seeded Issue

## User Intent Snapshot

Make every first writer of a phase output directory dispatchable without relying on fixture code to pre-create its destination.

## Observed Symptom

The `output-directory-preexistence` issue found one concrete instance: `seo/technical-seo-audit:seo-analysis` consumes its future output directory as a required existing `path`, even though the first artifact inside that directory is written during the phase. The observed instance needed a bespoke crawl-closeout owner to make dispatch honest.

## Expected Behavior

The framework vocabulary and lifecycle make directory ownership explicit wherever a phase's first writer requires its destination to exist before dispatch.

## Why This Is Systemic

Any future phase that declares its own not-yet-created output directory as a required existing input can repeat the same undispatchable contract. Generic shipped-phase tests currently fabricate required paths and therefore cannot reveal the missing owner.

## Scope Of The Problem

- Define the general ownership model for output directories required as phase inputs.
- Decide where ownership is declared and how honest-flow verification proves it.
- Preserve strict required-path existence validation.

## Recommended Direction

Consult the framework's input/output vocabulary and phase-contract machinery before choosing between an explicit producer declaration, a pre-dispatch preparation step, or another single owner. Do not infer a framework-wide implementation from the SEO-specific crawl-closeout solution.

## Acceptance Criteria

1. The general contract identifies one named owner and timing rule for first-writer output directories.
2. Verification detects a missing owner without fabricating the required directory.
3. Existing required-path validation remains strict.

## Constraints And Exclusions

- This seed proposes no code.
- Do not reclassify required paths or weaken existence validation.
- Treat `output-directory-preexistence` as the observed instance, not as a universal implementation prescription.

## Grounding Anchors

- `.claude/docs/llm-context.md`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/hooks/tests/test-blueprint-output-declarations.ts`
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md`
