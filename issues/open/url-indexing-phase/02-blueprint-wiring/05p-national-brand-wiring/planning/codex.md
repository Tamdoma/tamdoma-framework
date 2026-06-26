# Position

Approve the planning brief's direction: this leaf should be a single-file national-brand blueprint wiring change, not a validator change, skill change, or cross-blueprint cleanup. The live national-brand blueprint still routes `deployment-go-live` directly into `seo-audit-offer`, lists 33 phases, and has no `url-indexing` phase in frontmatter or the Phase Index, so the issue is real and bounded to the target blueprint surface. `.claude/workspaces/website/blueprints/national-brand-website.md`

The series context supports this shape. Leaf 01 has already produced the `dev-index-urls` skill and the blueprint-pinned `phases/index-from-sitemap` subroutine, and the skill contract says selected `handoff.subroutines` execute exactly, with the sitemap subroutine owning the live sitemap, absolute URL, same-host, and runner-HALT behavior. `.claude/skills/dev-index-urls/SKILL.md`; `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`

The national-brand leaf should follow the same phase-02 pattern as the local-business and ecommerce leaf plans, while preserving national-brand naming: `national-brand-*` handoff ids, `PCC-NBW-*` failure codes, and the existing numeric Phase Index. The confirmed re-point target is `national-brand-golive-seo-offer-handoff` / `PCC-NBW-034`; `PCC-NBW-035` and `PCC-NBW-036` are occupied, so the new indexing-to-SEO row should be `PCC-NBW-037`. `.claude/workspaces/website/blueprints/national-brand-website.md`

One implementation detail needs sharper emphasis than the brief currently gives it: the live `## Handoffs` prose section does not currently document the go-live -> SEO tail after analytics execute. Implementation should therefore add the missing tail prose for go-live -> url-indexing and url-indexing -> seo-audit-offer, not merely "re-point" an existing prose subsection. The Phase Contracts table is the enforcement surface, but the handoff prose is still the human-readable blueprint contract. `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/docs/llm-context.md`

# Recommended Direction

Insert `url-indexing` in the frontmatter immediately after `deployment-go-live` and before `seo-audit-offer`, with `skill: dev-index-urls`, `checkpoint: true`, and `subroutines: [phases/index-from-sitemap]`. Do not add a new scope unless the existing phase naming convention requires one; the selected subroutine is the important dispatch contract. `.claude/workflow/skill-shape-contract.md`; `.claude/skills/dev-index-urls/SKILL.md`

Update every blueprint surface that repeats the phase sequence:

- Metadata: change `33 phases` to `34 phases`.
- Phase Index: insert `url-indexing` as new phase 30, then move `seo-audit-offer`, `seo-audit-call`, and `seo-fix-call` to 31, 32, and 33.
- Skill Assignments: add a `dev-index-urls` row after `6-go-live`; use a clear local table label such as `6-index` only for the table label, not as the YAML phase name.
- Handoffs: add prose for `deployment-go-live -> url-indexing` and `url-indexing -> seo-audit-offer`, carrying the live production URL/canonical domain, sitemap default, accepted/rejected/invalid URL summary, log path, and checkpoint behavior.
- User Checkpoints: add a checkpoint for URL indexing, then renumber the hardcoded SEO checkpoint labels from 30/32 to 31/33.

Update Phase Contracts by changing `national-brand-golive-seo-offer-handoff` so it now consumes `url-indexing`, then add `national-brand-indexing-seo-offer-handoff` from `url-indexing` to `seo-audit-offer` with `PCC-NBW-037`, `enforced_by: handoff-schema`, `blocks_at_kind: hook`, `blocks_at_target: validate-handoff-schema`, and evidence `.claude/hooks/validation/validate-handoff-schema.ts`. The contracts verifier treats `handoff-schema` as canonical only when that evidence path is exact, and it separately rejects duplicate failure codes. `.claude/workflow/scripts/contracts-verify.ts`

Do not edit `validate-handoff-schema.ts`. The validator owns generic handoff-v1 shape, selected-subroutine continuity, and skill input checks; it does not store per-blueprint PCC rows. `.claude/hooks/validation/validate-handoff-schema.ts`

# Risks

