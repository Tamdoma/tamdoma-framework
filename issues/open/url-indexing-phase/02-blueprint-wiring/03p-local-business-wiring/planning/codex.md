# Position

Codex agrees with the leaf brief's core direction: this should be a tight single-blueprint wiring change, not a validator change, not an indexer-skill change, and not a cross-blueprint cleanup. The whole series already establishes the reusable skill and sitemap canonicalization first, then fans out into three blueprint-specific wiring leaves, and this leaf should honor that by touching only `.claude/workspaces/website/blueprints/local-business-website.md`.

The live local-business blueprint still goes directly from `deployment-go-live` to `seo-audit-offer` in the frontmatter phase list, the Phase Index, and the tail Phase Contracts table, with `local-business-golive-seo-offer-handoff` currently mapped from `deployment-go-live` to `seo-audit-offer` under `PCC-LBW-912` (`.claude/workspaces/website/blueprints/local-business-website.md`). That is exactly the gap this leaf should close. The existing tail also occupies `PCC-LBW-913` for `seo-audit-offer -> seo-audit-call` and `PCC-LBW-914` for the SEO fix return gate, so the proposed new `PCC-LBW-915` row is the right local tail continuation and avoids id collision (`.claude/workspaces/website/blueprints/local-business-website.md`).

The strongest implementation shape is to insert one hard-gated `url-indexing` phase immediately after `deployment-go-live`, then re-point the old go-live-to-SEO transition through it: `deployment-go-live -> url-indexing -> seo-audit-offer`. This preserves the existing SEO excursion tail while making indexing the terminal build obligation before the optional SEO audit branch.

One planning detail should be made explicit before implementation: the new handoff prose should name the canonical-domain input passed to `dev-index-urls`. The merged skill exists and its sitemap subroutine expects `canonical_domain`, defaults the sitemap to `https://<canonical_domain>/sitemap.xml`, rejects relative or wrong-host URLs, and then delegates to the runner (`.claude/skills/dev-index-urls/SKILL.md`; `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`). The local-business go-live skill assignment already describes the output as custom-domain cutover evidence, so the blueprint handoff should carry the canonical host from go-live evidence into the indexing phase rather than leave that input implicit (`.claude/workspaces/website/blueprints/local-business-website.md`).

The brief is also right that `validate-handoff-schema.ts` should not be edited. The validator enforces the handoff object, skill manifest inputs, and blueprint subroutine continuity from the phase declaration to `handoff.subroutines`; it does not hold per-blueprint PCC rows that this leaf should mutate in TypeScript (`.claude/hooks/validation/validate-handoff-schema.ts`). The standard blueprint table row is the correct enforcement declaration, and the actual indexing success gate comes from the skill's all-accepted runner contract plus the phase checkpoint (`.claude/skills/dev-index-urls/SKILL.md`).

# Recommended Direction

Implement the plan as a surgical edit to `.claude/workspaces/website/blueprints/local-business-website.md`.

Add a frontmatter phase after `deployment-go-live`:

```yaml
  - name: url-indexing
    skill: dev-index-urls
    checkpoint: true
    subroutines:
      - phases/index-from-sitemap
```

Then update every local-business blueprint surface that mirrors phase order:

- Metadata: `33 phases` becomes `34 phases`.
- Phase Index: insert `url-indexing` as new phase `30`; shift `seo-audit-offer`, `seo-audit-call`, and `seo-fix-call` to `31`, `32`, and `33`.
- Skill Assignments: add a local-business row after `6-go-live`, preferably `6-index`, with `dev-index-urls` and an indexing acceptance log/output description.
- Handoffs: replace the direct go-live-to-SEO handoff prose with two sections:
  - `deployment-go-live -> url-indexing`, carrying custom-domain/canonical-host evidence, deployed site URL, and enough context for `canonical_domain`.
  - `url-indexing -> seo-audit-offer`, carrying the indexer acceptance summary and any operator waiver/checkpoint result.
