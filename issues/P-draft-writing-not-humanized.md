# Seeded Framework Issue

**Slug:** `P-draft-writing-not-humanized`
**Source:** `write-content`; SEO conversion copywriting blueprint
**Severity:** moderate (writing phase produces content that always needs a separate quality pass; humanizer treated as post-hoc cleanup rather than write-time contract)
**Ownership:** framework-owned

## User Intent Snapshot

Operator ran `write-content`; received SEO-compliant content that was simultaneously AI-tells-dense (em-dashes, banned vocab, copula constructions, signposting, sycophantic tone, multi-cluster long paragraphs). Operator had to inject a mid-phase mini-blueprint humanize phase to bring content to ship-quality. Operator intent: `write-content` should produce humanized content the first time, in every blueprint, **without sacrificing the SEO conversion copywriting blueprint contracts** that already exist in the framework.

This seed is distinct from `P-draft-missing-quality-phase`. That seed creates a verifier phase that catches what the writer emits. This seed is about preventing the writer from emitting humanizer violations in the first place. Both issues land; they are complementary, not alternatives.

## Observed Symptom

Initial `write-content` output (this consumer) contained:

- ~1,973 em-dashes in body (removed by operator-injected humanize pass).
- AI vocabulary, copula constructions, rule-of-three stacking, significance inflation, signposting, sycophantic tone, chatbot artifacts — present across sampled files.
- Multi-cluster long paragraphs (47–90 words) in 7 of 9 files.
- SEO conversion copywriting blueprint requirements (keyword anchors, semantic structure, dc-1 unique-anchor coverage on 140 geo pages) — MET.

The two contracts ran on parallel tracks. One was enforced. The other was not. The writer agent had access to both libraries but only one was bound to its draft step.

## Expected Behavior

Write-time content generation in `write-content` must bind humanizer-contract as a draft-time constraint **alongside** the SEO conversion copywriting blueprint. The writer agent's draft step references both libraries. Where the two could conflict, the framework documents the priority and carve-outs so the writer can compose them at draft time.

The new dedicated quality-check phase (`P-draft-missing-quality-phase`) still exists as the deterministic catch-net. This seed is about making the writing phase strong enough that the catch-net rarely catches anything substantial under normal operating conditions.

## Violated Framework Intent

- `_shared/libraries/humanizer-contract/SKILL.md` (v2.5.1) exists as a referenceable library.
- `_shared/libraries/seo-conversion-copywriting/` (or equivalent — the SEO blueprint already in the framework) is bound to `write-content`'s draft step via `_principles/principles-write.md` and unit subroutines.
- `write-content/SKILL.md` does NOT bind humanizer-contract as a write-time contract. It is referenced as background, not as a constraint.
- `write-content/subroutines/units/*.md` does NOT call out humanizer-contract patterns at the draft step. Step 8a (paragraph-validation) is the only humanizer-adjacent instruction, and it's a self-audit after drafting, not a draft-time constraint.

Result: writer agent optimizes for SEO conversion patterns at draft time and leaves humanizer-contract for "later" — which without operator intervention means never.

## Why This Is Framework-Owned

Fix lives in framework files:

- `.claude/skills/write-content/SKILL.md` (validation contract block).
- `.claude/skills/write-content/_principles/principles-write.md` (cross-reference humanizer-contract).
- `.claude/skills/write-content/subroutines/units/*.md` (draft step references both libraries).
- `.claude/skills/write-content/subroutines/batch/batch-writer.md` (per-batch log includes humanizer-contract version observed).
- Framework engineer's call on how to reconcile humanizer-contract with the SEO conversion copywriting blueprint where they could conflict.

## Broken Systemic Contract

`write-content`'s draft-step contract binds the SEO conversion copywriting blueprint. Humanizer-contract is a parallel library never bound to the draft step. The framework certifies content complete based on the first contract while silently violating the second. Production-shippable artifacts require operator-discretionary cleanup as a matter of course.

## Scope Of The Framework Problem

In scope:

1. **`write-content/SKILL.md`** — list humanizer-contract as a binding write-time contract alongside the SEO conversion copywriting blueprint. The validation contract block names both.
2. **`_principles/principles-write.md`** — cross-reference the 29 humanizer-contract patterns. Require avoidance at draft time, not as a self-audit step.
3. **Unit subroutines** (`subroutines/units/*.md`) — explicit humanizer-contract callout in the draft step. Cite a minimum subset of patterns that must be observed at draft time (em-dashes, banned vocabulary, copula avoidance, signposting, sycophantic tone — the regex-able ones). The semantic-judgment patterns (rule-of-three, multi-cluster paragraphs) remain agent-driven but get explicit draft-time mention.
4. **`subroutines/batch/batch-writer.md`** — per-batch log records the humanizer-contract version observed. Visible signal that the writer was operating under a known contract.
5. **Reconcile humanizer-contract and SEO conversion copywriting blueprint** where they could conflict. Document priority and carve-outs:
   - rule-of-three vs keyword-cluster phrasing
   - significance-inflation phrases vs anchor language
   - signposting vs conversion-funnel CTAs
   - copula avoidance vs SEO-friendly subject framing

