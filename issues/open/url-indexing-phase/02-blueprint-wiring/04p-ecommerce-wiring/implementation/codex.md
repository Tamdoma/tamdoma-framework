# Position

Implementation planning is authorized because this leaf is now in `I-draft`, but the current implementation brief should not be executed as written. It still says the work is blocked at `P-draft`, describes the superseded mid-tail insertion after go-live, and names a re-pointed handoff shape that the synthesized planning brief has since replaced. The implementation synthesis should first migrate `implementation/plan.md` to the terminal placement contract, then execution can proceed as a one-file blueprint edit.

The correct executable shape is narrower and cleaner than the stale brief: edit only `.claude/workspaces/website/blueprints/ecommerce-website.md`, append `url-indexing` as terminal phase `6f` after `seo-fix-call`, leave `PCC-ECOM-034/035/036` untouched, and add two blocking handoff-schema rows so both optional SEO paths converge into indexing. The live ecommerce blueprint currently ends its frontmatter tail at `seo-fix-call`, has `Complexity: 33 phases`, and carries only `PCC-ECOM-034/035/036` for the go-live and SEO tail contracts, so the planning brief describes real work still not applied. `.claude/workspaces/website/blueprints/ecommerce-website.md`

The dependency barrier is satisfied. The `dev-index-urls` skill and its `phases/index-from-sitemap` subroutine exist, and the series leaf for `index-urls-skill` is already at `D-merge`, so the pinned subroutine reference is ready for this blueprint wiring leaf. `.claude/skills/dev-index-urls/SKILL.md`; `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`; `issues/.scripts/lifecycle.ts`

# Recommended Direction

Before execution, rewrite the implementation plan so it inherits the synthesized planning decision rather than the stale scaffold. The rewritten implementation plan should say `Status: Ready for implementation planning`, remove the old `P-draft` block, remove the mid-tail go-live insertion language, and make the ordered execution structure match the terminal `6f` contract.

The executor should then make one scoped data edit in `.claude/workspaces/website/blueprints/ecommerce-website.md`:

1. Append the frontmatter phase:
   - `name: url-indexing`
   - `skill: dev-index-urls`
   - `checkpoint: true`
   - `subroutines: [phases/index-from-sitemap]`
2. Append `6f` to the Phase Index after `6e`; do not renumber `6c`, `6d`, or `6e`.
3. Append a `6f | dev-index-urls` row to `## Skill Assignments`.
4. Leave `ecommerce-golive-seo-offer-handoff`, `PCC-ECOM-034`, `PCC-ECOM-035`, and `PCC-ECOM-036` unchanged.
5. Add `ecommerce-fix-indexing-handoff` as `PCC-ECOM-037` for `seo-fix-call -> url-indexing`.
6. Add `ecommerce-offer-indexing-handoff` as `PCC-ECOM-038` for `seo-audit-offer -> url-indexing`.
7. Use the existing handoff-schema row pattern: `handoff-schema | hook | validate-handoff-schema`, `-` artifact cells, and canonical evidence `.claude/hooks/validation/validate-handoff-schema.ts`.
8. Append the `After Phase 6f (URL Indexing)` checkpoint.
9. Bump metadata from `33 phases` to `34 phases`.
10. Leave `## Handoffs` prose and the workflow diagram unchanged.

I would include the optional short `### Phase 6f: URL Indexing` narrative during implementation plan synthesis only if the executor can keep it to the same curated voice as the neighboring phase narrative. It is not a verifier requirement, so it should not be allowed to expand the diff.

Verification should be `bun run framework:verify`, not `hooks:verify` alone. `framework:verify` includes `contracts:verify`, `skills:scan`, `sections:scan`, and `test:index-urls-runner`, while `hooks:verify` does not include the PCC coverage checks that matter for the two new rows. `package.json`

# Risks

1. **Stale brief risk.** Executing the current `implementation/plan.md` literally would reintroduce the superseded mid-tail placement and `034` re-point. The implementation synthesis must treat the planning brief as controlling and clean the execution brief before implementation.

2. **Partial surface update.** Adding the frontmatter phase without both blocking rows will create an unclassified phase; adding rows before the phase exists will create unknown-phase findings. The frontmatter phase and the two new Phase Contracts rows are one coupled edit for verifier purposes. `.claude/hooks/infrastructure/phase-contracts-coverage.ts`

3. **Wrong verification target.** A green `hooks:verify` result would not prove the PCC table shape. The acceptance target has to be `framework:verify`. `package.json`

4. **Runtime-input ambiguity.** `canonical_domain` is a skill input and the sitemap subroutine requires it at runtime, but this leaf should not invent frontmatter input schema or edit the handoff validator. The implementation plan should preserve the planning decision: blueprint wiring only here; runtime handoff resolution and integration behavior belong to the later integration leaf. `.claude/skills/dev-index-urls/SKILL.md`; `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`

5. **Over-documenting curated sections.** The live `## Handoffs` prose stops before the SEO tail, so there is no handoff prose block to re-point. Adding broad prose there would create unnecessary maintenance surface. `.claude/workspaces/website/blueprints/ecommerce-website.md`

# Simpler Alternative

The smallest safe alternative is to skip the optional `### Phase 6f` narrative and implement only the machine-checked and checklist-named surfaces: frontmatter, Phase Index, Skill Assignments, Phase Contracts, User Checkpoints, and metadata. That still satisfies the terminal indexing behavior and keeps the diff very small.

