# Position

Codex's implementation position is that the current implementation brief is not executable as written, even though the lifecycle has correctly advanced to `I-draft`: it still says the work is blocked at `P-draft`, leaves the ordered execution structure undefined, and carries the older leaf-01 barrier language. The implementation synthesis should rewrite `implementation/plan.md` before execution, using the planning brief's terminal-placement decision as the source of truth. `issues/.scripts/lifecycle.ts`; `issues/open/url-indexing-phase/02-blueprint-wiring/03p-local-business-wiring/planning/plan.md`.

The actual repo change should remain surgical: edit only `.claude/workspaces/website/blueprints/local-business-website.md`, append `url-indexing` after `seo-fix-call`, and synchronize the blueprint's index, skill, required-skill, handoff prose, checkpoint, metadata, and Phase Contracts surfaces. The live blueprint currently ends its frontmatter at `seo-fix-call`, reports 33 phases, stops the Phase Index at row 32, and has PCC-LBW-912/913/914 as the SEO-tail contract rows, so the implementation has a clear one-file delta. `.claude/workspaces/website/blueprints/local-business-website.md`.

I do not recommend changing `validate-handoff-schema.ts`, the indexer skill, or another blueprint. The validator already enforces carried subroutines for blueprint-mode handoffs, falls through to the parent skill manifest when a subroutine has no inputs frontmatter, and therefore will validate the `phases/index-from-sitemap` reference without making `canonical_domain` schema-required. `.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/skills/dev-index-urls/SKILL.md`; `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`.

The implementation plan should treat `canonical_domain` as a runtime obligation, not a schema obligation. The parent skill manifest lists `canonical_domain` as optional, while the `index-from-sitemap` subroutine requires it and halts when it cannot resolve and validate canonical-host sitemap URLs. `.claude/skills/dev-index-urls/SKILL.md`; `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`.

# Recommended Direction

Synthesize the implementation brief into an execution-grade one-file patch plan with these decisions locked:

1. Append this phase after `seo-fix-call`:

```yaml
  - name: url-indexing
    skill: dev-index-urls
    checkpoint: true
    subroutines:
      - phases/index-from-sitemap
```

2. Keep PCC-LBW-912, PCC-LBW-913, and PCC-LBW-914 unchanged.
3. Add PCC-LBW-915 for `seo-fix-call -> url-indexing`.
4. Add PCC-LBW-916 for `seo-audit-offer -> url-indexing`.
5. Update documentation-only surfaces by eye: metadata count, Phase Index, Skill Assignments, Required Skills, User Checkpoints, and additive Handoffs prose for `canonical_domain`.
6. Verify with `bun run contracts:verify`, `bun run hooks:verify`, and a focused `rg` audit over the local-business blueprint.

The branch/merge idiom is acceptable for this leaf. The verifier classifies phases by category and dedupes repeated blocking classifications, so two incoming blocking rows for `url-indexing` should not create an overclassification finding. The same blueprint already has multiple blocking rows converging on `development-foundation-verify` for the parallel data/component cohort, which is a close local precedent for multi-row convergence in Phase Contracts. `.claude/hooks/infrastructure/phase-contracts-coverage.ts`; `.claude/workspaces/website/blueprints/local-business-website.md`.

The implementation synthesis should also remove the stale `Status: Blocked` paragraph from `implementation/plan.md` and replace "To be defined after planning approval" with ordered execution steps. The lifecycle state is already `I-draft`, and the planning brief records leaf 01 as satisfied, so leaving the blocked wording would make the execution contract contradict the control-root state. `issues/.scripts/lifecycle.ts`; `issues/open/url-indexing-phase/02-blueprint-wiring/03p-local-business-wiring/planning/plan.md`.

# Risks

- The main implementation risk is a green `contracts:verify` over an inconsistent human-facing blueprint, because Phase Index, Skill Assignments, Required Skills, metadata, User Checkpoints, and Handoffs prose are not the primary machine-checked contract surfaces. `.claude/hooks/infrastructure/phase-contracts-coverage.ts`; `.claude/workspaces/website/blueprints/local-business-website.md`.
- `canonical_domain` can be omitted without schema failure, then fail later in the subroutine, so the handoff prose must make the carried host obligation explicit for both the SEO-fix and audit-decline paths. `.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`.
- The `seo-audit-offer -> url-indexing` decline path is necessary for the operator's "indexing always runs" decision, but it is easy to miss because the existing blueprint has only the accept-path PCC row into `seo-audit-call`. `.claude/workspaces/website/blueprints/local-business-website.md`; `issues/open/url-indexing-phase/02-blueprint-wiring/03p-local-business-wiring/planning/plan.md`.
- The implementation brief currently contains stale blocked text; if synthesis does not clean it up, `implement-issue` may be handed an internally contradictory execution contract. `issues/open/url-indexing-phase/02-blueprint-wiring/03p-local-business-wiring/implementation/plan.md`.

# Simpler Alternative