The main risk is an inconsistent duplicated blueprint surface: YAML phases, Phase Index, Skill Assignments, Handoffs prose, Phase Contracts, checkpoint labels, and metadata all need the same insertion. A green-looking Phase Contracts row is not enough if the human-facing tables still say the lifecycle jumps straight to SEO. `.claude/workspaces/website/blueprints/national-brand-website.md`

The second risk is overclaiming what the PCC row enforces. The handoff-schema row proves the handoff is structurally valid; the indexing success gate comes from the `dev-index-urls` all-accepted runner result plus the phase checkpoint. `.claude/skills/dev-index-urls/SKILL.md`; `.claude/workflow/orchestrator/handoff-schema.md`

The third risk is omitting subroutine continuity. Because the blueprint phase declares `phases/index-from-sitemap`, the spawned handoff must carry that same selected subroutine; the validator blocks mismatches with `phase-subroutines-not-carried` or related continuity errors. `.claude/hooks/validation/validate-handoff-schema.ts`

# Simpler Alternative

The only simpler safe alternative is still the same single-file blueprint edit, but with no new prose beyond the minimum required table rows. I do not recommend that shortcut here because the national-brand `## Handoffs` prose already stops before the terminal tail, and this issue is explicitly about lifecycle handoff wiring, not just a row in Phase Contracts. `.claude/workspaces/website/blueprints/national-brand-website.md`

Do not take the broader alternative of editing all three website blueprints from this leaf. The series deliberately split phase 02 into disjoint blueprint files so each leaf remains acceptance-independent. `issues/open/url-indexing-phase/SERIES.md`

# Checklist

- [ ] Keep scope to `.claude/workspaces/website/blueprints/national-brand-website.md`.
- [ ] Insert the frontmatter `url-indexing` phase between `deployment-go-live` and `seo-audit-offer`.
- [ ] Use `dev-index-urls`, `checkpoint: true`, and `subroutines: [phases/index-from-sitemap]`.
- [ ] Update metadata phase count from 33 to 34.
- [ ] Insert Phase Index row 30 for `url-indexing`; renumber the SEO tail to 31-33.
- [ ] Add the Skill Assignments row for `dev-index-urls` after `6-go-live`.
- [ ] Add or update `## Handoffs` prose for go-live -> indexing and indexing -> SEO offer.
- [ ] Re-point `national-brand-golive-seo-offer-handoff` / `PCC-NBW-034` to `deployment-go-live -> url-indexing`.
- [ ] Add `national-brand-indexing-seo-offer-handoff` / `PCC-NBW-037` for `url-indexing -> seo-audit-offer`.
- [ ] Keep `PCC-NBW-035` and `PCC-NBW-036` unchanged.
- [ ] Add the URL-indexing checkpoint and renumber hardcoded SEO checkpoint references.
- [ ] Do not edit `validate-handoff-schema.ts`, `dev-index-urls`, or any sibling blueprint.
- [ ] Run at least `bun run contracts:verify` for the Phase Contracts table.
- [ ] Run `bun run framework:verify` before calling the leaf implemented; this includes hooks, contracts, skill scan, and `test:index-urls-runner`. `package.json`

## Rebuttal Addendum

Claude's independent position is directionally right, and I would carry most of it into synthesis. The strongest addition is the series-level framing: this leaf is not merely "add a phase somewhere," it is one parallel blueprint-wiring leaf inside phase 02, with the phase-01 skill dependency already satisfied and phase 03 reserved for whole-series verification. That framing supports, rather than weakens, the planning brief's single-file boundary. `issues/open/url-indexing-phase/SERIES.md`

I agree with Claude's rejection of the add-only handoff alternative. The live national-brand Phase Contracts table already has `national-brand-golive-seo-offer-handoff` as `deployment-go-live -> seo-audit-offer` with `PCC-NBW-034`; after inserting `url-indexing`, leaving that direct handoff in place would describe a lifecycle edge that no longer exists. Re-pointing `PCC-NBW-034` to `deployment-go-live -> url-indexing` and adding `national-brand-indexing-seo-offer-handoff` as `PCC-NBW-037` is the correct minimal edit because `PCC-NBW-035` and `PCC-NBW-036` are occupied. `.claude/workspaces/website/blueprints/national-brand-website.md`

