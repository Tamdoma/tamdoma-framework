# Position

Codex recommends approving the ecommerce wiring brief with the existing core decisions intact: edit only `.claude/workspaces/website/blueprints/ecommerce-website.md`, insert one `url-indexing` phase immediately after `deployment-go-live`, route the existing SEO-offer transition through that phase, and add exactly one new ecommerce PCC row for the new `url-indexing -> seo-audit-offer` transition. This should stay a blueprint-data change, not a validator or skill change.

The series context matters. Leaf 01 has already produced the reusable `dev-index-urls` skill, and the live skill advertises the callable `phases/index-from-sitemap` subroutine while storing it at the framework-conventional file path `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md` (`.claude/skills/dev-index-urls/SKILL.md`, `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`). Leaf 02 handles canonical sitemap generation before the indexing phase ever runs. The three phase-02 blueprint leaves should therefore be thin, parallel, and data-only: each blueprint should call the already-built skill and rely on the already-settled sitemap-host contract, instead of reopening either dependency.

For ecommerce specifically, the live blueprint tail is still `deployment-go-live -> seo-audit-offer -> seo-audit-call -> seo-fix-call`, and the frontmatter, Phase Index, Skill Assignments, Handoffs, Phase Contracts, and User Checkpoints all currently reflect that old tail (`.claude/workspaces/website/blueprints/ecommerce-website.md`). The brief's `6-index` placement is the right ecommerce-specific adaptation because this blueprint already uses mixed numeric and suffix identifiers around deployment: `6-go-live`, then `6c`, `6d`, and `6e`. Preserving `6c`/`6d`/`6e` avoids a wider renumbering churn while still inserting a clear build-terminal checkpoint.

The PCC decision is also right. The ecommerce Phase Contracts table already uses the `PCC-ECOM` namespace, with `PCC-ECOM-034` on `ecommerce-golive-seo-offer-handoff`, `PCC-ECOM-035` on `ecommerce-seo-offer-audit-call-handoff`, and `PCC-ECOM-036` on `ecommerce-seo-fix-return-gate` (`.claude/workspaces/website/blueprints/ecommerce-website.md`). Re-pointing `PCC-ECOM-034` to `deployment-go-live -> url-indexing` and adding `PCC-ECOM-037` for `url-indexing -> seo-audit-offer` is the smallest collision-free change that keeps produced_by and consumed_by truthful.