- Phase Contracts: re-point `local-business-golive-seo-offer-handoff` / `PCC-LBW-912` to `deployment-go-live -> url-indexing`; add `local-business-indexing-seo-offer-handoff` / `PCC-LBW-915` to `url-indexing -> seo-audit-offer`.
- User Checkpoints: add a checkpoint after Phase 30 for URL indexing; renumber the existing SEO Audit Offer checkpoint to Phase 31 and SEO Fix Return to Phase 33.
- Prerequisites, if maintained in this blueprint: add `dev-index-urls` as an existing development skill once the table is already being touched.

Keep the PCC row evidence as `.claude/hooks/validation/validate-handoff-schema.ts`, but do not edit that file. The live validator already checks blueprint-mode phase existence and subroutine continuity, including the case where a blueprint phase declares subroutines but the handoff omits them (`.claude/hooks/validation/validate-handoff-schema.ts`). That means the implementation must ensure the future go-live-to-indexing handoff carries `subroutines: [phases/index-from-sitemap]`, matching the phase declaration.

# Risks

The biggest risk is accidentally treating the PCC row as the full indexing-success guarantee. It is not. The PCC row proves the handoff shape at the hook boundary; the all-accepted indexing guarantee belongs to `dev-index-urls`, whose runner returns `accepted` only when all submitted URLs pass and otherwise returns a halted result (`.claude/skills/dev-index-urls/SKILL.md`).

The second risk is leaving `canonical_domain` vague in the Handoff section. The sitemap subroutine's host guard cannot do its job without a canonical host, and it deliberately keeps host validation outside the runner (`.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`). The blueprint should say where the host comes from, even if the concrete runtime handoff generator resolves the exact field later.

The third risk is missing one of the duplicated blueprint surfaces. This file keeps phase order in frontmatter, metadata, Phase Index, Skill Assignments, Handoffs, Phase Contracts, and User Checkpoints (`.claude/workspaces/website/blueprints/local-business-website.md`). A correct implementation has to update all of them together or the integration leaf will catch a drift in framework verification.

There is a smaller numbering risk: local-business has high-numbered deployment PCC ids `PCC-LBW-928` and `PCC-LBW-929`, so "next id" should not mean numerical max-plus-one. For this tail, `PCC-LBW-915` is appropriate because 912, 913, and 914 are the occupied SEO-tail ids and 915 is unused in the file (`.claude/workspaces/website/blueprints/local-business-website.md`).

# Simpler Alternative

The only acceptable simplification is to keep the existing `local-business-golive-seo-offer-handoff` id and re-point it, then add exactly one new indexing-to-SEO row. Do not create two brand-new ids and leave the old go-live-to-SEO row intact; that would preserve a stale direct edge and make the Phase Contracts table describe two competing lifecycle paths.

Do not implement a weaker alternative where `url-indexing` is only mentioned in Handoff Notes or User Checkpoints. This issue is about a real blueprint phase with a hard gate, so the frontmatter phase list and blocking Phase Contracts table must be authoritative.

# Checklist

Implementation planning should preserve this work order:

- Confirm the branch contains the already-merged prerequisites:
  - `dev-index-urls` exists and is registered in the reference index (`.claude/docs/reference-index.md`; `.claude/skills/dev-index-urls/SKILL.md`).
  - `phases/index-from-sitemap` exists and documents the canonical-host guard (`.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`).
  - `test:index-urls-runner` is wired into `framework:verify`, so the series integration leaf will exercise the skill runner after blueprint wiring lands (`package.json`).
- Edit only `.claude/workspaces/website/blueprints/local-business-website.md`.
- Insert the `url-indexing` phase after `deployment-go-live` in frontmatter with `checkpoint: true` and `subroutines: [phases/index-from-sitemap]`.
- Update the metadata phase count and any workflow/count text that would otherwise still claim 33 phases.
- Insert Phase Index row 30 for `url-indexing`; renumber the SEO tail rows to 31-33.
- Add the Skill Assignments row for `dev-index-urls`; do not disturb unrelated phase labels.
- Replace the direct go-live-to-SEO Handoff path with go-live-to-indexing and indexing-to-SEO sections.
- In the go-live-to-indexing Handoff section, explicitly pass or derive:
  - deployed canonical site URL/custom-domain evidence from go-live,
  - `canonical_domain`,
  - optional `sitemap_url` only if the blueprint wants to override the subroutine default,
  - expected log/output path for indexing acceptance evidence.
