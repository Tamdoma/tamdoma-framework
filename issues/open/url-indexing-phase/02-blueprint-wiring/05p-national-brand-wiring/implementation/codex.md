# Position

Codex's implementation position is that this leaf should not move straight from the current implementation scaffold into code execution. The lifecycle is now `I-draft`, but `implementation/plan.md` still says `Status: Blocked`, still cites `P-draft`, and still frames the old go-live-to-SEO insertion shape, while the approved planning brief now requires terminal indexing after the optional SEO tail with convergence from both the accept and decline paths (issues/open/url-indexing-phase/02-blueprint-wiring/05p-national-brand-wiring/planning/plan.md). The first implementation task should therefore be an implementation-plan migration, not a blueprint edit.

After that migration, the execution itself should remain a surgical single-file edit to `.claude/workspaces/website/blueprints/national-brand-website.md`. The live blueprint currently ends its frontmatter phases at `deployment-go-live`, `seo-audit-offer`, `seo-audit-call`, and `seo-fix-call`, reports 33 phases, and has no `url-indexing` phase yet (.claude/workspaces/website/blueprints/national-brand-website.md). The framework vocabulary is Blueprint -> Phase -> Skill -> Subroutine, and every cross-phase promise belongs in `## Phase Contracts` before downstream phases rely on it (.claude/docs/llm-context.md; .claude/docs/framework-overview.md).

The implementation should trust the planning decision's terminal placement: append `url-indexing` after `seo-fix-call`; keep PCC-NBW-034, PCC-NBW-035, and PCC-NBW-036 unchanged; add PCC-NBW-037 for `seo-fix-call -> url-indexing`; and add PCC-NBW-038 for `seo-audit-offer -> url-indexing` (issues/open/url-indexing-phase/02-blueprint-wiring/05p-national-brand-wiring/planning/plan.md). The phase should use `skill: dev-index-urls`, `checkpoint: true`, and `subroutines: [phases/index-from-sitemap]`, because blueprint-selected subroutines must be carried exactly into the spawned handoff, and `validate-handoff-schema.ts` validates that continuity at runtime (.claude/workflow/skill-shape-contract.md; .claude/workflow/orchestrator/handoff-schema.md; .claude/hooks/validation/validate-handoff-schema.ts).

# Recommended Direction

1. Rewrite `implementation/plan.md` into a current execution brief before execution approval. The rewrite should remove the stale blocked status, inherit the terminal placement and convergence model from planning, and keep the existing single-file constraint.
2. Implement only `.claude/workspaces/website/blueprints/national-brand-website.md`.
3. Append the frontmatter phase, Phase Index row, Skill Assignments row, Required Skills row, User Checkpoint, metadata count, and bounded `## Handoffs` prose for carrying `canonical_domain` into `url-indexing`.
4. Add only the two new blocking Phase Contract rows for PCC-NBW-037 and PCC-NBW-038, shaped like the existing `handoff-schema | hook | validate-handoff-schema` rows. `contracts-verify.ts` treats `.claude/hooks/validation/validate-handoff-schema.ts` as the canonical evidence path for `handoff-schema` rows and reports duplicate failure codes globally (.claude/workflow/scripts/contracts-verify.ts).
5. Verify with a focused `rg` audit, `bun run contracts:verify`, and `bun run hooks:verify`. Leave `framework:verify`, `skills:scan`, and runtime handoff-object assertions to the integration leaf, as the planning brief already scoped.

# Risks

- **Stale execution source.** Running from the current implementation brief would resurrect the old blocked/pre-approval framing and could miss the terminal placement decision.
- **Documentation-only drift.** `contracts:verify` checks Phase Contracts and blueprint phase classification, but Phase Index, Skill Assignments, Required Skills, User Checkpoints, metadata, and handoff prose are still by-eye surfaces; they can be wrong while the machine check is green (.claude/workflow/scripts/contracts-verify.ts; .claude/workspaces/website/blueprints/national-brand-website.md).
- **Runtime input mismatch.** The `dev-index-urls` manifest lists `canonical_domain` as optional, but `phases/index-from-sitemap` requires it and halts if the canonical host cannot be resolved or the sitemap URLs do not match that host (.claude/skills/dev-index-urls/SKILL.md; .claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md).
- **Convergence is new to these website tails.** The existing national-brand, local-business, and ecommerce blueprints still show the old SEO tail without terminal indexing, so implementation should preserve the planning model deliberately instead of copying a live sibling row that does not yet exist (.claude/workspaces/website/blueprints/national-brand-website.md; .claude/workspaces/website/blueprints/local-business-website.md; .claude/workspaces/website/blueprints/ecommerce-website.md).

# Simpler Alternative

A smaller-looking alternative is to edit only the frontmatter phase and two Phase Contract rows, then rely on `contracts:verify`. I reject that because it leaves the blueprint's operator-facing surfaces stale: the Phase Index would still claim 32 as the tail, the metadata would still say 33 phases, and the Required Skills list would omit the new indexer skill. The issue's failure mode is not just machine-invalid markdown; it is a green-but-inconsistent blueprint.

