# Position

The implementation should proceed, but not from `implementation/plan.md` as it exists today. That file is still a placeholder. The real execution contract is currently the synthesized `../planning/plan.md`, plus live repo evidence in `.claude/skills/test-audit-backlink-portfolio/`.

My position: implement [16] as a documentation-and-contract change in the existing skill architecture, not as a new runtime subsystem. The live backlink-audit framework is organized around markdown subroutine contracts, kit resolver files, fixture inputs, and verification scripts. The smallest correct patch is therefore:

- add one registered single-file subroutine at `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md`;
- add the two kit roots `.claude/skills/test-audit-backlink-portfolio/kit/toxicity-rules/` and `.claude/skills/test-audit-backlink-portfolio/kit/spam-signals/`;
- update existing contracts that already reference [16] so they point at the final subroutine and kit surfaces consistently;
- extend fixture and verification coverage where the current suite already verifies citation resolver, report rendering, disavow consensus, and canonical-pull assumptions.

The current repo already contains several [16]-aware surfaces. `disavow-tail-build.md` already declares `toxic_links_csv` and enforces detector IDs including `toxicity-tiering`. `target-resolution.md` already writes `target_site_tokens` and defaults `toxicity_window_days` to `90`. `free-text-stripping.md` already owns URL, bare-domain, brand, whitespace, and lowercase stripping order. `source-citation-check.md`, report fixtures, and renderer fixtures already contain mock `toxicity-rules` resolver coverage. The implementation should tighten and complete these surfaces rather than create parallel logic.

# Recommended Direction

Use a narrow four-pass implementation.

1. Create the canonical [16] artifacts.

- Add `subroutines/analysis/toxicity-tiering.md` using the same frontmatter/table/procedure/checklist style as `analysis/ahrefs-spam-signals.md`, `analysis/anchor-classification.md`, and `analysis/disavow-tail-build.md`.
- Document the `ToxicLinkRow` and `ToxicLinkSummary` shapes in the subroutine.
- Make the procedure target-only, window-first, and first-match-wins.
- State that Tier 3 is evaluated before free-text stripping, then free-text stripping feeds Tier 2/Tier 1/Tier 0 decisions.
- State that off-window rows are dropped before tiering and never become Tier 0.
- State that `ahrefs_is_spam` is an evidence column only, not a tier input.

2. Add resolver-backed kit roots.

- Add `kit/toxicity-rules/INDEX.md`, `tier-0.md`, `tier-1.md`, `tier-2.md`, `tier-3.md`, and `EVALUATION-ORDER.md`.
- Use stable resolver keys for tier citation lookup, preferably one key per tier-level rule such as `toxicity-tier-1`, while each tier file lists the patent `citation_keys` it binds to.
- Add `kit/spam-signals/INDEX.md`, `README.md`, `spam-vendor-tokens.md`, `telegram-patterns.md`, and `generic-anchors.md`.
- Keep all target vocabulary out of the kit. Target vocabulary stays in `manifest.target_site_tokens`.

3. Register and back-edit only the touched contracts.

- Add `analysis/toxicity-tiering` to `.claude/skills/test-audit-backlink-portfolio/SKILL.md`.
- Add the new kit roots to `.claude/skills/test-audit-backlink-portfolio/kit/INDEX.md` and `kit/quickref.md` if those indexes list resolver roots.
- Update `analysis/anchor-classification.md` only to replace the "future toxicity-tiering" language with a current handoff note to [16].
- Update `analysis/diff-vs-prior-run.md` so its toxic-tail source is `raw/toxic-links-summary.json`, not the temporary patent-source-topicality stand-in.
- Update `report/render-team-report.md` and `report/render-client-report.md` only where [16] output wording is still ambiguous or still frames "toxicity" as only Ahrefs vendor signals.
- Confirm `analysis/disavow-tail-build.md`, `kit/disavow-rules/rules-adopted.md`, `analysis/ahrefs-spam-signals.md`, and `prep/target-resolution.md` already match the planning contract before editing them. Do not churn text that already says the right thing.

4. Verify through existing scripts plus one new focused verifier if needed.

- Run existing verification scripts after the patch:
  - `python .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py`
  - `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-validation-fixtures.py`
  - `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-disavow-tail-build-fixtures.py`
  - `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-diff-fixture.py`
  - `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`
- Add a focused toxicity-tiering fixture verifier only if existing scripts cannot assert the [16] contract without turning into broad text grep. The verifier should check the documented fixture rows, resolver keys, CSV columns, summary schema, off-window behavior, and target-only guard.

# Risks

1. **The implementation plan is not an execution contract yet.** The active `implementation/plan.md` says `Pending` in every substantive section. Implementation synthesis needs to turn the planning checklist into ordered, concrete steps before `implement-issue` runs.

2. **Registration can be done incorrectly.** The planning checklist says to run `meta-update-skill-subroutines`, but live repo notes in validation subroutines say that skill exists locally and there is no shell command on PATH. For this repo, registration appears to be the `SKILL.md` dispatch table edit, not a command invocation.

