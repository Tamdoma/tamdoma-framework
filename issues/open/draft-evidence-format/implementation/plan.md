# Implementation Brief — draft-evidence-format

Inherited from `planning/plan.md`. This brief is not execution-ready until planning is approved and both implementation consultant positions plus rebuttals exist.

## Inherited Intent Snapshot

- **Requested change:** Loosen the proper-noun evidence reader to tolerate cosmetic markup, and make a genuinely unreadable evidence file halt loudly instead of degrading into a junk allowlist. Both changes in `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`.
- **Execution outcome sought:** `- **Name**: Dr. Jane Smith` parses identically to `- Name: Dr. Jane Smith`; a zero-usable-record file halts with `MISSING_INPUT` (exit 2) naming the path and expected format; covered by two new fixtures.
- **Why this implementation matters now:** A live blueprint run produced 40+ false `proper-noun-source` violations from a correctly-authored but cosmetically-formatted evidence file. The gate must fail loud, not confidently wrong.
- **Constraints and exclusions:** No LLM in the parse/validate/error path (`disable-model-invocation: true`). Cosmetic-only looseness — no structural relaxation, no fail-open, separator stays `:`. No consumer-file remediation. Docs/upstream deferred.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. (Here: strip a wrapper inside the existing reader; delete a junk fallback; enrich one message — no new modules.)
- **Execution trigger:** Run `implement-issue` once the issue reaches `I-ready`.

## Implementation Scope

To be finalized against the approved planning decision. Target surfaces: `markdownField` (`:286`) / `normalizeFieldKey` (`:293`); `recordsFromMarkdown` fallback (`:159-160`); `loadEvidenceRecords` halt message (`:68`); fixtures under `test/fixtures/proper-noun-*` and `test/run-fixtures.ts`.

## Non-Goals

Carried from `planning/plan.md`: no LLM, no structural relaxation, no fail-open, no consumer-file remediation, no documentation surface.

## Deliverables

Pending finalized implementation position. Anticipated: loosened reader, removed fallback, enriched halt message, one PASS fixture, one HALT fixture, fixture wiring.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pending finalized implementation position. Lead risk inherited from planning: fail-open from over-loosening.

## Ordered Execution Structure

Pending finalized implementation position.

## Review Addendum

Pending.

## Regression Checklist

- [ ] Existing `proper-noun-pass/` and `proper-noun-frontmatter-table-pass/` fixtures still pass.
- [ ] Gate stays deterministic; no model invocation introduced.
- [ ] Structural contract unchanged; no fail-open on genuinely absent names.

## Rollout Notes

Pending.

## Done Means

Pending finalized implementation position; inherits the planning `## Done Means`.

## Addendum Log

- 2026-06-30 — Implementation scaffold seeded during import; awaits planning approval.
