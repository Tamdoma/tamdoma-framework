# Position

The implementation brief is directionally execution-ready, but I would tighten the mechanics before this moves to `I-ready`. The core plan should stand: this umbrella is a documentation-only issue refresh under `issues/`, not a framework runtime change, and every refreshed sibling must be grounded in the merged Phase Contracts discipline rather than in pre-merge planning prose. Phase-boundary contract coverage is a blueprint-authored authoring discipline, and the verifier enforces table shape, phase classification, enum pairings, evidence paths, advisory literals, and related coverage findings; it does not infer that a runtime owner file has landed (`.claude/docs/concepts.md`, `.claude/workflow/scripts/contracts-verify.ts`).

The best implementation shape is a controlled prose migration with a hard preflight inventory, then small commits. The preflight inventory matters more than the template wording: the implementer must derive each sibling's `blueprint_path`, `target_phase`, `enforced_by`, `blocks_at_kind`, `canonical_evidence`, `CoverageFinding.kind` list, meta-skill gate, and promotion criterion from the sibling plan plus live blueprints and the verifier matrix, not from slug-shaped guesses (`.claude/docs/reference-index.md`, `.claude/workflow/scripts/contracts-verify.ts`). The implementation brief already points in that direction; I would add the conditional edit decisions to the same inventory so execution has one auditable source of truth before any sibling file is changed.

I did not read `implementation/claude.md` for this pass. This position is based on `implementation/plan.md`, inherited `planning/plan.md`, the reference index, vocabulary docs, the verifier, the orchestrator verification surface, and representative sibling issue state.

# Recommended Direction

Proceed with the synthesized implementation plan, with three implementation-phase tightenings:

1. Expand the preflight slot table into a full execution inventory before the first sibling edit. In addition to the Phase Contracts slots, include `planning_codex_rebuttal_substantive`, `implementation_plan_substantive`, and `implementation_claude_substantive`. The current sibling scan already shows some implementation briefs contain real-looking sections while others are mostly pending scaffolds, so recording that detector result up front will prevent accidental broad rewrites.

2. Treat the "12 commits" plan as "12 sibling refresh commits plus an explicit bookkeeping path." The brief also requires an umbrella `planning/plan.md` summary entry after end-of-umbrella verification. That cannot disappear into the existing 12 commits unless the final defer-note commit is amended after runtime gates, which would make the verification ordering fuzzy. My recommendation is to allow one final bookkeeping commit, `refresh-sibling-plans: umbrella-summary`, containing only the umbrella addendum-log count and exit-code parity record.

3. Make the implementation lifecycle wording precise: implementation should produce the refresh commits and mark this umbrella ready for checking; merge into `main` belongs to the later check/merge flow. The implementation brief can still define eventual done as "merged into main," but the execution operator should not bypass review-phase state just because the prose says the commits are "merged into main."

For the sibling edits themselves, keep the current hybrid approach. Use the recommended template as a default, but integrate required literals into existing sections instead of duplicating paragraphs when the sibling already has usable prose. That matches the Plan Editing Rule while preserving the literals that the verifier and future consultants actually depend on (`.claude/workflow/scripts/contracts-verify.ts`).

The per-sibling verification gate should stay diff-first: `git --no-pager diff -- issues/<slug>/`, no `codex.md`, no prefix changes, and grep for required literals. The runtime gates are valuable as final parity checks, but because this umbrella is prose under `issues/`, the primary regression risk is wrong file scope or wrong issue-state mutation, not TypeScript behavior. Deterministic deliverable verification, explicit `test-verify` phases, and framework verification are separate enforcement layers; this issue should not blur those layers in sibling prose (`.claude/workflow/orchestrator/verification.md`, `.claude/docs/concepts.md`).

# Risks

The largest risk is slot derivation drift. If a sibling plan is too sparse to identify the owning blueprint or target phase, the implementer should stop that sibling before committing rather than invent an `enforced_by` value. The verifier's `CROSS_CHECK_MATRIX` makes illegal pairings concrete, so a plausible-sounding plan sentence can still be wrong if the evidence path or `blocks_at_kind` is invalid (`.claude/workflow/scripts/contracts-verify.ts`).

The second risk is conditional-edit opacity. The implementation brief says to refresh implementation artifacts only when substantive, but without a recorded inventory the reviewer has to reconstruct why some sibling `implementation/plan.md` files changed and others did not. A preflight inventory with detector results keeps that decision small and reviewable.

The third risk is workflow-state leakage. This umbrella must not advance sibling prefixes and must not touch sibling `codex.md` files. Because the current root has already moved to `I-draft`, the implementer should verify live issue roots with filesystem state plus `git ls-files --stage -- issues` before making sibling commits, especially if staged rename state remains.

The fourth risk is over-promising verification. `contracts:verify` catches malformed or missing Phase Contracts rows in blueprints; it does not watch sibling issue folders and does not detect owner-file creation. The sibling plans must phrase promotion as an obligation on the sibling implementer, not as automatic verifier behavior (`.claude/workflow/scripts/contracts-verify.ts`).

# Simpler Alternative