3. **Citation resolver shape needs a precise choice.** The planning plan says [11] and [12] resolve citations from `kit/toxicity-rules/INDEX.md` keyed by `Tier`. Existing validation and renderer fixtures use resolver-style keys such as `toxicity-tier-1`. Implementation should make this explicit so the row's `Tier` maps deterministically to a resolver key instead of inventing another citation lookup shape.

4. **Some [16] back-edits have already landed through adjacent issues.** `disavow-tail-build.md`, `rules-adopted.md`, `target-resolution.md`, `render-team-report.md`, `render-client-report.md`, and validation fixtures already mention [16]. A heavy-handed implementation could regress those decisions by rewriting already-correct contracts.

5. **`spam_score_raw` is allowed only as CSV enrichment display, not as [16] input.** `data/csv-normalise.md` preserves it for user-uploaded CSV display and `render-team-report.md` can display it under "User-supplied CSV enrichment". [16] must not consume it or mention `SS<30`.

6. **Phase wiring is easy to overreach.** `phases/whole-skill-pull.md` is a pull-scope orchestrator, not a full analysis orchestrator. The implementation should register [16] for explicit analysis handoffs and only edit phase wiring that actually owns analysis execution/promotion. Do not force [16] into pull scope.

7. **The legacy script is absent.** Implementation must not claim parity with `toxicity_report.py`; it implements the synthesized planning brief.

# Simpler Alternative

If implementation synthesis wants the smallest safe slice, do this in two commits or two work blocks:

1. Contract and kit slice:
   - add `analysis/toxicity-tiering.md`;
   - add `kit/toxicity-rules/`;
   - add `kit/spam-signals/`;
   - register the subroutine and kit roots.

2. Integration and verification slice:
   - update only stale [16] cross-references;
   - add or extend fixtures;
   - run the verification scripts.

Do not split the tier rules away from the subroutine. A registered [16] subroutine without resolver-backed tier rules would create a dangling detector contract.

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis so it is no longer placeholder-only.
- [ ] Confirm the active implementation targets are under `.claude/skills/test-audit-backlink-portfolio/`, not a nested `SUBROUTINE.md` layout.
- [ ] Add `subroutines/analysis/toxicity-tiering.md` with live-style frontmatter and a complete procedure.
- [ ] Define `ToxicLinkRow` fields, including `tier`, `reason`, `cluster`, evidence columns, and `patent_citation_keys`.
- [ ] Define `ToxicLinkSummary` fields matching `raw/toxic-links-summary.json` and `manifest.toxicity_summary`.
- [ ] Document the fixed CSV columns exactly as the planning brief lists them.
- [ ] Document the sort order: Tier 1, Tier 2, Tier 3, Tier 0, then `first_seen` ascending.
- [ ] Document window behavior: off-window rows are excluded before tiering.
- [ ] Document empty-window behavior: header-only CSV and zero-count summary.
- [ ] Document target-only behavior and competitor-pull dispatch block.
- [ ] Add `kit/toxicity-rules/INDEX.md`.
- [ ] Add `kit/toxicity-rules/tier-0.md`, `tier-1.md`, `tier-2.md`, and `tier-3.md`.
- [ ] Add `kit/toxicity-rules/EVALUATION-ORDER.md`.
- [ ] Ensure Tier 1 maps to `us-8577893` and `us-8407231`.
- [ ] Ensure Tier 2 maps to `us-8577893`.
- [ ] Ensure Tier 3 maps to `us-7603345` and `us-10235423`.
- [ ] Ensure all patent keys resolve through `kit/patent-reference/INDEX.md`.
- [ ] Add `kit/spam-signals/INDEX.md`, `README.md`, `spam-vendor-tokens.md`, `telegram-patterns.md`, and `generic-anchors.md`.
- [ ] Keep site-specific vocabulary out of `kit/spam-signals/`.
- [ ] Add `analysis/toxicity-tiering` to `SKILL.md`.
- [ ] Update `kit/INDEX.md` and `kit/quickref.md` for the two new kit roots if those indexes are resolver-root inventories.
- [ ] Update `analysis/anchor-classification.md` to treat [16] as current downstream reuse of free-text stripping.
- [ ] Update `analysis/diff-vs-prior-run.md` from temporary toxic-tail source language to `raw/toxic-links-summary.json`.
- [ ] Update report renderer wording so [16] is "Toxic-link audit (4-tier classification)" and [15] remains Ahrefs vendor-signal grading.
- [ ] Preserve [11]'s two-detector consensus gate; do not let Tier 1/2/3 render alone.
- [ ] Preserve sponsored/UGC stricter corroboration; do not introduce `SS<30`.
- [ ] Add fixtures for Tier 0, Tier 1, Tier 2, Tier 3, off-window, empty-window, missing target tokens, vocabulary swap, and sponsored Tier 1 withheld behavior.
- [ ] Add or extend verification so toxicity resolver keys, CSV schema, summary schema, and no-`spam_score_raw` invariants are asserted.
- [ ] Run the existing verification scripts listed above.
- [ ] Inspect `git --no-pager diff` before finalizing implementation to confirm no unrelated issue-file or case-only peer-file state was modified.