I would tighten one wording point in Claude's verification recommendation. "handoff-schema validation green for `national-brand-website.md`" is accurate as a contract goal, but the executable checklist should name the actual repo gates: at minimum `bun run contracts:verify` for Phase Contracts freshness/canonical evidence/duplicate failure-code checks, and `bun run framework:verify` before the leaf is considered implemented. The contracts verifier explicitly treats `handoff-schema` evidence as canonical only at `.claude/hooks/validation/validate-handoff-schema.ts` and rejects duplicate failure codes, while `framework:verify` includes the wider hook, contract, skill-shape, and indexer-runner checks. `.claude/workflow/scripts/contracts-verify.ts`; `package.json`

The only implementation emphasis I still want preserved from Codex's independent position is the live `## Handoffs` prose gap. Claude correctly says to update Handoffs prose, but synthesis should make explicit that the current prose section stops before the terminal go-live -> SEO tail. The implementer will likely need to add new prose for `deployment-go-live -> url-indexing` and `url-indexing -> seo-audit-offer`, not just edit an existing tail subsection. `.claude/workspaces/website/blueprints/national-brand-website.md`

Net: Claude strengthens the plan by placing this leaf in the whole-series dependency shape and by calling out list ordinals plus hardcoded phase-number updates in User Checkpoints. I see no material disagreement that requires operator choice. The synthesis should merge both positions into a single-file national-brand blueprint edit, with re-pointed PCC-NBW-034, new PCC-NBW-037, exact `phases/index-from-sitemap` subroutine continuity, all repeated blueprint surfaces synchronized, and no validator or sibling-blueprint changes. `.claude/workflow/skill-shape-contract.md`; `.claude/hooks/validation/validate-handoff-schema.ts`

### Rebuttal Of Rebuttal

Claude's rebuttal is right on two corrections and one useful runtime precision. First, the implementation checklist should name `bun run contracts:verify` because `## Phase Contracts` is the parsed contract table and `framework:verify` includes that gate. Second, the live `## Handoffs` section has no existing go-live -> SEO tail prose to re-point, so any handoff prose for this insertion would be newly added prose. Third, `canonical_domain` is runtime-required by `phases/index-from-sitemap` even though the skill manifest lists it as optional, so the go-live -> indexing handoff must carry a resolvable canonical host whether or not prose is added. `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workflow/scripts/contracts-verify.ts`; `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`

I still contest Claude's conclusion that tail handoff prose should become optional. The planning brief already names `Handoffs` as one of this leaf's synchronized blueprint surfaces, and the issue's acceptance shape is "phase, handoffs, PCC rows, and all surfaces validate," not "Phase Contracts only." The fact that the existing terminal tail is prose-free explains why the edit is an add rather than a re-point; it does not remove `## Handoffs` from this leaf's requested deliverables. `issues/open/url-indexing-phase/02-blueprint-wiring/05p-national-brand-wiring/planning/plan.md`

The synthesis can resolve the fork without operator input by choosing a bounded version of Codex's original position: add only the two new terminal handoff prose entries needed for this inserted lifecycle edge, and do not backfill unrelated deployment or SEO tail prose. That keeps the diff scoped to `national-brand-website.md`, honors the planning brief's explicit Handoffs surface, avoids a broad documentation cleanup, and still lets the enforced contract remain the Phase Contracts rows plus the skill checkpoint/HALT behavior. `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/skills/dev-index-urls/SKILL.md`; `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`

## Addendum Log

- 2026-06-25: Replaced the materialization placeholder with Codex's independent planning position. Kept rebuttal pending because this pass did not read or answer the peer consultant file.
- 2026-06-26: Added Codex rebuttal against Claude's independent planning position. Accepted Claude's series framing and add-only rejection, while preserving the explicit handoff-prose-gap and executable verification gate details for synthesis.
- 2026-06-26: Added an explicit operator-requested rebuttal-of-rebuttal. Accepted Claude's corrections on contracts verification, add-not-repoint wording, and canonical-domain runtime precision, while maintaining that bounded new Handoffs prose remains part of this leaf's planning surface.
