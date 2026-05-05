# Position

The implementation work for [16] is significantly smaller than the planning brief might suggest, because the framework has been pre-wired to receive [16] for several iterations now. Two pieces of live evidence change the shape of the work:

1. `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/target-resolution.md` already declares the full `target_site_tokens` schema (`brand_tokens`, `service_tokens`, `body_scrape_sentinels` required; `location_tokens`, `competitor_domain_tokens`, `cluster_taxonomy` analyst-authored conditional), already defaults `toxicity_window_days` to 90, and already HALTs with `EMPTY_TARGET_SITE_TOKENS` when required arrays are empty. The [04] back-edit is a confirmation, not a schema build-out.
2. `.claude/skills/test-audit-backlink-portfolio/kit/disavow-rules/rules-adopted.md` already encodes all four [16]-relevant rules: `tier-primary-toxic-tail` (Tier 1/2/3 enter pool, no [16] line alone), `link-grade-target-scope-consensus` with the sponsored/UGC stricter rule (matches the live `disavow-tail-build.md` line-for-line), `topicality-corroborated`, and `two-detector-consensus-gate`. The first rule even names `kit/patent-reference/us-8577893.md`, `us-8407231.md`, `us-7603345.md`, `us-10235423.md` as provenance and points at `issues/backlink-audit-blueprint/P-draft-16-backlink-audit-toxicity-tiering/planning/plan.md`. The [11] back-edit is a provenance pointer refresh, not a rules authoring pass.

That collapses the implementation surface to: (a) one new subroutine file, (b) two new kit roots with their entries, (c) one resolver INDEX edit, (d) one patent INDEX `binds_to_subroutines` extension, (e) one provenance line refresh in `rules-adopted.md`, (f) fixture additions, (g) registration plus kit-smoke. Every other "back-edit" the planning brief enumerates is either no-op or owned by a different issue. That recognition is the most important framing decision for this implementation pass.

The remaining real work is concentrated in two areas:

- **Authoring the toxicity-rules and spam-signals kits with patent-kit fidelity.** Each tier file must follow the patent-kit schema (frontmatter + mechanism summary + detection-pattern hooks + caveats + verbatim citation strings + source links to `kit/patent-reference/<key>.md`). The citation strings must be byte-for-byte identical to the patent INDEX entries; the patent INDEX is the source of truth and the validator HARD-fails on mismatch. The spam-signals README must explicitly enumerate what is NOT in the kit so future analysts don't try to put serviceco vocabulary there.
- **Authoring `analysis/toxicity-tiering.md` to match the live skill convention.** Single markdown file with frontmatter modeled on `disavow-tail-build.md` and `anchor-classification.md`. Procedure is mechanical from the planning brief's evaluation order. The trap is in the conditional rule gating: if `target_site_tokens.competitor_domain_tokens` is empty, the Tier 3 competitor-domain hit rule is a no-op (not a HALT); if `cluster_taxonomy` is empty, cluster lookup is a no-op (not a HALT); if `body_scrape_sentinels` is empty, the Tier 3 long-form rule's body-scrape predicate degrades the rule into a no-op. Conditional gating keeps the subroutine usable for verticals that don't author every optional list, which is the framework's whole reusability premise.

I take three implementation positions:

1. **Aggregate once; write twice from the same value.** The CSV row count, the JSON summary counts, and the manifest block must always match. The simplest way to guarantee that is to build the `ToxicLinkRow[]` array once in memory, derive a single `toxicity_summary` object from it, and then serialize that object to both the JSON file and the manifest block in the same pass. Never recompute the summary from disk reads.

2. **Conditional rule gating, not conditional schema validation.** `prep/target-resolution.md` already validates required fields and HALTs on missing required tokens. [16] should not re-validate the schema. Instead, [16] should treat each evaluation rule that depends on an optional list (`competitor_domain_tokens`, `body_scrape_sentinels`, `cluster_taxonomy`) as conditionally enabled by token-list non-emptiness. An empty `competitor_domain_tokens` means the Tier 3 step 1c rule cannot fire — the subroutine still runs successfully and produces a valid CSV; it just never assigns Tier 3 by competitor-domain hit for that vertical.