The simpler alternative is to skip commit-level granularity and make one umbrella documentation commit for all 14 sibling refreshes. I do not recommend that here. The issue intentionally derives per-sibling Phase Contracts slots from different blueprint and enforcement surfaces, so per-sibling commits are worth the ceremony for the 11 kept siblings. I would only keep the grouped commit for the three identical defer notes, plus the final bookkeeping commit if synthesis accepts the addendum-summary tightening.

# Checklist

- [ ] Keep the implementation pass documentation-only under `issues/`.
- [ ] Do not read or modify any sibling `codex.md` beyond read-only substantive-rebuttal detection for `planning/codex.md`.
- [ ] Before sibling edits, populate a full execution inventory with Phase Contracts slots plus conditional-edit detector columns.
- [ ] Derive every slot from sibling plans, live blueprint frontmatter/Phase Contracts, and `CROSS_CHECK_MATRIX`; do not use slug defaults.
- [ ] For each kept sibling, rewrite `planning/plan.md` by integrating required literals into existing sections, with no new top-level heading.
- [ ] For each kept sibling, rewrite `planning/claude.md` and reset Claude's rebuttal addendum only when the independent position is materially rewritten.
- [ ] Refresh sibling implementation artifacts only when the detector finds non-placeholder execution detail that would mislead the next implementation consultant.
- [ ] Keep per-sibling verification diff-scoped: no framework files, no sibling prefix changes, no sibling `codex.md` changes.
- [ ] Grep every refreshed kept sibling for the advisory literals, canonical evidence path, enum values, and meta-skill gate required by its slot.
- [ ] Append the defer note only under existing `## Addendum Log` in the three deferred siblings.
- [ ] Run final exit-code parity gates after sibling commits land.
- [ ] Record the final counts and parity result in the umbrella addendum log through an explicit bookkeeping path.

## Rebuttal Addendum

Claude is right about the main execution risk: slot derivation is the part most likely to fail, and batching that reasoning before sibling edits is better than discovering ambiguity halfway through the 11 kept-sibling loop. I agree with the spirit of a worksheet-shaped preflight, the keep-and-unblock-first order, and the insistence that required-literal grep be mechanical rather than eyeballed. Those are all consistent with the verifier reality: Phase Contracts are a blueprint-authored coverage surface, and `contracts:verify` enforces enum pairings, canonical/predicate evidence, advisory literals, and row shape rather than sibling issue intent (`.claude/docs/concepts.md`, `.claude/workflow/scripts/contracts-verify.ts`).

Where I disagree is the proposed extra-file workflow. Adding `implementation/baseline-exit-codes.md` and `implementation/slot-worksheet.md`, then adding a cleanup commit to remove them, creates new phase artifacts outside the canonical `plan.md` / `codex.md` / `claude.md` model and makes the commit plan internally inconsistent: Claude asks to confirm exactly 12 refresh commits, then adds a 13th cleanup-working-artifacts commit. My recommendation is narrower: expand the existing `implementation/plan.md` slot table into the full execution inventory, including the conditional detector columns, and record baseline/tip parity in the existing plan/addendum surfaces. That gives the same auditability without temporary files that can accidentally survive merge or require a cleanup commit.

I also would not make operator review of the worksheet/table a mandatory gate when every row is fully derived. The implementation brief already says ambiguous slot values escalate before commit, and that is the right boundary. If the preflight inventory has `TBD` or `ESCALATE` cells, stop and ask the operator. If it has no ambiguity, proceed with the per-sibling commits. A required human review pass for unambiguous rows adds latency without adding a framework contract; the live contract is still the sibling plan plus blueprint frontmatter plus `CROSS_CHECK_MATRIX` (`.claude/workflow/scripts/contracts-verify.ts`).

The same narrowing applies to line-number evidence. Claude's desire for traceability is good, but exact line numbers are brittle during a prose refresh. The durable evidence should be file path plus section or row identity, with exact literals in the slot table. Reviewers can still inspect the cited file quickly, and the implementation avoids stale line references after the plan itself is edited.

I would carry forward three Claude additions into synthesis:

- Add explicit preflight inventory columns for ambiguity status and conditional edit decisions.
- Run `P-draft-decouple-verify-issues` first as the single keep-and-unblock rehearsal commit.
- Make the required-literal grep a concrete case-sensitive gate for the plan's locked literals, even though the verifier's own `Promotion criterion:` check is case-insensitive, because the implementation brief intentionally made that label a required literal.

I would reject or reshape three additions:

- Do not create temporary worksheet/baseline files. Put finalized inventory and parity records in the existing implementation plan / addendum surfaces.
- Do not add a mandatory operator approval gate for unambiguous slot rows. Escalate only unresolved rows.
- Do not add a cleanup-working-artifacts commit. If synthesis keeps my bookkeeping concern, make the final commit `refresh-sibling-plans: umbrella-summary` and touch only the umbrella summary/addendum state, not transient files.

## Addendum Log

- 2026-05-22: Placeholder file created during issue creation. Codex independent implementation position pending until after planning synthesis.
- 2026-05-22: Codex independent implementation position written against `implementation/plan.md` and inherited `planning/plan.md`; peer implementation consultant file intentionally not read.
- 2026-05-22: Codex implementation rebuttal addendum written against Claude's independent implementation position only; Claude rebuttal content intentionally not read.