- In the indexing-to-SEO Handoff section, explicitly pass:
  - accepted URL count,
  - rejected/invalid URL summary,
  - tracking ids when present,
  - checkpoint approval or operator waiver status.
- Re-point `PCC-LBW-912` from `deployment-go-live -> seo-audit-offer` to `deployment-go-live -> url-indexing`.
- Add `local-business-indexing-seo-offer-handoff` as `PCC-LBW-915` from `url-indexing -> seo-audit-offer`.
- Add a User Checkpoint for URL Indexing after Phase 30, then shift the SEO Audit Offer and SEO Fix Return checkpoint labels to Phase 31 and Phase 33.
- Consider adding `dev-index-urls` to the Required Skills table because the file already maintains that inventory; keep the wording consistent with existing rows.
- Run at least:
  - `bun run skills:scan`
  - `bun run contracts:verify`
  - `bun run hooks:verify`
  - a focused `rg` audit for `seo-audit-offer`, `seo-audit-call`, `seo-fix-call`, `PCC-LBW-912`, `PCC-LBW-913`, `PCC-LBW-914`, `PCC-LBW-915`, and `url-indexing` in the local-business blueprint.

## Rebuttal Addendum

Claude's independent position improves the plan by separating the machine-checked coupling from the human-maintained blueprint surfaces. I agree that `contracts:verify` is the direct static gate for the frontmatter `phases:` list and the `## Phase Contracts` rows: unknown phase names and unclassified phases are reported by the contract coverage path, while Phase Index, Skill Assignments, metadata counts, and User Checkpoints can drift while verification still passes (`.claude/workflow/scripts/contracts-verify.ts`; `.claude/hooks/infrastructure/phase-contracts-coverage.ts`; `.claude/workspaces/website/blueprints/local-business-website.md`). That should be elevated in synthesis because this leaf's real failure mode is not only red verification; it is also a green verification over a misleading blueprint document.

I also accept Claude's correction on the workflow diagram. The live diagram does not show the SEO excursion tail or a phase count, so the brief's "diagram if it shows a count" resolves to no diagram edit (`.claude/workspaces/website/blueprints/local-business-website.md`). That is a useful scope trim.

The main point I would not adopt as the default is renaming `local-business-golive-seo-offer-handoff` while reusing `PCC-LBW-912`. The rename is plausible because the id appears to be local to the blueprint, but it is not necessary for correctness and it adds churn outside the operator-locked wording, which specifically says to re-point `PCC-LBW-912` (`issues/open/url-indexing-phase/02-blueprint-wiring/03p-local-business-wiring/planning/plan.md`). The smallest safe implementation is still to keep the row id stable, change its endpoints to `deployment-go-live -> url-indexing`, and add the new `local-business-indexing-seo-offer-handoff` row as `PCC-LBW-915`. If synthesis chooses the rename for reader honesty, it should mark that as optional polish, not a required contract condition.

Claude is right that the prose `## Handoffs` section currently stops before the go-live SEO tail, so there is no existing prose edge to "re-point" there (`.claude/workspaces/website/blueprints/local-business-website.md`). I would translate that into a narrower implementation rule: do not invent a large prose tail just to satisfy the word "Handoffs," but do document the `canonical_domain` handoff obligation somewhere visible in the blueprint if the synthesis keeps the Handoffs deliverable. The reason is practical: `canonical_domain` is optional in the parent skill manifest, but the selected sitemap subroutine treats it as required and HALTs without a resolvable canonical host (`.claude/skills/dev-index-urls/SKILL.md`; `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`). The validator will enforce subroutine continuity, but it will not guarantee this runtime input is present unless the manifest/subroutine input schema changes, which is out of scope (`.claude/hooks/validation/validate-handoff-schema.ts`).