The simpler-but-insufficient alternative is to add only the new frontmatter phase and the two PCC rows. I do not recommend that, because it would satisfy the likely machine gate while leaving the blueprint's reader-facing map wrong: the phase count, index, required skill list, handoff explanation, and checkpoint list would all lag the actual workflow. `.claude/hooks/infrastructure/phase-contracts-coverage.ts`; `.claude/workspaces/website/blueprints/local-business-website.md`.

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis to remove stale blocked status, record the fresh `I-draft` posture, and define ordered execution.
- [ ] Edit only `.claude/workspaces/website/blueprints/local-business-website.md`.
- [ ] Append `url-indexing` after `seo-fix-call` in frontmatter with `skill: dev-index-urls`, `checkpoint: true`, and `subroutines: [phases/index-from-sitemap]`.
- [ ] Add Phase Index row 33 for `url-indexing`; do not renumber rows 30-32.
- [ ] Add the Skill Assignments row for `url-indexing` / `dev-index-urls`.
- [ ] Add `dev-index-urls` to Required Skills using the existing table shape.
- [ ] Change metadata from 33 phases to 34 phases.
- [ ] Add additive Handoffs prose documenting how `canonical_domain` reaches `url-indexing` from either SEO-tail path.
- [ ] Add PCC-LBW-915 for `seo-fix-call -> url-indexing`.
- [ ] Add PCC-LBW-916 for `seo-audit-offer -> url-indexing`.
- [ ] Preserve PCC-LBW-912, PCC-LBW-913, PCC-LBW-914, and the existing SEO excursion semantics.
- [ ] Add the `url-indexing` user checkpoint after the existing SEO fix return checkpoint.
- [ ] Run `bun run contracts:verify`.
- [ ] Run `bun run hooks:verify`.
- [ ] Run focused `rg` checks for `url-indexing`, `dev-index-urls`, `PCC-LBW-912`, `PCC-LBW-913`, `PCC-LBW-914`, `PCC-LBW-915`, `PCC-LBW-916`, `seo-audit-offer`, `seo-fix-call`, and `canonical_domain`.

## Rebuttal Addendum

Claude's strongest correction is the Skill Assignments surface. I initially treated it as another reader-facing surface that should be updated, but the live local-business blueprint's `## Skill Assignments` table stops at `6-go-live` and omits the existing SEO tail, while sibling website blueprints show the same pattern: SEO tail phases are present in Phase Index and Phase Contracts, not in Skill Assignments. The synthesis should therefore drop the Skill Assignments row from the execution checklist instead of adding a one-off orphan entry for `url-indexing`. `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`.

I also agree with Claude's execution-order refinement: the frontmatter phase and the two blocking Phase Contracts rows are one coupled machine-checked unit. `contracts:verify` will fail if the phase exists without classification or if rows name a missing phase, so implementation should patch those together and run `bun run contracts:verify` before spending time on verify-blind documentation edits. `.claude/hooks/infrastructure/phase-contracts-coverage.ts`; `package.json`.

I would not treat Claude's convergence runtime-semantics concern as a reason to block the blueprint-row commitment in this leaf. It is real that static coverage only proves the rows name known phases and classify them; it does not prove the runtime handoff author for a declined SEO audit will emit the `seo-audit-offer -> url-indexing` handoff, nor prove how the orchestrator interprets two outgoing rows from one phase. But that is already the boundary the planning brief draws: this leaf declares the blueprint edges, while the later integration leaf owns runtime-handoff authoring and full framework verification. The synthesis should record that boundary clearly, not expand this leaf into runtime routing work or reopen the operator's "indexing always runs" decision. `issues/open/url-indexing-phase/02-blueprint-wiring/03p-local-business-wiring/planning/plan.md`; `.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`.

Claude's note about not adding a `PCC-LBW-914`-style self-row for `url-indexing` also matches the planning decision. The hard gate for indexing is `checkpoint: true` plus the `dev-index-urls` sitemap subroutine's HALT-on-invalid-or-rejected behavior; the two new handoff-schema rows provide phase continuity, not the all-accepted guarantee. `.claude/skills/dev-index-urls/SKILL.md`; `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`.

So my revised synthesis recommendation is: keep the surgical one-file blueprint edit; preserve PCC-LBW-912/913/914; add PCC-LBW-915/916 as planned; add Phase Index, Required Skills, User Checkpoints, metadata, and additive `canonical_domain` Handoffs prose; omit Skill Assignments; and keep the integration/runtime handoff obligation explicit for leaf 06s rather than solving it here.

## Addendum Log

- 2026-06-26: Codex rebuttal addendum written. Accepted Claude's Skill Assignments correction and coupled-verify ordering, while keeping the core one-file terminal-indexing patch and treating convergence runtime semantics as an integration-boundary note rather than a scope expansion for this blueprint leaf.
- 2026-06-26: Codex independent implementation position written. Recommended a synthesis cleanup of stale blocked implementation-plan text, then a one-file blueprint patch that appends terminal `url-indexing`, adds PCC-LBW-915/916, preserves PCC-LBW-912/913/914, documents `canonical_domain`, and verifies with contracts/hooks plus focused blueprint audit.
