# Position

Codex's implementation position: implement [07] as a contract-doc update to the existing `test-audit-backlink-portfolio` skill, but do not copy the planning brief's directory-style subroutine paths literally. The live skill uses the flat subroutine convention:

- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-classification.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/data/csv-normalise.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/csv-ingest-doctor.md`

So the new [07] subroutines should land as flat files:

- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-competitor-pull.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md`

The implementation should also update the existing contracts that currently block or omit competitor behavior:

- `prep/csv-ingest-doctor.md` currently says not to inspect `raw/competitors/`; [07] must replace that with optional directory validation plus strict three-file validation inside each present competitor folder.
- `data/csv-normalise.md` currently returns one target `BacklinkPull`; [07] must extend the return contract so competitor pulls are represented without breaking target classification callers.
- `prep/ahrefs-credentials-doctor.md` currently accepts a caller-supplied `min_quota_threshold`; [07] should document the expanded threshold formula and require the caller to pass the competitor-aware value rather than making the doctor discover clusters or call data endpoints.
- `phases/whole-skill-pull.md` currently returns only one `BacklinkPull`; [07] should update pull dispatch so API mode can run target pulls, normalise the target, discover competitors, pull competitor raw CSVs, normalise competitors, and return the enriched pull result.
- `SKILL.md` must advertise the three new subroutines in its catalog and update the pull-scope purpose/output language.

The implementation plan scaffold is currently stale and titled for issue 01. The synthesis pass should rewrite `implementation/plan.md` before execution, using the planning synthesis as the source of truth and resolving the one remaining return-shape ambiguity for `data/csv-normalise` / `whole-skill-pull`.

# Recommended Direction

Use a five-part implementation order.

1. Create the new flat subroutine contracts first.

   `analysis/competitor-discovery.md` should define:

   - cluster ranking from target clustered anchors by summed exact-match `refdomains`, ties by `cluster_id`;
   - primary keyword selection;
   - SERP top-three candidate capture per top-five cluster;
   - populated default filter config plus manifest override records;
   - raw-candidate and exclusion audit detail with `queried_keyword`, `serp_rank_at_discovery`, `registrable_domain`, `filter_rule_id`, `filter_source`, and `filter_reason`;
   - registrable-domain dedupe after filtering, with merged `source_clusters[]`;
   - deterministic slug derivation from canonical hostname.

   `data/ahrefs-competitor-pull.md` should be an orchestration contract, not a fourth Ahrefs endpoint family. It should call the existing anchors, referring-domains, and backlinks endpoint contracts with the competitor host/target override and write to `raw/competitors/<competitor-slug>/`.

   `analysis/competitor-benchmark.md` should run [06]'s classifier and clusterer per competitor with competitor-owned tokens and inherited audit-target taxonomy, then persist `analysis/competitor-benchmark.json`.

2. Update existing prep/data contracts next.

   `prep/csv-ingest-doctor.md` should keep target CSV validation unchanged, then validate `raw/competitors/` only when present. Missing competitor directory is valid. Any present competitor folder missing one of `anchors.csv`, `referring-domains.csv`, or `backlinks.csv` should HALT with a structured folder slug and missing-file/header detail.

   `data/csv-normalise.md` should avoid a parallel partial competitor type. My preference is:

   ```typescript
   interface BacklinkPullResult {
     target: BacklinkPull;
     competitors: Record<string, BacklinkPull>;
   }
   ```

   Then `phases/whole-skill-pull.md` and `SKILL.md` should be updated to say pull returns `BacklinkPullResult`, not bare `BacklinkPull`. This is a small contract break on paper, but it is clearer and less error-prone than hiding competitors inside an optional property on the target pull. If synthesis decides backwards compatibility is more important, the fallback is `BacklinkPull & { competitors: Record<string, BacklinkPull> }`, always present as `{}` for target-only runs.

3. Update API-mode dispatch explicitly.

   The current endpoint subroutines are target-bound because they read `manifest.target_url` and write directly under `raw/`. The competitor pull contract should define a narrow invocation context for competitor runs: target host/url override, output raw directory override, competitor slug, and quota line-item scope. Do not duplicate endpoint schemas.

