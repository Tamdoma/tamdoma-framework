# Position

The implementation should be a narrow resolver-and-fixture change that carries the finalized planning decision into code without inventing a parallel artifact model. The current implementation brief is still mostly scaffold text, but the synthesized planning brief has resolved the missing decision: add typed logical artifact tokens for `test-verify` rows only, keep validation shape-only, reuse the existing `unresolved-*` findings, and fixture-lock the mixed path/logical acceptance behavior.

The live resolver already has the right insertion point. `BlockingRow` carries `enforced_by`, `source_artifact`, and `consumer_artifact`, and `checkArtifactPair` receives the whole row after the normal blocking-row validation path, so the change can live inside `checkArtifactPair` without parser, table, or call-site edits (`.claude/workflow/scripts/contracts-verify.ts`). `normalizeReportPath` trims and normalizes slashes but does not disturb `handoff:` / `runtime:` prefixes or the `->` separator, so the token predicates can run on the same normalized values already used for path resolution (`.claude/workflow/scripts/contracts-verify.ts`).

The implementation should add small, pure predicate helpers near `checkArtifactPair`: one source predicate for `handoff:<snake_case>(-><snake_case>)*`, one consumer predicate for `runtime:<kebab-case>`, plus derived booleans scoped by `row.enforced_by === 'test-verify'`. Accepted logical cells should be skipped only by the existing disk-resolution checks; `empty-artifact-cell` and sentinel asymmetry should stay exactly where they are. That keeps malformed tokens and out-of-gate tokens flowing to the existing `unresolved-source-artifact` / `unresolved-consumer-artifact` findings, as planning decided (`.claude/workflow/scripts/contracts-verify.ts`).

The fixture work should extend the current T-numbered contract tests directly beside T17-T20 because those cases already own artifact-cell behavior and use the same `contracts()` helper. The four added cases should prove: logical/logical `test-verify` rows pass, malformed logical tokens fail, logical tokens outside `test-verify` fail, and a real path plus `runtime:` on a `test-verify` row passes (`.claude/hooks/tests/test-contracts-verify.ts`).

# Recommended Direction

Implement the change in five lockstep edits:

1. In `.claude/workflow/scripts/contracts-verify.ts`, add typed logical artifact predicates and use them inside `checkArtifactPair`.
2. Update the three artifact-cell messages so they name all accepted states: path/path, `-`/`-`, and `test-verify` logical labels.
3. Rewrite the four image-slot-coverage blueprint rows from free text to `handoff:fidelity_sources->approved_image_sources` / `runtime:image-coverage-report`.
4. Update `_template.md`'s Phase Contracts authoring note to document the accepted artifact states and the `test-verify`-only logical-token rule.
5. Add the four regression fixtures and then run `bun run contracts:verify` plus `bun run framework:verify`.

I would not add a classifier enum, a new `CoverageFindingKind`, or subroutine frontmatter cross-checking. The `image-coverage` subroutine documents optional `approved_image_sources` and emits/consumes report data through prose, not machine-readable `inputs` / `outputs_written`, so cross-checking would expand the issue into subroutine metadata design instead of fixing the resolver mismatch (`.claude/skills/test-verify/subroutines/verify/image-coverage.md`).

# Risks

- **Message/test drift.** If the messages are updated without adding malformed and out-of-gate fixtures, a future refactor can make bad logical tokens fail for the wrong reason while still looking green.
- **Over-broad acceptance.** The predicates must stay side-specific. A generic `logical:` escape hatch would preserve less provenance than the planning decision requires and would make the authoring note harder to enforce.
- **Accidental pairing rewrite.** The current pairing check only rejects sentinel asymmetry; path/logical acceptance on `test-verify` rows falls out of that existing non-sentinel behavior. Adding a new pair-class matrix would be more code and would contradict the synthesized decision unless the later implementation synthesis explicitly changes it (`.claude/workflow/scripts/contracts-verify.ts`).
- **Stale implementation brief.** The shared implementation plan still says several sections are pending planning decision. Synthesis should rewrite that plan before execution so `implement-issue` has one current contract instead of relying on this consultant file.