An even smaller single-edge append (`seo-fix-call -> url-indexing` only) is not acceptable because it would skip indexing when the operator declines the optional SEO audit. The planning decision explicitly requires indexing to run last on both the accepted and declined SEO paths.

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis so it no longer says blocked at `P-draft` and no longer describes mid-tail placement.
- [ ] Re-confirm live no-collisions for `PCC-ECOM-037`, `PCC-ECOM-038`, `ecommerce-fix-indexing-handoff`, and `ecommerce-offer-indexing-handoff`.
- [ ] Re-confirm `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md` exists before adding the pinned phase reference.
- [ ] Edit only `.claude/workspaces/website/blueprints/ecommerce-website.md`.
- [ ] Append `url-indexing` after `seo-fix-call` in frontmatter with `skill: dev-index-urls`, `checkpoint: true`, and `subroutines: [phases/index-from-sitemap]`.
- [ ] Append Phase Index row `6f`; preserve existing `6c/6d/6e` labels.
- [ ] Append Skill Assignments row for `6f | dev-index-urls`.
- [ ] Keep `PCC-ECOM-034/035/036` unchanged.
- [ ] Add `PCC-ECOM-037` for `seo-fix-call -> url-indexing`.
- [ ] Add `PCC-ECOM-038` for `seo-audit-offer -> url-indexing`.
- [ ] Append the User Checkpoints entry for Phase `6f`.
- [ ] Update metadata `33 phases` to `34 phases`.
- [ ] Leave `## Handoffs` prose and workflow diagram unchanged.
- [ ] Run `bun run framework:verify`.
- [ ] Use `bun run hooks:verify` only as an additional check, not as the acceptance proof.

## Rebuttal Addendum

Claude's implementation position is mostly compatible with the planning synthesis and improves the executable plan in three useful ways. First, it correctly treats the terminal `url-indexing` change as an additive append rather than a re-point of existing SEO tail rows. Second, it pins the frontmatter shape more tightly: no `actor`, no invented `inputs`, and no `scope` unless the skill defines a real blueprint-mode vocabulary. After reading the live skill, I would collapse that last check to "omit `scope`"; `dev-index-urls` exposes handoff inputs and subroutine targets, but it does not define a phase `scope` value that should be copied into the blueprint. `.claude/skills/dev-index-urls/SKILL.md`

I also agree with Claude that the two new Phase Contract rows should sit immediately after `PCC-ECOM-036`, before the barrier and verification rows. That is still an append within the SEO tail contract cluster, keeps `PCC-ECOM-034/035/036` unchanged, and makes the human reading order match the runtime branch: go-live to offer, accept to audit/fix, decline or finish to indexing. The live blueprint currently has no `PCC-ECOM-037/038` rows and no `url-indexing` phase, so this insertion remains strictly additive to the live file. `.claude/workspaces/website/blueprints/ecommerce-website.md`

The one material disagreement is Claude's recommendation to make a short `### Phase 6f: URL Indexing` narrative the default execution step. I would not make that required in the synthesized implementation plan. The planning brief deliberately marked the narrative optional, and the verifier-relevant surfaces are frontmatter, Phase Index, Skill Assignments, Phase Contracts, User Checkpoints, metadata, and `framework:verify`. A narrative can help future readers, but it is not needed to satisfy the hard-gated indexing behavior, and this leaf is otherwise a small machine-checked blueprint wiring edit. `.claude/docs/framework-overview.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`

I would also translate Claude's line-number-specific instructions into anchor-based instructions during synthesis. The current line numbers are useful evidence for this review pass, but an execution plan should say "append after `seo-fix-call`", "insert after `PCC-ECOM-036`", and "append after the current final User Checkpoints item" rather than depend on fixed line numbers that will drift as soon as the blueprint is edited. That keeps the plan robust without changing its scope. `.claude/workspaces/website/blueprints/ecommerce-website.md`

Finally, verification should remain one required command: `bun run framework:verify`. Claude is right that `hooks:verify` is necessary in the sense that it is part of the full framework gate, but `framework:verify` already invokes `hooks:verify` and then adds the contract, skill, section, lifecycle, and indexer-runner checks this leaf actually needs. Listing a separate `hooks:verify` run is harmless as an optional extra, but it should not distract from the acceptance proof. `package.json`

For synthesis, I would merge Claude's concrete execution details into Codex's earlier position this way: migrate the stale implementation brief first; omit `actor`, `inputs`, and `scope`; insert `037/038` immediately after `036`; require both branch rows; make the `### Phase 6f` narrative explicitly optional and default-deferrable; use anchors instead of fixed line numbers; and require `bun run framework:verify` as the acceptance gate.

## Addendum Log

- 2026-06-25: Scaffold created during series materialization.
- 2026-06-26: Codex independent implementation position written after lifecycle advanced to `I-draft`. Position flags the implementation brief as stale relative to the terminal `6f` planning synthesis and recommends migration before execution.
- 2026-06-26: Codex rebuttal addendum written against Claude's independent implementation position. Rebuttal accepts the additive terminal append shape, no-actor/no-input/no-scope frontmatter, and `037/038` placement after `036`, while keeping the optional `### Phase 6f` narrative out of the required execution contract.