4. Update registration and catalog surfaces.

   `SKILL.md` must add three lexicographically placed subroutine rows and change pull output wording from one `BacklinkPull` to the chosen result shape. If this repo expects `meta-update-skill-subroutines` to maintain catalogs, the implementation should use that route or match its existing table format exactly.

5. Verify by static contract checks, not live API calls.

   The issue is mostly markdown contract work. Verification should confirm file existence, catalog registration, stale contradictory lines removed, required interfaces present, and no live Ahrefs calls embedded in tests or examples.

# Risks

1. The planning synthesis says target-only runs should keep the existing target-only shape, but competitor support needs somewhere stable to return competitor pulls. This must be resolved in implementation synthesis. I recommend `BacklinkPullResult` because it makes illegal mixed states easier to see, but it requires updating every documented pull consumer in the skill.

2. The existing Ahrefs endpoint contracts are hard-coded to `manifest.target_url` and `raw/`. If the implementation only says "reuse them" without defining the override context, competitor pulls will either overwrite target CSVs or force duplicated endpoint docs.

3. `prep/csv-ingest-doctor.md` currently contains an explicit anti-requirement: "Do not inspect `raw/competitors/`." Leaving that sentence in place would make [07] internally contradictory even if new docs are added elsewhere.

4. Quota preflight belongs in setup, but top-five clusters are only known after target pull/classification. The implementation plan should not make `prep/ahrefs-credentials-doctor` discover clusters. It should document a conservative cap-based threshold supplied by the caller or setup orchestration.

5. Token derivation can get noisy if it overuses SERP titles. The day-one API rule should keep domain-label tokens mandatory and title-derived tokens optional/configurable as the planning synthesis says.

6. CSV competitor identity is under-specified unless each folder can resolve a host/registrable domain. The implementation plan should either require `manifest.json` sidecar fields for CSV competitors or define deterministic host derivation from folder slug, with optional sidecar brand tokens overriding only brand-token guesses.

# Simpler Alternative

If the implementation synthesis wants a smaller first cut, keep the same three new subroutines but defer API-mode title-derived brand-token enrichment. Use the registrable-domain second-level label for discovered competitors in API mode and optional `raw/competitors/<slug>/manifest.json.brand_tokens` in CSV mode. That preserves the correctness invariant that competitor classification never reuses audit-target brand tokens, while avoiding early overfitting to noisy SERP titles.

Do not simplify by dropping `backlinks.csv`, by using anchor-count cluster ranking, or by returning a partial competitor pull. Those alternatives recreate the planning-phase contract failures.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the stale scaffold into an issue-07 execution plan before implementation begins.
- [ ] Use flat subroutine file paths under `.claude/skills/test-audit-backlink-portfolio/subroutines/<partition>/<name>.md`.
- [ ] Create `analysis/competitor-discovery.md` with cluster ranking, SERP candidate capture, filter defaults, override audit, exclusion audit, dedupe, and slug rules.
- [ ] Create `data/ahrefs-competitor-pull.md` as an orchestrator over the three existing Ahrefs endpoint contracts.
- [ ] Create `analysis/competitor-benchmark.md` with `CompetitorBenchmark`, `BucketDistribution`, `ClusterCoverage`, `BenchmarkObservation`, persistence, and no-competitor behavior.
- [ ] Update `prep/csv-ingest-doctor.md` to remove the no-competitor-inspection rule and validate optional competitor folders strictly when present.
- [ ] Update `data/csv-normalise.md` to return the chosen target-plus-competitors result shape and keep competitor `BacklinkPull` contract-identical to target pulls.
- [ ] Update `prep/ahrefs-credentials-doctor.md` to document the competitor-aware quota threshold formula without adding endpoint calls.
- [ ] Update `phases/whole-skill-pull.md` to dispatch the competitor path in API mode and preserve CSV mode normalisation behavior.
- [ ] Update `SKILL.md` catalog and pull-scope output text.
- [ ] Verify the old contradictory lines are gone: `csv-ingest-doctor` must no longer say not to inspect competitors, and `SKILL.md` must no longer claim pull only returns one bare `BacklinkPull`.
- [ ] Verify no new docs invent report prose generation, patent detection, or diff behavior beyond handing off structured artifacts.