3. **Provenance pointer is a one-time text refresh.** `rules-adopted.md` line 20 currently points at `issues/backlink-audit-blueprint/P-draft-16-backlink-audit-toxicity-tiering/planning/plan.md`. That path is stale (issue has moved through `P-synth` → `I-draft` already). Update it to the I-draft path now; the merge step at `D-merge-...` will refresh it once more. Do not try to make the pointer issue-state-agnostic — that's over-engineering for a path that gets touched twice in the issue's lifetime.

The trap on this implementation is the temptation to author new disavow rules in `rules-adopted.md` because the planning brief's "Integration with [11]" section reads like a rules specification. Reading the live `rules-adopted.md` first prevents that error: the rules are already there, written under the assumption that [16] would land. New rule authoring would create a duplicate rule pair that the validator would reject and that the analyst would have to reconcile.

A second trap is registering the subroutine before the kits exist. `meta-update-skill-subroutines` and the registration validators may inspect `depends_on` references; if `kit/toxicity-rules/` is not yet on disk when registration runs, the registration may fail or quietly omit the dependency edge. The execution order keeps registration in phase 7, after every dependency is in place.

# Recommended Direction

Run the implementation in seven phases as the implementation/plan.md describes, with two precision points:

**Phase 4 (subroutine authoring) frontmatter sketch.** Match `disavow-tail-build.md`'s frontmatter shape literally, then specialize. Concretely:

```yaml
---
name: "analysis/toxicity-tiering"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  Classify in-window target backlinks into the four-tier patent-grounded
  toxicity classification (Tier 0/1/2/3) and emit raw/toxic-links.csv,
  raw/toxic-links-summary.json, and manifest.toxicity_summary.
inputs:
  required:
    - key: "run_root"
      type: "path"
      description: "Path shaped as seo/<site-slug>/backlink-pulls/<timestamp>/."
    - key: "manifest_path"
      type: "path"
      description: "Run manifest containing target_site_tokens and toxicity_window_days."
    - key: "backlink_pull"
      type: "object"
      description: "Canonical in-memory BacklinkPull from data/csv-normalise. Target scope only."
outputs_written:
  - path: "seo/<site-slug>/backlink-pulls/<timestamp>/raw/toxic-links.csv"
    type: "text/csv"
  - path: "seo/<site-slug>/backlink-pulls/<timestamp>/raw/toxic-links-summary.json"
    type: "application/json"
  - path: "[manifest_path]"
    description: "Manifest updated with toxicity_summary."
outputs:
  - key: "toxic_link_rows"
    type: "ToxicLinkRow[]"
    description: "In-memory tiered link rows."
  - key: "toxicity_summary"
    type: "object"
    description: "manifest.toxicity_summary value."
---
```

The `inputs` shape mirrors `disavow-tail-build.md`'s use of `run_root` plus `manifest_path`. The `outputs_written` shape lists the two raw artifacts plus the manifest update target. The `outputs` shape returns both the in-memory rows (so callers can consume them without re-parsing the CSV) and the summary object.

**Phase 4 procedure ordering inside the subroutine doc.** Mirror `disavow-tail-build.md`'s procedure section style. Step list:

1. Validate inputs and target-only scope. HALT `WRONG_SCOPE` if the BacklinkPull is competitor-scope.
2. Read the manifest. HALT `MISSING_TARGET_SITE_TOKENS` if `target_site_tokens` is missing entirely (defensive — `prep/target-resolution.md` should have already failed before this).
3. Resolve `toxicity_window_days` (manifest value or 90 default).
4. Filter `BacklinkPull.links` by `first_seen >= now() - toxicity_window_days`. Off-window rows are dropped here and never enter tier evaluation.
5. For each in-window link: invoke `libraries/free-text-stripping.md` with the anchor and target tokens. Apply the evaluation order from `kit/toxicity-rules/EVALUATION-ORDER.md`. Conditional rules degrade to no-ops when their token list is empty.
6. Cluster lookup against `target_site_tokens.cluster_taxonomy` for Tier 1 and Tier 2 rows; `cluster` stays `null` for Tier 0, Tier 3, and when `cluster_taxonomy` is empty.
7. Sort the rows: Tier 1 → Tier 2 → Tier 3 → Tier 0, then by `first_seen` ascending.
8. Aggregate counts into a `toxicity_summary` object.
9. Write `raw/toxic-links.csv` with the fixed column order.
10. Write `raw/toxic-links-summary.json` with the fixed schema, derived from the same `toxicity_summary` object.
11. Update the manifest: read-modify-write through a temp file in the same directory, then atomic rename (mirrors `prep/target-resolution.md`'s manifest mutation pattern).
12. Return `(toxic_link_rows, toxicity_summary)`.

**Phase 5 (cross-reference confirmations) explicit non-edits.** Document in the implementation commit / changelog that `prep/target-resolution.md`, `analysis/disavow-tail-build.md` frontmatter, and `kit/disavow-rules/rules-adopted.md` rules are intentionally not modified beyond the provenance pointer. This prevents reviewer confusion ("why isn't [04] touched") and protects against a later cleanup pass accidentally adding redundant validations.

# Risks

- **R1: Re-implementing free-text stripping.** If the subroutine's procedure section embeds even a snippet of the regex order, drift is introduced. Mitigation: the subroutine cites `libraries/free-text-stripping.md` by reference and never restates the rules.
- **R2: Citation-string drift.** Tier files must carry citation strings that exactly match `kit/patent-reference/INDEX.md`. A copy-paste error breaks the validator. Mitigation: copy the citation strings from the patent INDEX directly during authoring; kit-smoke-check catches mismatches.
- **R3: Forgotten `binds_to_subroutines`.** Each of `us-8577893`, `us-8407231`, `us-7603345`, `us-10235423` must list `analysis/toxicity-tiering` in its `binds_to_subroutines` column. Forgetting one breaks runtime resolution. Mitigation: edit the four rows in the same commit; verify with kit-smoke-check.
- **R4: Conditional rule gating tested only on the happy path.** If verification only runs the serviceco fixture (which has all optional lists populated), the conditional gating is untested. Mitigation: the vocabulary-swap fixture should leave at least one optional list empty (e.g., empty `competitor_domain_tokens` for the plumbing variant) to exercise the gating.
- **R5: Manifest write race with other subroutines.** If [16] runs concurrently with other subroutines that also mutate the manifest (e.g., [15]'s summary writes), atomic-rename collisions can lose writes. Mitigation: the same temp-file + atomic-rename pattern `prep/target-resolution.md` uses; the framework already serializes phase steps so concurrent manifest writes are not expected.
- **R6: JSON / manifest divergence under future rerun.** A reran subroutine may overwrite the JSON file but accidentally append to (or partially update) `manifest.toxicity_summary`. Mitigation: manifest write is read-modify-write replacing the entire `toxicity_summary` block, never a partial merge.
- **R7: Long-form Tier 3 rule fires on legitimate long branded anchors.** If `body_scrape_sentinels` is a generic word that appears in legitimate long branded text, Tier 3 misfires. Mitigation: the rule requires both `>80 chars` AND no domain/brand match AND a sentinel hit; the body-scrape sentinels in the planning brief are deliberately specific phrases like "monitoring that catches" and "stack treatments" that are unlikely in legitimate copy.
- **R8: Stale provenance pointer leaks into validators.** If `rules-adopted.md`'s `tier-primary-toxic-tail` provenance points at a non-existent issue path, a future link-checker may flag it. Mitigation: update at implementation; document in rollout notes that merge will refresh once more.
- **R9: kit-smoke-check.py expects fields the new kits don't have.** The smoke check may have per-kit-type field expectations (e.g., patent kits require `citation_string`). The two new kits introduce new kit types (`tier_rule`, `spam_signal`). If the smoke check is generic, it passes; if it's per-type, it may need extension. Mitigation: read the smoke check first; if it has per-type rules, plan a small extension as a sub-step.
- **R10: Reviewer-agent QA divergence.** The reviewer-agent QA pass per the `implement-issue` skill convention may surface findings that the regression checklist misses (e.g., naming convention drift, frontmatter-key ordering). Mitigation: budget for one fix pass after the reviewer-agent.

# Simpler Alternative

The simpler alternative is a strict "documentation-only" implementation that ships the subroutine markdown plus the kits but skips fixture extension and runs no verification beyond `kit-smoke-check.py`. Rejected because:

- The acceptance criteria require the subroutine to actually run against the canonical fixture and produce both raw artifacts; that requires fixture content covering every tier and edge case.
- [13]'s test corpus is already supposed to gain the tier-0/1/2/3 fixtures per the planning brief; this implementation owns the fixture extension because it is the producer.
- Without the sponsored-with-tier-1 fixture and a verified withhold round-trip through [11], the most important failure mode (over-disavow of legitimate sponsored links) is unverified.

A second simpler alternative: skip the JSON summary file and have [10] read the manifest directly. Rejected per the planning synthesis decision — phase-boundary stability requires a fixed file artifact.

A third simpler alternative: drop the `binds_to_subroutines` extension because the patent INDEX is informational. Rejected because the runtime resolver looks up bindings to surface "which subroutines cite this patent," and the team report renderer surfaces that mapping. Forgetting it would silently degrade renderer output.

A fourth simpler alternative: emit the CSV with `patent_citation_keys` as a column and skip the read-time-resolution requirement for [11] / [12]. Rejected per the planning synthesis decision — the CSV stability vs. patent-kit-stability tradeoff was already resolved in favor of read-time resolution.

# Checklist

**Phase 1 — Toxicity-rules kit.**
- [ ] `kit/toxicity-rules/INDEX.md` lists tier_id → file path → patent_citation_keys.
- [ ] `kit/toxicity-rules/EVALUATION-ORDER.md` mirrors planning brief order; first-match-wins documented.
- [ ] `kit/toxicity-rules/tier-0.md` (no patent citation).
- [ ] `kit/toxicity-rules/tier-1.md` cites `us-8577893`, `us-8407231` byte-for-byte.
- [ ] `kit/toxicity-rules/tier-2.md` cites `us-8577893` byte-for-byte.
- [ ] `kit/toxicity-rules/tier-3.md` cites `us-7603345`, `us-10235423` byte-for-byte.

**Phase 2 — Spam-signals kit.**
- [ ] `kit/spam-signals/INDEX.md`.
- [ ] `kit/spam-signals/README.md` explicitly lists what is NOT in the kit.
- [ ] `kit/spam-signals/spam-vendor-tokens.md` with provenance per token.
- [ ] `kit/spam-signals/telegram-patterns.md`.
- [ ] `kit/spam-signals/generic-anchors.md`.

**Phase 3 — Resolver INDEX updates.**
- [ ] `kit/INDEX.md` adds `toxicity-rules` and `spam-signals` rows.
- [ ] `kit/patent-reference/INDEX.md` `binds_to_subroutines` extended on four rows.

**Phase 4 — Subroutine.**
- [ ] `subroutines/analysis/toxicity-tiering.md` exists as a single file.
- [ ] Frontmatter complete (name, parent_skill, version, subroutine_kind, description, inputs, outputs_written, outputs).
- [ ] Procedure section mirrors the 12-step ordering above.
- [ ] HALT conditions: `WRONG_SCOPE`, `MISSING_TARGET_SITE_TOKENS`, `KIT_RESOLUTION_MISS`, `FREE_TEXT_STRIPPING_LIBRARY_MISSING`.
- [ ] No regex order restated; all stripping by reference.
- [ ] No `spam_score_raw` or `SS<30`.
- [ ] Conditional rule gating documented for `competitor_domain_tokens`, `body_scrape_sentinels`, `cluster_taxonomy`.

**Phase 5 — Cross-reference confirmations.**
- [ ] Confirm `prep/target-resolution.md` is unmodified (schema already satisfies).
- [ ] Confirm `analysis/disavow-tail-build.md` frontmatter is unmodified (`toxic_links_csv` already required).
- [ ] Refresh `kit/disavow-rules/rules-adopted.md` `tier-primary-toxic-tail` provenance line to the I-draft path.
- [ ] Confirm `libraries/free-text-stripping.md` `Known consumers` references the landed subroutine path.

**Phase 6 — Fixture and verification.**
- [ ] Canonical fixture extended with Tier 0, Tier 1, Tier 2, Tier 3, off-window, empty-window, missing-tokens, sponsored-with-tier-1 fixtures.
- [ ] Vocabulary-swap fixture (plumbing) included with at least one optional token list left empty to exercise conditional gating.
- [ ] Subroutine run produces `raw/toxic-links.csv` with fixed column order.
- [ ] CSV sorted Tier 1 → Tier 2 → Tier 3 → Tier 0, then by First seen ascending.
- [ ] `raw/toxic-links-summary.json` matches schema.
- [ ] JSON payload equals `manifest.toxicity_summary` payload.
- [ ] CSV row count equals `total_in_window`.
- [ ] Empty-window run does not block; emits header-only CSV and JSON `total_in_window: 0`.
- [ ] Missing required tokens HALT at `prep/target-resolution.md`, never reach [16].
- [ ] Competitor-pull dispatch HALT at [16]'s scope guard.
- [ ] Sponsored Tier 1 row withheld by [11] (regression through [11] with the new fixture).
- [ ] Vocabulary swap to plumbing tokens shifts cluster mapping and tier assignments without code change.

**Phase 7 — Registration and smoke.**
- [ ] `meta-update-skill-subroutines` registers `analysis/toxicity-tiering`.
- [ ] `kit-smoke-check.py` exits 0.
- [ ] Reviewer-agent QA pass complete; one fix pass budgeted if findings surface.

**Sign-off prerequisites.**
- [ ] Both consultants agree the seven-phase ordering and the conditional rule gating contract.
- [ ] Both consultants agree the implementation does not author new disavow rules.
- [ ] Both consultants agree the manifest schema is left intact.
- [ ] Both consultants agree the simpler alternative is rejected.
- [ ] User approves before execution.

## Rebuttal Addendum

This responds to Codex's independent implementation position only — not to any later Codex rebuttal.

Both positions converge on the architectural core: single-md subroutine at the live skill path, two new kit roots, no parallel logic for stripping or schema, target-only scope, off-window exclusion before tiering, no `spam_score_raw` consumption, no new disavow rules, two-detector consensus preserved at [11]. Where Codex pushes back, four points are correct on the live evidence and should be adopted; one point is a real procedural disagreement worth resolving in synthesis; one is moot because the underlying state changed during this round.

**Conceded — registration mechanism. Codex wins.** I called for `meta-update-skill-subroutines` from the planning brief. Verified: no `meta-update-skill-subroutines` file exists anywhere in the worktree (`Glob **/meta-update-skill-subroutines*` returns zero matches). The `SKILL.md` "Subroutines" table at `.claude/skills/test-audit-backlink-portfolio/SKILL.md` is the actual registration surface — every existing subroutine is registered as a row there with `id | purpose | use when | multi-fit | key inputs | key outputs`. Phase 7's "registration" step must be edited to: append one row to the SKILL.md table for `analysis/toxicity-tiering` with the appropriate `key inputs` (`BacklinkPull, manifest_path`) and `key outputs` (`ToxicLinkRow[], ToxicLinkSummary, raw/toxic-links.csv, raw/toxic-links-summary.json`). No CLI invocation.

**Conceded — verification script set. Codex wins.** I listed only `kit-smoke-check.py`. Verified: `scripts/` contains five verifiers (`kit-smoke-check.py`, `verify-canonical-pull-fixture.py`, `verify-diff-fixture.py`, `verify-disavow-tail-build-fixtures.py`, `verify-validation-fixtures.py`). Phase 6 / 7 verification must run all five — not because [16] depends on all five, but because [16] touches kit indexes, the canonical-pull fixture, and indirectly the disavow-tail-build fixture path; running all five catches cross-fixture drift the narrow run would miss.

**Conceded — `ToxicLinkSummary` is the established named type. Codex wins.** I called the JSON shape `toxicity_summary` (the manifest key). Verified: the live SKILL.md rows for `report/render-client-report` and `report/render-team-report` literally declare `LinkGradeSummary, ToxicLinkSummary` as typed `key inputs`. The `ToxicLinkSummary` name is already the convention; using a different name in [16] would create a typed-handoff gap with the renderers. Adopt `ToxicLinkSummary` as the formal type name in the subroutine doc; `manifest.toxicity_summary` remains the manifest key (it's the same payload, named in two places — type at the contract level, key at the storage level).

**Conceded — citation resolver-key shape. Codex wins on the existing convention.** I proposed citation lookup "keyed by `Tier` value" (e.g., `Tier 1` → resolver). Codex argues the existing validation/renderer fixture style uses stable resolver keys like `toxicity-tier-1`. The framework's `kit/INDEX.md` lists per-kit resolvers with stable keys; using a Tier-name-as-key path would create a parallel lookup convention. Adopt: `kit/toxicity-rules/INDEX.md` exposes resolver keys `toxicity-tier-0`, `toxicity-tier-1`, `toxicity-tier-2`, `toxicity-tier-3`. Each tier file's frontmatter declares its `patent_citation_keys`. Renderers and [11] resolve by the row's `Tier` value translated to the resolver key (`Tier 1` → `toxicity-tier-1` → patent keys via the tier file's frontmatter). Single deterministic path.

**Conceded — renderer back-edits and `analysis/diff-vs-prior-run.md` text updates belong in this implementation.** I had explicitly scoped renderer surfaces and the [10] diff-pointer switch out, deferring them to [12] and a follow-up cleanup. Codex's argument is sharper: the renderer files already exist, already declare `ToxicLinkSummary` as input, and already mention `[16] toxic-tier outputs` in their SKILL.md rows. If the renderer doc body still has stale "future toxicity-tiering" or ambiguous wording, leaving it stale until [12]'s own implementation rotates costs analyst confusion now for no gain. Same for `analysis/diff-vs-prior-run.md`: if [16] now provides the JSON file, a single-line pointer change in [10]'s subroutine is cheaper to land here than to track as a follow-up. Adopt: implementation includes text-only updates to `report/render-team-report.md`, `report/render-client-report.md`, `analysis/anchor-classification.md`, and `analysis/diff-vs-prior-run.md` where the existing wording references [16] in stale or future-tense form. Implementation does not author new renderer functionality; it cleans up references.

**Refined — `spam_score_raw` no-go is scoped to [16]'s consumption.** Codex correctly notes `spam_score_raw` is preserved in `data/csv-normalise.md` for user-uploaded CSV display and may render in team-report under "User-supplied CSV enrichment." My non-goal "Do not reference `spam_score_raw` or any `SS<30` threshold" should be tightened to: [16]'s subroutine, kits, and [11]'s `rules-adopted.md` may not reference `spam_score_raw` as a [16] input or as a render-gate threshold. Display of `spam_score_raw` elsewhere in the framework is unrelated and untouched.

**Stalemate moot — Codex's risk #1 about placeholder plan.md.** Codex's position was written when `implementation/plan.md` still had every section as `Pending`. The plan has since been substantively drafted in this same I-draft round and is no longer placeholder. Codex's risk #1 reads as fair when written; it's now resolved by the drafted plan. Synthesis can drop that risk from the active list.

**Stand by — conditional rule gating contract.** Codex did not object to the "empty optional list → rule degrades to no-op" contract. I stand by it as the correct mental model; [13]'s vocabulary-swap fixture should leave at least one optional list empty (e.g., `competitor_domain_tokens`) to exercise the gating path; if the swap fixture has all lists populated, conditional gating is unverified.

**Stand by — aggregate-once-write-twice.** Codex did not object. The contract: build `ToxicLinkRow[]` once, derive a single `ToxicLinkSummary` object once, serialize that object to both the JSON file and the manifest block in the same pass. Manifest write uses read-modify-write through a temp file and atomic rename, mirroring `prep/target-resolution.md`'s pattern. This is the load-bearing invariant for "JSON and manifest never drift."

**Stand by — seven-phase ordering, with Codex's two-block packaging as compatible.** Codex offers a "two commits / two work blocks" simpler alternative: (1) contract + kit slice; (2) integration + verification slice. My seven-phase ordering is fully compatible — phases 1-4 = block 1; phases 5-7 = block 2. Either packaging is acceptable; the dependency invariant (registration last, after kits exist on disk and `depends_on` references resolve) is preserved by both.

**Stand by — `git --no-pager diff` pre-finalize gate.** Codex's checklist item to inspect the diff before finalizing is procedural good practice; adopt it explicitly in phase 7.

**Net change for synthesis.** The synthesized `implementation/plan.md` should: (1) replace the `meta-update-skill-subroutines` step with a SKILL.md table-row append; (2) expand phase 6/7 verification to all five `scripts/` verifiers; (3) name the in-memory and JSON shape `ToxicLinkSummary` (manifest key remains `toxicity_summary`); (4) commit to `toxicity-tier-{0,1,2,3}` resolver keys in `kit/toxicity-rules/INDEX.md`; (5) move `report/render-team-report.md`, `report/render-client-report.md`, `analysis/anchor-classification.md`, and `analysis/diff-vs-prior-run.md` text-only refresh edits from "out of scope" / "addendum" into a phase 5 sub-step explicitly bounded to "stale-reference cleanup, no new functionality"; (6) tighten the `spam_score_raw` non-goal to "[16]'s subroutine, kits, and [11]'s `rules-adopted.md` only." Conditional rule gating, aggregate-once-write-twice, manifest write pattern, registration order, and the simpler-alternative rejection all stand unchanged.

## Addendum Log

- 2026-05-04: Rebuttal addendum written against Codex's independent implementation position only. Conceded five points (registration mechanism is SKILL.md table edit not CLI command; verification runs all five `scripts/` verifiers not just `kit-smoke-check.py`; the JSON / typed shape is the established `ToxicLinkSummary` not a generic `toxicity_summary`; resolver keys follow the `toxicity-tier-{0,1,2,3}` convention not Tier-name-as-key; renderer and `analysis/diff-vs-prior-run.md` text-only stale-reference cleanups belong in this implementation, not deferred). Refined one (the `spam_score_raw` no-go is scoped to [16]'s subroutine, kits, and [11]'s `rules-adopted.md`; preservation in `data/csv-normalise.md` and team-report's "User-supplied CSV enrichment" display is unrelated and untouched). Stood by conditional rule gating, aggregate-once-write-twice, manifest write pattern, seven-phase ordering, and the simpler-alternative rejection. Codex's rebuttal addendum was not read. Codex's risk #1 about placeholder plan.md is moot; the plan was substantively drafted in this round.
- 2026-05-04: Initial independent implementation position written from `implementation/plan.md` and `../planning/plan.md` plus live framework state. `implementation/codex.md` was not read. Notable framing: the implementation surface is materially smaller than the planning brief suggests because `prep/target-resolution.md` already implements the manifest schema and `kit/disavow-rules/rules-adopted.md` already encodes the four [16]-related rules. Concentrated work is in the new subroutine file, the two new kit roots, fixture extension, and registration.
- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