## Rebuttal Addendum

Claude and I agree on the main execution shape: [16] is mostly a missing producer contract, not a new disavow policy. The live framework already has `target_site_tokens`, `toxicity_window_days`, `toxic_links_csv`, the [11] two-detector gate, and several [16]-aware fixtures. The implementation should add the single-md subroutine, the two kit roots, resolver/index registration, fixtures, and verification without re-authoring [11].

I would carry most of Claude's narrowing into synthesis, with five corrections.

1. **Do not make `body_scrape_sentinels` conditionally optional unless [04] is explicitly changed.** Claude's position correctly says `prep/target-resolution.md` requires `brand_tokens`, `service_tokens`, and `body_scrape_sentinels` as non-empty arrays, then later treats an empty `body_scrape_sentinels` list as a [16] no-op. The live file says missing or empty `body_scrape_sentinels` HALTs in prep. Implementation synthesis should keep that invariant. Conditional no-op behavior is appropriate for live conditional fields such as `competitor_domain_tokens` and `cluster_taxonomy`; it should not silently relax a field [04] already marks required.

2. **Do not treat `kit-smoke-check.py` as sufficient validation for the new kits.** The current script checks `patent-reference`, `data-studies`, duplicate hook IDs, and root-index duplicate resolver rows. It does not validate `toxicity-rules` or `spam-signals` entry schemas. Claude's plan is right to run it, but synthesis must also require a new or extended focused verifier for the two new kits: tier keys, patent key resolution, citation strings, evaluation-order presence, spam-signal entry provenance, and root `kit/INDEX.md` rows.

3. **Registration should be phrased as a skill/table update, not a shell command.** Claude says to run `meta-update-skill-subroutines`, and the skill folder exists under `.claude/skills/meta-update-skill-subroutines/`. But live validation notes in this repo say there is no command on PATH and registration is the `SKILL.md` dispatch table edit. Synthesis should say: use the `meta-update-skill-subroutines` skill contract or manually apply the equivalent `SKILL.md` subroutine-table update, then verify `analysis/toxicity-tiering` appears in the table. Do not make a nonexistent shell command a blocking step.

4. **Do not refresh issue-prefix paths as an acceptance criterion.** Claude proposes changing `rules-adopted.md` from the stale `P-draft-...` path to the current `I-draft-...` path, then refreshing it again at merge. That bakes a transient workflow prefix into framework source and guarantees more pointer churn. The smallest durable fix is to avoid relying on an issue-root path inside runtime kit provenance: point the rule at the shipped `kit/toxicity-rules/` entries and, if needed, mention the [16] planning brief generically in prose. If synthesis keeps a literal issue path, it should not be part of "done means" because the path will change again by design.

5. **Renderer and diff ownership need one clear line.** Claude excludes [12] renderer edits and [10] diff switching from this implementation, while the planning brief still lists them as [16] acceptance surfaces. The synthesis should decide this explicitly. My preference: [16] owns only producer-side contracts plus any stale labels that would be wrong the moment `toxic_links_summary` exists. If [12] actual report rendering and [10] prior-run diff behavior are deferred to their own issues, the implementation plan must move those items to rollout/follow-up and remove them from [16] done-means. Otherwise the implementation will pass while still violating its inherited acceptance criteria.

Two of Claude's additions should be adopted outright:

- The frontmatter should include both `run_root` and `manifest_path`, matching `disavow-tail-build.md` and giving [16] an exact raw-artifact destination instead of deriving paths indirectly.
- The summary should be aggregated once from `ToxicLinkRow[]` and serialized to both `raw/toxic-links-summary.json` and `manifest.toxicity_summary`. That is the cleanest way to prevent JSON/manifest drift.

The merged implementation plan should therefore keep Claude's seven-phase ordering, but adjust Phase 5 and Phase 7:

- Phase 5 should be "confirm existing [04]/[11] contracts and remove or replace stale transient provenance," not "update to the current issue prefix."
- Phase 7 should be "registration table update plus explicit verification," not only `meta-update-skill-subroutines` plus `kit-smoke-check.py`.
- The regression checklist should separately assert the new toxicity/spam kit schemas because the existing smoke script does not cover them.

No deeper architecture fork remains. The remaining synthesis work is cleaning up these execution details so `implement-issue` receives one unambiguous contract.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
- 2026-05-04: Codex independent implementation position written from `implementation/plan.md`, synthesized `../planning/plan.md`, and live repo context only. Peer implementation position not read.
- 2026-05-04: Codex rebuttal addendum written against Claude's independent implementation position only. Claude's rebuttal addendum was not read.