## Rebuttal Addendum

Claude's implementation position is strong on repo-grounding and should carry heavily into synthesis. I agree with these corrections:

- New subroutines must be flat `.md` files, not `SUBROUTINE.md` folders.
- The live quota model is `manifest.quota_cost` plus `manifest.pulls[]`; introducing `cumulative_quota_cost` would create drift.
- `target_site_tokens.cluster_taxonomy` is nested, and competitor token construction needs a per-field rule for all seven fields.
- `prep/csv-ingest-doctor.md` needs an actual reversal of the "do not inspect competitors" contract, including verification text and competitor-scoped HALTs.
- The registrable-domain requirement collides with the existing no-PSL posture, so the implementation plan must state a PSL-free approximation plus override path instead of pretending strict eTLD+1 is freely available.

Two parts of Claude's proposal need tightening before synthesis.

First, I would not preserve a shape where `data/csv-normalise` sometimes returns a bare `BacklinkPull` and sometimes returns `{ target, competitors }`. That conditional return type keeps nominal backwards compatibility, but it makes every caller branch on result shape before it can know whether competitor support exists. The lower-complexity long-term contract is an always-stable envelope:

```typescript
interface BacklinkPullResult {
  target: BacklinkPull;
  competitors: Record<string, BacklinkPull>;
}
```

Target-only runs return `competitors: {}`. This does change the documented pull contract, but [07] already changes pull from a target-only phase into a target-plus-competitors phase. A stable envelope is easier to validate, easier for [08]/[10]/[12]/[13] to consume, and avoids illegal "maybe this is an object, maybe it is a pull" states. If synthesis chooses Claude's conditional shape, it should at least require `phases/whole-skill-pull.md` to normalize the result before returning so downstream consumers see one shape.

Second, I agree the credentials doctor should not compute clusters, discover competitors, or call data endpoints. But I disagree that the doctor "does not change" at the contract level. Its input remains caller-supplied `min_quota_threshold`; its procedure remains a quota check. Still, its documentation and verification should explicitly say the threshold passed for API mode must already include the competitor cap formula from [07]. Otherwise the existing contract continues to look target-only and the quota regression that planning identified can reappear at the handoff boundary. Synthesis should update `SKILL.md`, `phases/whole-skill-setup.md`, and `prep/ahrefs-credentials-doctor.md` to document the same threshold responsibility, while keeping the doctor itself free of discovery logic.

I also agree with Claude's endpoint-override approach, with one guardrail: the override inputs should be framed as a single competitor pull context rather than loosely optional path/string switches. The existing endpoint subroutines can accept optional `target_override`, `output_dir_override`, and `pull_scope` only because the competitor orchestrator supplies them together. The docs should make target behavior the default and competitor behavior an explicit alternate invocation contract, so a future caller cannot pass only an output override and silently produce mismatched target metadata.

On PSL-free dedupe, Claude's Path A is the practical choice. I would phrase the result as "registry-domain approximation" rather than strict "registrable domain" in implementation docs, while retaining the planning intent: collapse obvious `www.` and subdomain variants and allow explicit overrides for multi-segment public suffixes. That keeps the implementation honest with `libraries/url-normalisation.md` and prevents a hidden dependency on the Public Suffix List.

Net: adopt Claude's live-repo corrections, per-field token table, PSL-free dedupe path, manifest override source, and endpoint override design. Keep Codex's stable `BacklinkPullResult` envelope as the preferred return contract, and update the credentials-doctor-facing docs so quota responsibility is visible at every setup/pull boundary.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
- 2026-05-02: Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and the live backlink audit skill contracts.
- 2026-05-02: Codex rebuttal addendum written against Claude's independent implementation position.