# Simpler Alternative

The only simpler alternative would be to normalize the four rows to `-` / `-`, because existing `test-verify` examples already use that shape. Planning explicitly excluded that path because it erases the provenance the operator wanted preserved, so it is not an acceptable implementation direction now.

# Checklist

- [ ] Keep edits scoped to `.claude/workflow/scripts/contracts-verify.ts`, `.claude/hooks/tests/test-contracts-verify.ts`, `.claude/workspaces/global/blueprints/_template.md`, and the four named blueprint rows.
- [ ] Add source and consumer logical-token predicates with explicit `RegExp` constants and typed boolean derivations.
- [ ] Gate logical acceptance on `row.enforced_by === 'test-verify'`.
- [ ] Skip `pathExists` only for accepted gated logical source/consumer cells.
- [ ] Preserve empty-cell findings, sentinel asymmetry findings, path/path acceptance, `-`/`-` acceptance, and non-`test-verify` path behavior.
- [ ] Keep malformed and out-of-gate logical tokens on the existing `unresolved-*` path; do not add a new finding kind.
- [ ] Update the paired-mismatch and unresolved-artifact messages in one pass.
- [ ] Rewrite exactly four `image-slot-coverage` rows and confirm with `rg "image-slot-coverage|handoff:fidelity_sources|runtime:image-coverage-report" .claude/workspaces`.
- [ ] Add four fixture cases next to T17-T20 and confirm the old artifact-cell tests still pass.
- [ ] Run `bun run contracts:verify`.
- [ ] Run `bun run framework:verify`.

## Rebuttal Addendum

Claude's implementation position is directionally correct and improves the execution contract in two places Codex's independent pass left too implicit.

First, Claude is right that the row rewrite is not a mechanical prefix operation. The live source cells include spaces around the arrow, while `normalizeReportPath` only trims the outer edges and normalizes slashes; it will not turn `handoff:fidelity_sources -> approved_image_sources` into the planned no-space token (`.claude/workflow/scripts/contracts-verify.ts`). Implementation synthesis should therefore state the rewrite as a typed-token replacement to `handoff:fidelity_sources->approved_image_sources`, not as "prepend `handoff:` to the existing prose."

Second, Claude is right that the two accept fixtures must be fully valid `test-verify` rows outside the artifact cells. `CROSS_CHECK_MATRIX['test-verify']` requires `blocks_at_kind: verification-phase` and evidence under `.claude/skills/test-verify/subroutines/verify/`, and the fixture tree already carries usable evidence files through `baseTree` (`.claude/workflow/scripts/contracts-verify.ts`; `.claude/hooks/tests/test-contracts-verify.ts`). If the accept rows miss those constraints, they can fail for unrelated verifier reasons and make the logical-token branch look broken.

The only implementation-style difference is Claude's preference for module-level regex constants used directly instead of single-use `isLogicalSource` / `isLogicalConsumer` wrappers. I accept that as the lower-complexity expression for this codebase because each predicate is used once, the surrounding verifier already uses module-level constants for validation tables, and named constants still keep the shapes visible (`.claude/workflow/scripts/contracts-verify.ts`). If synthesis keeps helper functions for readability, that is not a functional fork; the important contract is two side-specific shapes, gated in `checkArtifactPair`, with no classifier enum or new finding kind.

So the merged implementation plan should adopt Claude's added execution constraints while preserving the shared Codex/Claude spine: no parser changes, no new `CoverageFindingKind`, unchanged sentinel-only pairing check, four blueprint row rewrites, `_template.md` authoring note update, four fixture cases, then `bun run contracts:verify` and `bun run framework:verify`.

## Addendum Log

- 2026-06-08: Scaffold created during seed import.
- 2026-06-10: Codex independent implementation position added from the synthesized planning decision and live resolver/test surfaces.
- 2026-06-10: Codex rebuttal added; accepted Claude's fixture-validity and no-space token rewrite refinements, with no remaining functional fork.