# Checklist

- [ ] Migrate `implementation/plan.md` so it matches the synthesized planning decision and no longer says planning is blocked.
- [ ] Confirm no peer implementation position has been used as input before Codex's independent pass completes.
- [ ] In `.claude/workspaces/website/blueprints/national-brand-website.md`, append `url-indexing` after `seo-fix-call` with `skill: dev-index-urls`, `checkpoint: true`, and `subroutines: [phases/index-from-sitemap]`.
- [ ] Append Phase Index row 33 for `url-indexing`; do not renumber rows 30-32.
- [ ] Add `url-indexing` to Skill Assignments and add `dev-index-urls` to Required Skills.
- [ ] Update metadata from 33 phases to 34 phases.
- [ ] Add a User Checkpoint for `url-indexing` after the SEO tail checkpoints; do not renumber the existing Phase 30 and Phase 32 checkpoint labels.
- [ ] Add bounded `## Handoffs` prose documenting that `canonical_domain` must reach `url-indexing` from either SEO path.
- [ ] Preserve PCC-NBW-034, PCC-NBW-035, and PCC-NBW-036 unchanged.
- [ ] Add PCC-NBW-037 `national-brand-seo-fix-indexing-handoff` for `seo-fix-call -> url-indexing`.
- [ ] Add PCC-NBW-038 `national-brand-seo-offer-indexing-handoff` for `seo-audit-offer -> url-indexing`.
- [ ] Run a focused `rg` audit for `url-indexing`, `seo-audit-offer`, `seo-fix-call`, `PCC-NBW-034`, `PCC-NBW-035`, `PCC-NBW-036`, `PCC-NBW-037`, and `PCC-NBW-038`.
- [ ] Run `bun run contracts:verify`.
- [ ] Run `bun run hooks:verify`.

## Rebuttal Addendum

Claude's implementation position is directionally right on the core issue: the current implementation brief is stale and must be migrated before anyone executes it. I agree that the approved planning brief, not the seeded scaffold, is the governing contract for terminal placement, convergence, unchanged PCC-NBW-034/035/036, and new PCC-NBW-037/038 rows (issues/open/url-indexing-phase/02-blueprint-wiring/05p-national-brand-wiring/planning/plan.md). I also agree with Claude's concrete row-shape details: the handoff-schema evidence path is `.claude/hooks/validation/validate-handoff-schema.ts`, and the uniqueness-sensitive field is the PCC failure-code column, which `contracts-verify.ts` checks globally (.claude/workflow/scripts/contracts-verify.ts).

Where I would narrow Claude's proposal is the Stage A / Stage B split. It is useful execution discipline, but it should not become a hard requirement in the synthesized implementation plan. `contracts:verify` proves frontmatter phase classification and Phase Contract row shape; it does not prove Phase Index, Skill Assignments, Required Skills, metadata, User Checkpoints, or Handoffs prose are synchronized (.claude/workflow/scripts/contracts-verify.ts; .claude/workspaces/website/blueprints/national-brand-website.md). If we make "run contracts after Stage A" mandatory, the plan risks creating an intentional half-updated document state where the machine gate is green but the blueprint is not yet issue-complete. A single ordered patch followed immediately by the focused `rg` audit, `bun run contracts:verify`, and `bun run hooks:verify` satisfies the same safety bar without blessing an intermediate inconsistent state. If the implementer wants the extra mid-edit verify while working locally, it is harmless, but the contract should require the final consistent artifact, not the staging ceremony.

I would also keep the optional-branch convergence check bounded. Claude is right that `seo-audit-offer` gains a second outgoing blocking row, but the live coverage code deduplicates repeated classifications by category before raising `overclassified-phase`, so two blocking rows for the same phase are verify-clean rather than a new validator problem (.claude/hooks/infrastructure/phase-contracts-coverage.ts). The local-business planning brief is the operator-established sibling precedent for the same terminal convergence model, but this national-brand leaf should not expand into a runtime orchestrator investigation unless a focused verification command exposes an actual contradiction (issues/open/url-indexing-phase/02-blueprint-wiring/03p-local-business-wiring/planning/plan.md). That keeps the implementation brief aligned with the series boundary: blueprint wiring here, wider runtime handoff assertions in the integration leaf.

So the synthesis should adopt Claude's precision, but keep Codex's smaller contract: migrate `implementation/plan.md` first; then make one complete national-brand blueprint edit; then verify the finished surface set. Intermediate verification may be allowed as an implementation tactic, not promoted to an acceptance gate.

## Addendum Log

- 2026-06-26: Added Codex rebuttal to Claude's implementation position. Agreed on migrating the stale implementation brief first and adopting Claude's row-shape/failure-code precision; narrowed the proposed Stage A/B split to an optional implementation tactic, not a required acceptance gate.
- 2026-06-26: Wrote Codex's independent implementation position. Recommended migrating the stale implementation brief before execution, then applying the synthesized terminal indexing decision as a single-file national-brand blueprint edit.