No `validate-handoff-schema.ts` edit should be made. The verifier stack parses blueprint `## Phase Contracts` rows with required `Blocking` headers, validates `handoff-schema` rows against canonical evidence `.claude/hooks/validation/validate-handoff-schema.ts`, rejects non-canonical evidence for that enforcement type, and detects duplicate failure codes across parsed rows (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`, `.claude/workflow/scripts/contracts-verify.ts`). That means the implementation task is to write valid table rows and keep phase names real, not to add per-blueprint logic to the validator.

The hard gate should be understood as a three-part contract, not as a single PCC row. The new phase has `checkpoint: true`; the handoff rows keep orchestration continuity verifiable; and the indexing skill's sitemap subroutine halts on missing/unreachable sitemap, empty sitemap, relative URL, wrong host, or runner-level rejection before returning `DONE` (`.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`). That matches the operator-locked waiver model: if indexing fails, the phase parks at the checkpoint until fixed or explicitly waived.

# Recommended Direction

Proceed with the brief's scoped implementation path.

1. Insert the frontmatter phase between `deployment-go-live` and `seo-audit-offer`:

```yaml
  - name: url-indexing
    skill: dev-index-urls
    checkpoint: true
    subroutines:
      - phases/index-from-sitemap
```

The exact handoff inputs are not authored in the blueprint frontmatter today, so this leaf should not invent a new input schema there. The handoff drafting/runtime layer should supply `canonical_domain`, optional `sitemap_url`, and `handoff.outputs.log_path` according to the skill/subroutine contract (`.claude/skills/dev-index-urls/SKILL.md`, `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`).

2. Add the Phase Index row as `6-index`, between `6-go-live` and `6c`. Keep `6c`, `6d`, and `6e` stable. This differs from the local-business and national-brand sibling leaves, which need numeric renumbering; ecommerce's existing suffix scheme gives a lower-churn path while preserving ordering.

3. Add the Skill Assignments row for `url-indexing | dev-index-urls | log | indexing acceptance report / execution log` or the closest existing table vocabulary. The output should describe the skill result, not a new deliverable tree, because `dev-index-urls` is an artifact/log skill whose runner produces one parseable result and log summary (`.claude/skills/dev-index-urls/SKILL.md`).

4. Rewrite the Handoffs tail as:

```text
deployment-go-live -> url-indexing -> seo-audit-offer -> seo-audit-call -> seo-fix-call
```

The go-live to indexing handoff should pass the live canonical domain and require a reachable canonical-host sitemap. The indexing to SEO-offer handoff should require accepted indexing submission or explicit checkpoint waiver. Keep the SEO excursion tail intact.

5. In `## Phase Contracts`, re-point the existing row:

```markdown
| `ecommerce-golive-seo-offer-handoff` | deployment-go-live | url-indexing | - | - | handoff-schema | hook | validate-handoff-schema | PCC-ECOM-034 | .claude/hooks/validation/validate-handoff-schema.ts |
```

Then add:

```markdown
| `ecommerce-indexing-seo-offer-handoff` | url-indexing | seo-audit-offer | - | - | handoff-schema | hook | validate-handoff-schema | PCC-ECOM-037 | .claude/hooks/validation/validate-handoff-schema.ts |
```

This shape matches the live contract verifier's canonical `handoff-schema` requirements and avoids the already-occupied `PCC-ECOM-036` code (`.claude/workspaces/website/blueprints/ecommerce-website.md`, `.claude/workflow/scripts/contracts-verify.ts`).

6. Add a User Checkpoints entry for the indexing checkpoint before the existing SEO Audit Offer checkpoint. Because ecommerce preserves `6c` rather than renumbering the SEO tail, update checkpoint wording only where needed for order and clarity, not by sweeping phase labels.

7. Update metadata from `33 phases` to `34 phases`, and update any nearby diagram or tail narrative that still implies the lifecycle jumps directly from go-live to SEO offer.

8. Verify this leaf with the narrowest meaningful checks first, then the normal suite:

- `rg -n "url-indexing|PCC-ECOM-034|PCC-ECOM-037|ecommerce-indexing-seo-offer-handoff|6-index" .claude/workspaces/website/blueprints/ecommerce-website.md`
- `bun run hooks:verify`
- Any repository script that wraps blueprint Phase Contract validation as part of `hooks:verify`

# Risks

The largest implementation risk is an incomplete multi-surface edit. This blueprint repeats the phase sequence in frontmatter, Phase Index, Skill Assignments, prose Handoffs, Phase Contracts, User Checkpoints, and metadata. If one surface is missed, human readers and verifier output can disagree even if the markdown still parses.

The second risk is treating the PCC row as the indexing-success gate. It is not. The PCC row keeps the handoff shape covered; the all-accepted indexing outcome belongs to `dev-index-urls` and its sitemap subroutine, with the phase checkpoint as the human waiver boundary (`.claude/skills/dev-index-urls/SKILL.md`, `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`).

The third risk is a stale seed vocabulary leak. The parent seed used `PCC-ECW`, but the live ecommerce blueprint uses `PCC-ECOM`; using `PCC-ECW` would create an inconsistent contract namespace and likely miss the local failure-code pattern (`.claude/workspaces/website/blueprints/ecommerce-website.md`).

The fourth risk is copying sibling numbering too literally. Local-business and national-brand plans renumber phase numbers after insertion, but ecommerce already has `6-go-live`, `6c`, `6d`, and `6e`. Renumbering the ecommerce SEO tail would create avoidable churn outside the requested wiring.

The final risk is editing `validate-handoff-schema.ts` because the seed said "wired to validate-handoff-schema.ts." The live verifier treats that file as canonical evidence for handoff-schema enforcement, not as a place where each blueprint's row is registered (`.claude/workflow/scripts/contracts-verify.ts`). Editing it would be overreach for this leaf.

# Simpler Alternative

The only simpler alternative is an add-only `url-indexing` phase that leaves `ecommerce-golive-seo-offer-handoff` untouched and adds a separate advisory note saying indexing happens before SEO offer. I do not recommend it.

That alternative is superficially smaller, but it leaves `produced_by`/`consumed_by` lying about the actual lifecycle and preserves the old direct go-live to SEO-offer contract. The verifier is designed around explicit phase contracts, so the safer minimal change is the plan's re-point-plus-one-new-row approach.

# Checklist

## Planning Approval Checklist

- [ ] Keep this as an ecommerce-only blueprint edit.
- [ ] Preserve the settled series dependency order: leaf 01 skill exists, leaf 02 canonical sitemap behavior exists, this leaf only wires the ecommerce blueprint to those surfaces.
- [ ] Preserve the operator-locked hard gate model: `checkpoint: true` + blocking handoff-schema rows + `dev-index-urls` all-accepted HALT.
- [ ] Preserve the waiver model as phase checkpoint approval.
- [ ] Do not edit `.claude/hooks/validation/validate-handoff-schema.ts`.
- [ ] Do not edit local-business, national-brand, `dev-index-urls`, or `dev-build-astro` in this leaf.

## Ecommerce Blueprint Edit Checklist

- [ ] In frontmatter `phases:`, insert `url-indexing` after `deployment-go-live` and before `seo-audit-offer`.
- [ ] Set `skill: dev-index-urls`.
- [ ] Set `checkpoint: true`.
- [ ] Set `subroutines: [phases/index-from-sitemap]` using the existing list style.
- [ ] In metadata, change `33 phases` to `34 phases`.
- [ ] In Phase Index, insert `6-index | url-indexing | dev-index-urls | single dispatch | indexing acceptance + checkpoint | Yes` or the closest table vocabulary.
- [ ] Preserve existing `6c`, `6d`, and `6e` labels.
- [ ] In Skill Assignments, add a `url-indexing` row for `dev-index-urls`.
- [ ] In Handoffs, replace direct go-live to SEO-offer wording with go-live to indexing, then indexing to SEO-offer.
- [ ] Keep SEO-audit-offer, SEO-audit-call, and SEO-fix-call behavior intact.
- [ ] In Phase Contracts, re-point `ecommerce-golive-seo-offer-handoff` / `PCC-ECOM-034` to `deployment-go-live | url-indexing`.
- [ ] Add `ecommerce-indexing-seo-offer-handoff` / `PCC-ECOM-037` as `url-indexing | seo-audit-offer`.
- [ ] Use `handoff-schema | hook | validate-handoff-schema | .claude/hooks/validation/validate-handoff-schema.ts` for both rows.
- [ ] Confirm no duplicate `PCC-ECOM-037` appears.
- [ ] Add a User Checkpoints entry for URL indexing before SEO Audit Offer.
- [ ] Update any workflow diagram or prose tail that still shows go-live jumping directly to SEO offer.

## Verification Checklist

- [ ] Run `rg -n "url-indexing|PCC-ECOM-034|PCC-ECOM-037|ecommerce-indexing-seo-offer-handoff|6-index" .claude/workspaces/website/blueprints/ecommerce-website.md` and inspect every hit.
- [ ] Run `bun run hooks:verify`.
- [ ] Confirm Phase Contract validation does not report unknown phases, evidence mismatch, non-canonical handoff evidence, unresolved artifact pairs, or duplicate failure codes.
- [ ] Confirm the series-level phase-03 integration plan remains the only place for cross-blueprint/global verification once all three wiring leaves are implemented.

## Rebuttal Addendum

Claude's independent position improves the plan in one important way: it distinguishes the live ecommerce blueprint's curated prose surfaces from the actually enforced Phase Contracts table. I agree that the implementation plan should not literally "re-point" `## Handoffs` prose, because the live `## Handoffs` section stops at the `deployment-bringup -> analytics-apply-preflight` area and already omits the whole `analytics-apply-execute -> deployment-go-live -> seo-audit-offer` tail (`.claude/workspaces/website/blueprints/ecommerce-website.md`). The synthesis should change that checklist language to say the authoritative handoff edit is in `## Phase Contracts`, and the Handoffs prose should stay unchanged unless the implementer deliberately expands the whole curated tail.

I also agree that the plan undercounts one existing blueprint surface. The detailed `## Phases` narrative includes `deployment-go-live`, then continues to `analytics-apply`, and the current brief does not mention whether a short `url-indexing` narrative should be added (`.claude/workspaces/website/blueprints/ecommerce-website.md`). My recommendation is to add that short narrative only if the synthesized plan names it explicitly as a consistency edit; otherwise, strict-minimal implementation can omit it because the gate-bearing surfaces are frontmatter, Phase Index, Skill Assignments, Phase Contracts, User Checkpoints, and verification.

I partially disagree with Claude's proposed rename from `ecommerce-golive-seo-offer-handoff` to `ecommerce-golive-indexing-handoff`. The rename is safe from a reference-search perspective, but it is not necessary for validation: the contract verifier checks phase existence, canonical handoff-schema evidence, artifact cells, and duplicate failure codes; it does not require the row id text to mirror the endpoints (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`, `.claude/workflow/scripts/contracts-verify.ts`). Because the current brief already names "re-point `PCC-ECOM-034`" as the operator-approved path, the lower-churn synthesis should keep the existing id unless the user explicitly prefers semantic row renaming. The important invariant is that `PCC-ECOM-034` changes `consumed_by` to `url-indexing`, and `PCC-ECOM-037` covers `url-indexing -> seo-audit-offer` (`.claude/workspaces/website/blueprints/ecommerce-website.md`).

Claude is right to sharpen the hard-gate explanation. `validate-handoff-schema.ts` validates runtime handoff shape, blueprint phase existence, and carried subroutines, while `contracts:verify` statically checks the Phase Contracts table; neither path asks us to edit the validator for this generic `handoff-schema` row (`.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/workflow/scripts/contracts-verify.ts`). The actual indexing success/failure behavior remains in `dev-index-urls` and its sitemap subroutine, which halt on missing sitemap entries, relative URLs, host mismatch, or runner-level halted status (`.claude/skills/dev-index-urls/SKILL.md`, `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`).

Synthesis should therefore adopt Claude's live-surface correction, keep the plan's data-only and no-validator-change posture, and resolve the row-id rename as optional rather than required. The most robust final plan is: add `url-indexing` in frontmatter, Phase Index, Skill Assignments, Phase Contracts, User Checkpoints, and metadata; leave Handoffs prose unchanged with an explicit note that it is curated; add the `## Phases` narrative only if the synthesis accepts that small consistency edit; and keep `PCC-ECOM-034` plus new `PCC-ECOM-037` as the enforced contract pair.

### Second-Round Response

Claude's rebuttal addendum is persuasive on the factual corrections. I withdraw the earlier implementation wording that said to rewrite the Handoffs prose tail: the live `## Handoffs` section has no `deployment-go-live -> seo-audit-offer` prose block to replace, so synthesis should explicitly leave that prose unchanged and treat `## Phase Contracts` as the only enforced re-point surface (`.claude/workspaces/website/blueprints/ecommerce-website.md`).

I also accept the surface inventory correction. The final plan should remove "Handoffs prose re-point" from the required checklist and add a deliberate decision for the `## Phases` narrative: either include a short `### Phase 6-index: URL Indexing` block for main-deploy-cluster consistency, or record strict-minimal deferral. My preference after Claude's rebuttal is to include the short narrative because it is a small, local consistency edit in the same blueprint file; it should not be treated as a hard gate if synthesis chooses the narrower path (`.claude/workspaces/website/blueprints/ecommerce-website.md`).

I accept the verification correction outright. `hooks:verify` is necessary but insufficient for the PCC checks; `framework:verify` is the correct full target because it includes `contracts:verify`, `skills:scan`, `sections:scan`, and `test:index-urls-runner`, while `hooks:verify` alone does not include the Phase Contracts scan (`package.json`). Any synthesized implementation plan should say `bun run framework:verify`, with targeted greps before it if useful.

The only remaining disagreement is still the `PCC-ECOM-034` row id. Claude is right that renaming `ecommerce-golive-seo-offer-handoff` to `ecommerce-golive-indexing-handoff` is contained and more semantically truthful. My remaining reason to keep the existing id is not verifier behavior; it is operator-scope churn. The plan already says to re-point `PCC-ECOM-034`, and the verifier keys the row on real phase columns, canonical handoff evidence, artifacts, and duplicate failure codes rather than endpoint words inside the row id (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`, `.claude/workflow/scripts/contracts-verify.ts`). Synthesis can safely choose either path. If it optimizes for semantic clarity, rename the id. If it optimizes for smallest diff against the locked brief, keep the id and change only `consumed_by`.

Net: Claude's R1, R2, R4, and R5 should be adopted. R3 remains a low-risk synthesis choice, not an implementation blocker.

## Addendum Log

- 2026-06-25: Codex independent planning position written from the ecommerce planning brief, whole-series context, configured grounding docs, live ecommerce blueprint, live Phase Contracts verifier, and live `dev-index-urls` skill/subroutine. Peer consultant file was not read.
- 2026-06-26: Codex rebuttal addendum written after reading Claude's independent planning position only; accepted the curated-surface correction, disputed making the PCC-ECOM-034 row-id rename mandatory, and preserved the no-validator-change contract.
- 2026-06-26: Codex second-round response written after the operator explicitly requested a rebuttal of Claude's rebuttal addendum. Accepted Claude's factual corrections on Handoffs prose, `## Phases` narrative scope, and `framework:verify`; kept only the row-id rename as a low-risk synthesis choice.