Out of scope:

- The new quality-check phase (separate seed: `P-draft-missing-quality-phase`).
- Changes to humanizer-contract rule definitions.
- Changes to SEO conversion copywriting blueprint rule definitions.
- The existing `admin-design-mini-blueprint` mechanism. Stays available as an operator safety valve.
- Project-specific brand voice (this consumer's avoid/use lists belong in their brand files, not the framework).

## Recommended Direction

**A. Bind humanizer-contract into `write-content`'s contract surface.**

- SKILL.md validation contract block lists humanizer-contract under explicit dependencies alongside the SEO conversion copywriting blueprint.
- The contract becomes the single source of truth: a writer running under `write-content` is operating under both libraries simultaneously.

**B. Reconcile humanizer-contract with SEO conversion copywriting blueprint.**

- Frame the two as composable contracts, not as alternatives.
- Document the four-to-six known conflict points (above) with explicit priority and carve-outs.
- Where humanizer-contract's rule would degrade SEO conversion quality (e.g., a keyword-required anchor phrase contains a banned-vocab word), the SEO blueprint wins and the carve-out is documented so the verifier (seed 1's phase) doesn't false-flag it.
- Where the two are non-conflicting (most cases — em-dashes, sycophantic tone, chatbot artifacts), humanizer-contract applies unconditionally.

**C. Add draft-time pattern callouts to unit subroutines.**

- Unit subroutines' draft step explicitly lists the minimum humanizer-contract patterns the writer must observe at draft (the regex-able subset).
- Semantic-judgment patterns get a draft-time mention with examples, even though enforcement is left to the verifier phase.
- This is documentation that makes humanization a co-equal contract with SEO conversion at the moment of drafting, not a post-hoc cleanup.

**D. Operator keeps the mini-blueprint recovery path.**

- `admin-design-mini-blueprint` stays available. It's the safety valve when write-time enforcement degrades, or when an operator wants a targeted re-pass on already-shipped content.
- This seed does not remove the recovery mechanism — it makes the recovery rarely necessary.

## Acceptance Criteria

1. **SKILL.md binds humanizer-contract.** `write-content/SKILL.md` validation contract block lists humanizer-contract as a binding write-time contract alongside the SEO conversion copywriting blueprint.
2. **Principles cross-reference humanizer.** `_principles/principles-write.md` cross-references the 29 humanizer-contract patterns at the draft-time level.
3. **Unit subroutines name humanizer at draft.** Draft step explicitly references the minimum humanizer-contract patterns the writer must observe.
4. **SEO blueprint contracts unaffected.** No SEO conversion copywriting blueprint contract is weakened by the integration. Where the two could conflict, the framework documents priority and carve-outs.
5. **Draft-time output materially improves.** A future fresh `write-content` execution on any blueprint emits draft content that, under typical operator conditions, passes the deterministic verifier (seed 1's phase) without requiring an injected mid-phase humanize pass for most files. (Some operator-injected recovery may still be appropriate for edge cases; this seed is about the typical case, not perfection.)
6. **Mini-blueprint recovery remains available.** `admin-design-mini-blueprint` is unchanged and stays in the operator's toolbox.
7. **Per-batch log records contract version.** Batch logs name the humanizer-contract version observed during the batch.

## Constraints And Exclusions

- **Don't sacrifice the SEO conversion copywriting blueprint.** No contract change weakens its anchor patterns, keyword density rules, semantic structure expectations, or conversion-funnel patterns.
- **Don't introduce LLM-judgment as the sole enforcement.** The deterministic verifier in `P-draft-missing-quality-phase` remains the catch-net. This seed strengthens drafting; it does not replace verification.
- **Don't remove the mini-blueprint mechanism.** It's the operator safety valve.
- **Don't bake project-specific brand voice into framework contracts.** This consumer's avoid/use lists belong in their brand files.
- **Portable across blueprints.** Any blueprint that uses `write-content` inherits the strengthened contract.
- **Don't expand to non-writing skills.** Other writing-adjacent skills (e.g., a future newsletter or case-study skill) should compose with humanizer-contract similarly, but that's a sibling concern, not part of this seed.

## Sanitized Evidence Summary

A multi-batch `write-content` execution this consumer ran produced SEO-conversion-compliant content that was simultaneously AI-tells-dense across every sampled file. Recovery required an operator-injected mini-blueprint humanize phase with ~1,973 em-dash removals, ~772 paragraph splits, and ~155 long-sentence cluster breaks. The writer agent had access to both the SEO conversion copywriting blueprint AND humanizer-contract — both already exist in the framework — but `write-content/SKILL.md` and the unit subroutines reference only the first. The fix is to bind humanizer-contract as a co-equal write-time contract, reconciled with the SEO conversion copywriting blueprint where they could conflict, so the writer optimizes for both at draft time rather than treating humanization as post-hoc cleanup. The deterministic verifier phase (`P-draft-missing-quality-phase`) remains the catch-net; this seed is about reducing what the catch-net needs to catch.