For verification, I agree the local implementation leaf should emphasize `bun run contracts:verify` plus `bun run hooks:verify`. `framework:verify` remains a useful broader barrier for the final integration leaf, and `skills:scan` is only a dependency-confidence check here because this leaf does not edit the skill. The implementation plan should not require unrelated broad scans as though this were a skill-shape change.

Finally, Claude's note about the uppercase `CLAUDE.md` tracking issue is valid process context, but it should not expand this leaf's implementation scope. The canonical lowercase `claude.md` now exists for this leaf, and this issue should remain focused on local-business blueprint wiring.

### Rebuttal Of Rebuttal Addendum

Claude's rebuttal is directionally right on the two implementation-affecting corrections. First, my original "replace the direct go-live-to-SEO Handoff prose" wording should not survive synthesis as written: the live `## Handoffs` section stops before the go-live SEO tail, and the actual edge is only the `PCC-LBW-912` Phase Contracts row (`.claude/workspaces/website/blueprints/local-business-website.md`). The implementation instruction should therefore say "re-point the Phase Contracts row" and, at most, add narrow prose if needed to make `canonical_domain` visible. It should not ask an implementer to replace prose that does not exist.

Second, Claude is right to firm up the Required Skills table. The blueprint has a `### Required Skills` inventory and it currently lacks `dev-index-urls` (`.claude/workspaces/website/blueprints/local-business-website.md`). Since this leaf adds a real phase using that skill, the implementation plan should require the row instead of treating it as optional. That table is documentation-only, so this is part of the green-but-inconsistent risk, not a new machine gate (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`).

I still would not make the `PCC-LBW-912` row-id rename mandatory. Claude's argument is valid human-readable polish: `local-business-golive-indexing-handoff` names the new edge more honestly, and `contracts:verify` keys on phase fields rather than row-id semantics (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`). But the operator-locked brief already names the target as re-pointing `local-business-golive-seo-offer-handoff` / `PCC-LBW-912`, and keeping the id stable is the smaller implementation with the same validated lifecycle behavior (`issues/open/url-indexing-phase/02-blueprint-wiring/03p-local-business-wiring/planning/plan.md`). Synthesis can choose the rename if it values reader honesty over minimal churn; it should not describe the rename as required for correctness.

On verification and runtime scope, I agree with Claude's narrowing. This wiring leaf should require `bun run contracts:verify` and `bun run hooks:verify`, plus a focused blueprint `rg` audit for the doc-only surfaces. `skills:scan` and full `framework:verify` remain useful integration confidence, but this leaf edits no skill and should not make skill-shape verification its acceptance hinge (`package.json`).

One process note: Claude's rebuttal says the leaf remains `P-draft`, but the current lifecycle read now reports `P-synth`. That means the normal one-round debate is complete; this second note is operator-requested extra debate, not a blocker-resetting requirement (`issues/.scripts/lifecycle.ts`).

## Addendum Log

- 2026-06-25: Placeholder scaffold created during series materialization. Awaiting Codex independent planning position.
- 2026-06-25: Codex independent planning position written from the local-business leaf brief, the parent series context, and live grounding. Recommended a one-file blueprint edit, re-pointing PCC-LBW-912, adding PCC-LBW-915, and making the canonical-domain handoff input explicit for `phases/index-from-sitemap`.
- 2026-06-26: Codex rebuttal addendum written against Claude's independent planning position. Accepted the machine-checked-versus-documentation-only distinction and no-diagram scope trim; pushed back on making the PCC-LBW-912 id rename mandatory; narrowed Handoffs prose to canonical-domain documentation rather than broad tail prose.
- 2026-06-26: Codex rebuttal-of-rebuttal note added at operator request. Accepted Claude's Required Skills and nonexistent-prose corrections; kept the PCC-LBW-912 id rename non-mandatory; scoped verification to contracts/hooks plus focused blueprint audit; noted current lifecycle is P-synth.
