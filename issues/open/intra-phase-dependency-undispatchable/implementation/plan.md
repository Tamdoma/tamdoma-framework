# Implementation Brief

Seed: `issues/open/intra-phase-dependency-undispatchable.md`

## Inherited Intent Snapshot

**Requested change** — Pending planning synthesis. The planning phase must settle how intra-phase input provenance is expressed and verified before this brief is written.

**Execution outcome sought** — Pending planning synthesis.

**Why this implementation matters now** — Pending planning synthesis.

**Constraints and exclusions** — Inherited from `planning/plan.md`: no advisory existence checks, no placeholder artifacts, no change to the orchestrator-write guard, no blueprint splitting.

**Complexity posture** — Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger** — Pending planning approval and implementation synthesis.

## Ordered Execution Steps

Pending implementation synthesis.

## Concrete Target Surfaces

Pending implementation synthesis.

## Regression Sub-Checklists

Pending implementation synthesis.

## Verification Steps

Pending implementation synthesis.

## Acceptance Criteria

Pending implementation synthesis.

## Done Means

Pending implementation synthesis.

## Frozen Fork Brief - implementation-round2-01

Round-1 consultation resolved the implementation mechanics but left two choices that change observable behavior. This brief is neutral and frozen for both slots' round-2 responses. Each slot must recommend one disposition for each fork and explain how it preserves planning decisions D1-D10.

### Fork I1 — May the SEO fixture materialize the missing phase output directory?

**Unresolved choices**

- Materialize `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/` as the phase output root, while keeping `findings.json` absent. This permits a resolver-then-validator positive case now, but the test no longer reproduces the real pre-dispatch filesystem state and the D8 follow-up remains necessary.
- Do not materialize the directory. This preserves the real prior-phase state and keeps the end-to-end SEO criterion blocked until the D8 follow-up lands, while this issue's strictly-earlier exact-file provenance behavior is tested independently.

**Shared evidence**

- The crawl phase writes `seo/<site-slug>/crawls/<timestamp>/`; the analysis phase targets `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/`.
- Framework bootstrap creates the workspace `deliverables` root but not the analysis destination.
- Both analysis subroutines require `deliverable_dir` as an ordinary `type: path`; no strictly earlier selected subroutine produces it.
- Planning D8 says a negative result creates a follow-up defect and evaluates acceptance criterion 1 against real prior-phase artifacts rather than a fixture that pre-creates the missing directory.

**Round-1 claims classified unresolved**

- Slot A: "an output root is a true external prerequisite, a consumer read path is never one."
- Slot A: "do not create `findings.json`, and do not report acceptance criterion 1 as a passing real-run dispatch — record it as passing the resolver-then-validator sequence with the output root materialized and the D8 defect outstanding."
- Slot B: "It must not pre-create the directory and restate the criterion as passing, because that would hide the second undispatchable input instead of discharging the gate."

**Consequence to resolve** — whether the implementation plan may claim a positive SEO resolver-then-validator test before the output-directory-preexistence follow-up changes the real dispatch contract.

### Fork I2 — What does `draft()` do when a caller supplies both subroutines and an injected manifest?

**Unresolved choices**

- Reject the combination as a hard error. Production and acceptance callers cannot accidentally bypass attributed selection, but existing synthetic callers that intentionally combine both inputs must be changed.
- Treat the supplied manifest as an explicit injection override. Existing synthetic seams remain available, but a combined caller can intentionally bypass attributed selection and therefore must not be used as evidence that production selected-subroutine derivation works.

**Shared evidence**

- `ResolverInput` independently exposes `subroutines?: string[]` and `manifest?: InputManifest | null`.
- `draft()` currently consumes only `input.manifest`; `parseCliArgs` supplies the first selected subroutine's manifest.
- Existing resolver tests contain calls that supply both a selected subroutine and an injected manifest.
- Both slots agree that production CLI drafting must derive the full attributed selected manifest and that the acceptance test must exercise that production derivation.

**Round-1 claims classified unresolved**

- Slot A: "Supplying both must be a hard error in `draft`, not a silent precedence."
- Slot B: "when `input.manifest` is supplied, treat it as the explicit injection; otherwise, if subroutines are selected, derive the attributed merged selection inside `draft`; otherwise load/use the skill manifest."

**Consequence to resolve** — whether the exported resolver API preserves an explicit manifest-injection override or makes selected-subroutine derivation mandatory whenever a selection is present.

## Grounding Anchors

- `.claude/docs/reference-index.md` — configured lookup map for the resolver, validator, test, and SEO blueprint surfaces used during classification.
- `.claude/docs/llm-context.md` — vocabulary source for blueprint phases and selected subroutines.
- `.claude/docs/framework-overview.md` — verification contract for sandboxed hook tests.
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` — live source for the crawl and analysis destinations and selected subroutine order.
- `.claude/hooks/infrastructure/ensure-spec-exists.ts` — live source for workspace directory bootstrap depth.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — live producer manifest and declared `findings.json` output.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — live consumer manifest and analysis-directory declaration.
- `.claude/hooks/infrastructure/handoff-resolver.ts` — live source for `ResolverInput`, `draft()`, and CLI manifest selection.
- `.claude/hooks/tests/test-handoff-resolver.ts` — live source for combined subroutine/manifest callers and the resolver-then-validator harness.
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` — live source for the standing contract-test harness.
- `package.json` — live registration for the three existing focused hook suites.

## Doc/Code Tensions

- Planning D8's real-prior-artifact requirement conflicts with the proposed test strategy that materializes the absent analysis directory. Frozen as Fork I1.
- `ResolverInput` permits an injected manifest and selected subroutines simultaneously, while the planned production derivation needs a single authoritative selection source. Frozen as Fork I2.
- No additional doc/code tension was observed during round-2 classification.

## Addendum Log

- 2026-08-07 — Scaffolded during portable seed import. No implementation content until planning is approved.
- 2026-08-07 — Automatic round-2 classification found two real forks: SEO fixture materialization and resolver behavior for simultaneous subroutine selection plus manifest injection. Wrote `implementation-round2-01` as the shared frozen brief; placement, reporting, commands, snapshot timing, array behavior, and test registration did not qualify as remaining policy forks.
