# Implementation Brief

Imported seed: `issues/P-draft-skill-path-resolution.md`
Issue root: `issues/P-draft-skill-path-resolution/`
Inherited decision context: `planning/plan.md`

## Inherited Intent Snapshot

**Requested change**
Route skill-owned worker scripts' handoff/repo-relative path-field resolution through the framework's single normalization surface so the canonical leading-slash form (`/.spec/...`, `/.claude/...`) resolves on-disk, instead of per-script raw `existsSync`/`join`/`resolve`.

**Execution outcome sought**
`content-quality-core.ts` and every audited offender resolve canonical leading-slash paths correctly on POSIX and Windows; one shared resolver owns the normalization; an end-to-end fixture proves a canonical orchestrator-emitted handoff is consumable; all existing fixtures still pass.

**Why this implementation matters now**
A real verification phase aborted with `MISSING_INPUT` against a correctly-formed handoff because the skill worker never stripped the leading slash. The next sibling worker handed a canonical path will fail identically until the discipline gap is closed.

**Constraints and exclusions**
- Path-resolution correction only — preserve all other behavior.
- Synthetic canonical artifacts only; no consumer-project specifics.
- Do not fold in content-rule calibration defects (separate seed).
- Do not adopt the consumer-side local patch as the framework fix.
- Do not introduce a second copy of the normalization logic.

**Complexity posture**
Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger**
Begins after planning synthesis approves Fork A (resolver home), Fork B (normalization semantics), Fork C (audit scope), and Fork D (fixture home).

## Implementation Scope

Carried from `planning/plan.md` deliverables. Finalized after planning synthesis.

- Shared canonical-form-aware repo-relative resolver in its approved home.
- `content-quality-core.ts` `resolveContentRoot` converted to the shared surface.
- Cross-skill audit artifact + offender conversion.
- End-to-end canonical-handoff fixture in the approved harness.

## Non-Goals

- Refactoring already-resolved-root filesystem calls.
- Changing the leading-slash convention.
- Content-rule calibration; consumer remediation.

## Deliverables

To be finalized at `I-draft`/`I-synth`. Seeded from the planning deliverables above.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Carried from `planning/claude.md` (silent fixture breakage, audit balloon, layer-coupling regression, second-copy drift, calibration over-reach). Re-confirmed against the synthesized planning decision before execution.

## Ordered Execution Structure

Pending the implementation independent positions and synthesis. Expected order: shared resolver → convert surfaced offender → re-run existing fixtures → audit + convert siblings → end-to-end fixture → typecheck/verify.

## Review Addendum

Pending implementation review.

## Regression Checklist

- [ ] All existing `test-content-quality` fixtures pass unchanged.
- [ ] No behavioral change beyond path resolution in any converted script.
- [ ] No second copy of the normalization logic.
- [ ] `bun run hooks:typecheck` clean.
- [ ] `bun run hooks:verify` clean.

## Rollout Notes

Pending. Low external-surface risk; internal path-resolution correction.

## Done Means

Pending finalization after planning approval; mirrors `planning/plan.md` "Done Means".

## Addendum Log

- Seeded during issue materialization from the imported portable seed and the planning brief. Implementation consultant positions pending.
