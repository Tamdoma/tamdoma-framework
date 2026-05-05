# Implementation Plan — 16 backlink-audit-toxicity-tiering

## Inherited Intent Snapshot

**Requested change.** Implement the synthesized planning brief: ship `analysis/toxicity-tiering` as a single-md analysis subroutine inside `.claude/skills/test-audit-backlink-portfolio/`, ship the two new kits (`toxicity-rules`, `spam-signals`), produce the two raw artifacts (`raw/toxic-links.csv` and `raw/toxic-links-summary.json`) plus the `manifest.toxicity_summary` block, and confirm/extend the cross-issue back-edits the planning brief enumerates.

**Execution outcome sought.** Running `analysis/toxicity-tiering` against the canonical serviceco fixture produces a deterministic, patent-cited Tier 0/1/2/3 classification of in-window backlinks and writes the two raw artifacts at the exact column shape and JSON schema the planning brief specifies. The five existing `scripts/` verifiers pass after the implementation. A new focused verifier for the two new kit types (`toxicity-rules` and `spam-signals`) asserts tier resolver keys, patent-key resolution, citation strings, evaluation-order presence, and spam-signal entry provenance. The patent kit's `INDEX.md` resolves the four required `citation_keys` with `analysis/toxicity-tiering` added to `binds_to_subroutines`. [11]'s `analysis/disavow-tail-build` consumes `raw/toxic-links.csv` under the existing two-detector consensus gate without any new rule authoring (the rules in `kit/disavow-rules/rules-adopted.md` already point at [16]). Stale [16] references in `report/render-team-report.md`, `report/render-client-report.md`, `analysis/anchor-classification.md`, and `analysis/diff-vs-prior-run.md` get text-only cleanups; new renderer functionality and the [10] diff behavior shift remain follow-up issues outside this implementation's done-means.

**Why this implementation matters now.** The framework's disavow render path (`analysis/disavow-tail-build`) already declares `toxic_links_csv` as a required input in its frontmatter. The kit's `rules-adopted.md` already references [16] as the toxic-tail detector. The renderer subroutines already declare `ToxicLinkSummary` as a typed input. Without [16] landing, all of those upstream contracts dangle on a missing producer. The implementation closes that producer gap.

**Constraints and exclusions.**
- Single-md subroutine, no nested directory shape. Match the live skill convention.
- No `spam_score_raw` and no `SS<30` references inside [16]'s subroutine, the two new kits, or [11]'s `kit/disavow-rules/rules-adopted.md`. Display of `spam_score_raw` elsewhere in the framework (e.g., `data/csv-normalise.md`'s user-uploaded CSV preservation, team-report's "User-supplied CSV enrichment" section) is unrelated and untouched.
- No new disavow rules; the rules already exist in `kit/disavow-rules/rules-adopted.md`.
- No re-implementation of free-text stripping; consume `libraries/free-text-stripping.md`.
- No new manifest schema fields; `prep/target-resolution.md` already owns `target_site_tokens` and the `toxicity_window_days` default.
- No competitor-pull dispatch path. Subroutine blocks if invoked on a competitor-scope `BacklinkPull`.
- No CSV column for `patent_citation_keys`; consumers resolve from `kit/toxicity-rules/INDEX.md` at read time keyed by the row's `Tier` value translated to a `toxicity-tier-{0,1,2,3}` resolver key.
- Off-window rows are dropped at the window filter and never enter tier evaluation.
- The legacy methodology source files are absent from the worktree; this implementation builds from the synthesized planning brief, not the missing Python script.
- `body_scrape_sentinels` is treated as required (matching `prep/target-resolution.md`'s `EMPTY_TARGET_SITE_TOKENS` HALT). Conditional rule gating applies only to live-conditional fields `competitor_domain_tokens` and `cluster_taxonomy`.
- Do not bake transient issue-state prefixes (`P-draft`, `I-draft`, `D-merge`) into runtime kit source. Provenance points at shipped kit paths or the [16] planning brief in generic prose.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: do not duplicate stripping, do not duplicate manifest schema, do not author new disavow rules, do not invent a new patent-citation propagation channel, do not extend [10]'s diff behavior or [12]'s renderer functionality. The implementation is concentrated in three new files in the skill (one subroutine + two kit roots with their entries), one resolver INDEX edit (`kit/INDEX.md`), one `binds_to_subroutines` extension (`kit/patent-reference/INDEX.md`), one SKILL.md table-row append for registration, fixture extension in `kit/fixtures/canonical-pull/`, a new focused verifier for the two new kit types, plus stale-label cleanups in four existing files.

**Execution trigger.** User-approved planning synthesis (issue advanced to I-draft 2026-05-04). Implementation synthesis approved 2026-05-04 (issue advances to I-synth, awaits user approval before execution).

## Implementation scope

In scope:

- New file: `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md` (single markdown with frontmatter modeled on `disavow-tail-build.md`).
- New directory: `.claude/skills/test-audit-backlink-portfolio/kit/toxicity-rules/` with `INDEX.md`, `EVALUATION-ORDER.md`, `tier-0.md`, `tier-1.md`, `tier-2.md`, `tier-3.md`. `INDEX.md` exposes resolver keys `toxicity-tier-0`, `toxicity-tier-1`, `toxicity-tier-2`, `toxicity-tier-3`.
- New directory: `.claude/skills/test-audit-backlink-portfolio/kit/spam-signals/` with `INDEX.md`, `README.md`, `spam-vendor-tokens.md`, `telegram-patterns.md`, `generic-anchors.md`.
- Edit: `.claude/skills/test-audit-backlink-portfolio/kit/INDEX.md` to add `toxicity-rules` and `spam-signals` resolver rows (and `kit/quickref.md` if that file lists resolver roots).
- Edit: `.claude/skills/test-audit-backlink-portfolio/kit/patent-reference/INDEX.md` to extend `binds_to_subroutines` for `us-8577893`, `us-8407231`, `us-7603345`, `us-10235423`.
- Confirm (no edit unless drift found): `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/target-resolution.md` already declares `target_site_tokens` and `toxicity_window_days` and HALTs `EMPTY_TARGET_SITE_TOKENS` on missing required arrays.
- Confirm (no edit): `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md` frontmatter already requires `toxic_links_csv`.
- Confirm (no edit): `.claude/skills/test-audit-backlink-portfolio/kit/disavow-rules/rules-adopted.md` already encodes `tier-primary-toxic-tail`, `link-grade-target-scope-consensus`, `topicality-corroborated`, and `two-detector-consensus-gate`.
- Edit `kit/disavow-rules/rules-adopted.md` only to remove the transient `P-draft-...` issue-path provenance pointer; replace with a generic prose reference to the [16] planning brief or with a path that points at the shipped `kit/toxicity-rules/` entries.
- Edit `libraries/free-text-stripping.md` "Known consumers" list only if the reference does not already resolve to the landed subroutine path.
- Stale-label cleanup edits (text-only, no functional changes) in:
  - `subroutines/analysis/anchor-classification.md` — replace any "future toxicity-tiering" wording with a current handoff note to [16].
  - `subroutines/analysis/diff-vs-prior-run.md` — replace the temporary patent-source-topicality stand-in source with `raw/toxic-links-summary.json` as the toxic-tail dimension's pinned source.
  - `subroutines/report/render-team-report.md` — clean up any stale [16] wording so "Toxic-link audit (4-tier classification)" is the framing for [16]'s table and [15] remains the Ahrefs vendor-signal grading.
  - `subroutines/report/render-client-report.md` — same scope as team-report.
- New / extended fixture content under `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/` to cover Tier 0/1/2/3 + off-window + empty-window + missing-required-tokens (HALTs at [04]) + vocabulary-swap (with at least one optional list left empty to exercise conditional gating) + sponsored-with-tier-1.
- New focused kit verifier (`scripts/verify-toxicity-and-spam-signals-kits.py` or equivalent) that asserts the two new kit schemas the existing `kit-smoke-check.py` does not cover: tier resolver keys, patent-key resolution against `kit/patent-reference/INDEX.md`, citation strings byte-for-byte, evaluation-order presence, spam-signal entry provenance, root `kit/INDEX.md` rows. Wire into the verification phase.
- Registration: append a row to `.claude/skills/test-audit-backlink-portfolio/SKILL.md`'s "Subroutines" table for `analysis/toxicity-tiering` with the appropriate `id | purpose | use when | multi-fit | key inputs | key outputs`. Either invoke the `meta-update-skill-subroutines` skill (which exists at `.claude/skills/meta-update-skill-subroutines/`) or apply the equivalent edit manually; verify the row appears regardless of method.

Out of scope:

- The 5-bucket anchor classifier in `analysis/anchor-classification.md` ([06]) — only the future-tense-reference text refresh is in scope.
- Ahrefs spam-signals subroutine ([15]).
- The disavow renderer itself ([11]).
- Justification gate ([04]'s `prep/justification-gate.md`).
- Free-text stripping algorithm itself ([06]'s library).
- New renderer functionality in [12] (team / client report). Only stale-label cleanups are in scope. New chart shapes, new prose templates, new evidence-table layouts belong in [12]'s own implementation issue.
- New diff behavior in [10]. Only the toxic-tail-source pointer flip from the temporary stand-in to `raw/toxic-links-summary.json` is in scope. New diff dimensions or schema changes belong in [10]'s own implementation issue.
- Phase wiring beyond the SKILL.md table-row append. `phases/whole-skill-pull.md` is pull-scope orchestration only; do not extend it to dispatch [16].
- A broader subroutine-layout migration.
- Rewriting `kit/disavow-rules/rules-adopted.md` rules. They already exist; only the transient provenance pointer is touched.

## Non-goals

- Do not introduce a fifth tier.
- Do not consume Ahrefs SS as a tier-determining input.
- Do not bake site-specific tokens into the kit.
- Do not run the classifier on competitor pulls.
- Do not write disavow files from inside [16].
- Do not let any Tier 1/2/3 row alone authorize a render.
- Do not reference `spam_score_raw` or `SS<30` inside [16]'s subroutine, the two new kits, or `kit/disavow-rules/rules-adopted.md`. Preservation elsewhere is unrelated.
- Do not introduce a nested `subroutines/analysis/toxicity-tiering/SUBROUTINE.md` directory.
- Do not duplicate free-text stripping logic.
- Do not invent a new manifest schema for tokens or window.
- Do not author new disavow rules; remove transient provenance only.
- Do not silently relax `body_scrape_sentinels` from required to optional. The HALT in `prep/target-resolution.md` stands.
- Do not bake transient issue-state prefixes into runtime kit source.
- Do not block on a nonexistent shell command. Registration is a SKILL.md table edit; the `meta-update-skill-subroutines` skill is one way to apply it.
- Do not extend [10]'s diff behavior or [12]'s renderer functionality. Stale-label cleanups only.

## Deliverables

1. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md` — frontmatter (modeled on `disavow-tail-build.md`'s shape with `run_root` + `manifest_path` + `backlink_pull` inputs) + procedure + outputs + verification + HALT conditions.
2. `kit/toxicity-rules/INDEX.md` — resolver keys `toxicity-tier-{0,1,2,3}` mapping to file paths with `patent_citation_keys`.
3. `kit/toxicity-rules/EVALUATION-ORDER.md` — deterministic order with worked examples per tier.
4. `kit/toxicity-rules/tier-0.md` — clean residual, no patent citation.
5. `kit/toxicity-rules/tier-1.md` — exact-match keyword (`us-8577893`, `us-8407231`).
6. `kit/toxicity-rules/tier-2.md` — programmatic concatenation (`us-8577893`).
7. `kit/toxicity-rules/tier-3.md` — direct spam (`us-7603345`, `us-10235423`).
8. `kit/spam-signals/INDEX.md` — kit entry index.
9. `kit/spam-signals/README.md` — composition, scope, "site-agnostic" boundary, extension contract, explicit list of what is NOT in the kit (`DOMAIN_TOKENS`, `BRAND_TOKENS`, `LOCATION_TOKENS`, `SERVICE_TOKENS`, `cluster_taxonomy`, `competitor_domain_tokens`, `body_scrape_sentinels`).
10. `kit/spam-signals/spam-vendor-tokens.md` — seed-corpus vendor token list with provenance per entry.
11. `kit/spam-signals/telegram-patterns.md`.
12. `kit/spam-signals/generic-anchors.md`.
13. `kit/INDEX.md` updated with two new resolver rows; `kit/quickref.md` updated if it lists resolver roots.
14. `kit/patent-reference/INDEX.md` `binds_to_subroutines` extended on the four required entries.
15. `kit/disavow-rules/rules-adopted.md` `tier-primary-toxic-tail` provenance line de-prefixed (no transient issue path).
16. `subroutines/analysis/anchor-classification.md` future-tense reference replaced with current handoff note (text only).
17. `subroutines/analysis/diff-vs-prior-run.md` toxic-tail source pointer flipped from temporary stand-in to `raw/toxic-links-summary.json` (text only, no behavior change beyond the source path).
18. `subroutines/report/render-team-report.md` and `subroutines/report/render-client-report.md` stale-label cleanups (text only; no new functionality).
19. Canonical fixture entries covering Tier 0/1/2/3 + off-window + empty-window + missing-required-tokens (HALTs at [04]) + vocabulary-swap (with one optional list empty) + sponsored-with-tier-1.
20. New focused verifier `scripts/verify-toxicity-and-spam-signals-kits.py` (or equivalent) covering the two new kit schemas.
21. SKILL.md "Subroutines" table appended with the `analysis/toxicity-tiering` row.
22. Verification pass: all five existing verifiers + the new focused verifier exit 0; reviewer-agent QA pass complete.

## Risks

- **R1: Duplicating disavow rules.** Easy mistake to author new rules in `rules-adopted.md` because the planning brief talks about the consensus rule. The rules already exist. Mitigation: implementation explicitly diffs `rules-adopted.md` only for the transient-provenance removal.
- **R2: Patent INDEX `binds_to_subroutines` regression.** Adding `analysis/toxicity-tiering` to the column may collide with an existing validator that expects current bindings. Mitigation: kit-smoke-check after the edit; if it fails, narrow to additive append per row.
- **R3: Manifest schema drift / silent relaxation.** `prep/target-resolution.md` already requires `brand_tokens`, `service_tokens`, `body_scrape_sentinels` non-empty; treats `location_tokens`, `competitor_domain_tokens`, `cluster_taxonomy` as conditional. The toxicity-tiering subroutine must not silently allow empty `body_scrape_sentinels` (would relax the [04] HALT). Mitigation: subroutine assumes the [04] HALT path catches missing required arrays; conditional rule gating applies only to the three conditional fields, never to required fields.
- **R4: Off-window CSV silence.** If implementation accidentally emits Tier 0 for off-window rows, the CSV bloats and [11] sees rows that shouldn't be there. Mitigation: regression test that loads a fixture with both in-window and off-window links and asserts CSV row count equals in-window count exactly.
- **R5: CSV column drift.** Reordering or renaming a column breaks downstream consumers. Mitigation: regression test that greps the header line literally.
- **R6: JSON / manifest divergence.** If the JSON file is written from a different aggregation pass than the manifest block, they can drift silently. Mitigation: aggregate once into a shared `ToxicLinkSummary` object; write both from the same value.
- **R7: Free-text stripping order regression.** If [16] subtly re-implements stripping (even partially, e.g., for competitor-domain matching), drift is reintroduced. Mitigation: consume `libraries/free-text-stripping.md` for all stripping; competitor-domain matching is substring-on-anchor or strip-then-match, decided once and verified by fixture.
- **R8: Tier 3 long-form rule miscalibration.** Combines >80 chars + no domain/brand match + body-scrape sentinel hit. The body-scrape sentinels in the planning brief are deliberately specific phrases. Verify with fixture that legitimate long branded anchors do not trip Tier 3.
- **R9: Sponsored Tier-1 misrouting.** A sponsored link with a service-keyword anchor must land in Tier 1 by anchor pattern (correct). [11]'s sponsored/UGC rule then withholds it. Mitigation: explicit fixture row plus regression assertion through [11].
- **R10: Kit smoke check insufficiency.** The existing `kit-smoke-check.py` does not validate `toxicity-rules` or `spam-signals` schemas. Without a focused verifier, schema drift in the two new kits is undetected. Mitigation: new `verify-toxicity-and-spam-signals-kits.py` (or extension to the existing smoke check) is a deliverable, not optional.
- **R11: Transient issue-state prefix in runtime source.** Baking `P-draft-...` or `I-draft-...` paths into `rules-adopted.md` guarantees pointer churn on every prefix transition. Mitigation: remove the transient prefix entirely; reference the shipped kit or use generic prose.
- **R12: Renderer / diff scope creep.** Easy to slip from "stale-label cleanup" into "let me also add this new chart" or "let me also extend the diff schema." Mitigation: phase 5 sub-step is text-only by contract; reviewer-agent QA pass flags any diff that touches function bodies or new structure.
- **R13: Reviewer-agent QA divergence.** The reviewer-agent QA pass per `implement-issue` may surface findings the regression checklist misses. Budget for one fix pass after the reviewer-agent.

## Ordered execution structure

The implementation runs in seven dependent phases. Phases 1-5 are sequential; phase 6 (verification) gates phase 7 (registration + final QA).

**Phase 1 — Toxicity-rules kit authoring.**
1.1 Create `kit/toxicity-rules/INDEX.md` with `toxicity-tier-{0,1,2,3}` resolver keys mapping to file paths and `patent_citation_keys`.
1.2 Create `kit/toxicity-rules/EVALUATION-ORDER.md` with the deterministic order from the planning brief plus worked examples (one per tier).
1.3 Create `kit/toxicity-rules/tier-0.md` (residual, no patent citation).
1.4 Create `kit/toxicity-rules/tier-1.md` with citation strings copied byte-for-byte from `kit/patent-reference/INDEX.md`.
1.5 Create `kit/toxicity-rules/tier-2.md` (same citation-string discipline).
1.6 Create `kit/toxicity-rules/tier-3.md` (same citation-string discipline).

**Phase 2 — Spam-signals kit authoring.**
2.1 Create `kit/spam-signals/INDEX.md`.
2.2 Create `kit/spam-signals/README.md` with the explicit "what is NOT in the kit" list.
2.3 Create `kit/spam-signals/spam-vendor-tokens.md` with provenance per token.
2.4 Create `kit/spam-signals/telegram-patterns.md`.
2.5 Create `kit/spam-signals/generic-anchors.md`.

**Phase 3 — Kit resolver index updates.**
3.1 Edit `kit/INDEX.md` to add resolver rows for `toxicity-rules` and `spam-signals`.
3.2 Edit `kit/quickref.md` if it lists resolver roots.
3.3 Edit `kit/patent-reference/INDEX.md` to extend `binds_to_subroutines` on `us-8577893`, `us-8407231`, `us-7603345`, `us-10235423` with `analysis/toxicity-tiering`.

**Phase 4 — Subroutine authoring.**
4.1 Create `subroutines/analysis/toxicity-tiering.md` with full frontmatter (name, parent_skill, version, subroutine_kind, description, inputs, outputs_written, outputs). Inputs include `run_root`, `manifest_path`, `backlink_pull` (mirroring `disavow-tail-build.md`'s shape).
4.2 Procedure section: target-only scope check (HALT `WRONG_SCOPE` on competitor-pull dispatch), manifest reading, kit reading, free-text stripping consumption (by reference, no regex restated), evaluation order (Tier 3 first, then strip, then Tier 2, then Tier 1, then Tier 0; first-match-wins), off-window filter (drop before tiering), conditional rule gating (no-op on empty `competitor_domain_tokens` and `cluster_taxonomy`; required fields covered by [04]'s HALT path), aggregate once into `ToxicLinkSummary`, write CSV, write JSON, manifest update via temp-file + atomic rename.
4.3 Outputs section: `ToxicLinkRow[]`, `ToxicLinkSummary`, CSV path, JSON path, manifest update.
4.4 Verification section: maps to the regression checklist below.
4.5 HALT conditions: `WRONG_SCOPE`, `MISSING_TARGET_SITE_TOKENS` (defensive — [04] should fire first), `KIT_RESOLUTION_MISS`, `FREE_TEXT_STRIPPING_LIBRARY_MISSING`.

**Phase 5 — Cross-reference confirmations and stale-label cleanups.**
5.1 Confirm `prep/target-resolution.md` schema matches the planning brief (no edit unless drift found).
5.2 Confirm `analysis/disavow-tail-build.md` frontmatter has `toxic_links_csv` (already present per inspection; no edit).
5.3 Edit `kit/disavow-rules/rules-adopted.md` `tier-primary-toxic-tail` provenance: remove the transient `P-draft-...` (or current `I-draft-...`) issue-path pointer. Replace with a path pointing at the shipped `kit/toxicity-rules/` or with a generic prose reference to the [16] planning brief.
5.4 Confirm `libraries/free-text-stripping.md` `Known consumers` list points at the actual landed subroutine path; edit only if drift.
5.5 Stale-label cleanup (text-only, no functional changes):
  - `analysis/anchor-classification.md`: replace any "future toxicity-tiering" wording with a current handoff note to [16].
  - `analysis/diff-vs-prior-run.md`: flip the toxic-tail source pointer from the temporary stand-in to `raw/toxic-links-summary.json`.
  - `report/render-team-report.md`: clean up any stale [16] wording so "Toxic-link audit (4-tier classification)" is the framing.
  - `report/render-client-report.md`: same scope.

**Phase 6 — Fixture extension, focused verifier, and verification run.**
6.1 Extend `kit/fixtures/canonical-pull/` with the seven required test cases (Tier 0/1/2/3 + off-window + empty-window + missing-required-tokens + vocabulary-swap with one optional list empty + sponsored-with-tier-1).
6.2 Create `scripts/verify-toxicity-and-spam-signals-kits.py` (or extend `kit-smoke-check.py`) to assert: tier resolver keys, patent-key resolution against `kit/patent-reference/INDEX.md`, citation strings byte-for-byte, evaluation-order presence, spam-signal entry provenance, root `kit/INDEX.md` rows.
6.3 Run subroutine against the canonical fixture with the serviceco vocabulary; verify the regression checklist below.
6.4 Run vocabulary-swap verification with plumbing tokens (one optional list empty).
6.5 Run all five existing verifiers (`kit-smoke-check.py`, `verify-canonical-pull-fixture.py`, `verify-diff-fixture.py`, `verify-disavow-tail-build-fixtures.py`, `verify-validation-fixtures.py`) plus the new focused verifier; all must exit 0.

**Phase 7 — Registration table update plus final QA.**
7.1 Append a row to `.claude/skills/test-audit-backlink-portfolio/SKILL.md`'s "Subroutines" table for `analysis/toxicity-tiering` with `id | purpose | use when | multi-fit | key inputs | key outputs`. Apply directly or invoke the `meta-update-skill-subroutines` skill at `.claude/skills/meta-update-skill-subroutines/`; verify the row appears regardless.
7.2 Inspect `git --no-pager diff` to confirm no unrelated issue-file or peer-file state was modified.
7.3 Reviewer-agent QA pass per `implement-issue` skill convention; budget one fix pass if findings surface.

## Review Addendum

- Last review date: 2026-05-05
- Checked by agent: Claude (independent re-check after Codex C-fix scrub repair)
- Checker LLM: Claude Opus 4.7 (1M context) session
- Addendum authored by: Claude
- Issue state: D-merge-16-backlink-audit-toxicity-tiering
- Summary: Clean review. The three surfaces flagged in the prior addendum are repaired, all six verifiers pass, and a comprehensive vocabulary sweep across `.claude/skills/` returns no matches for any pest-control class names or quoted tokens. The [16] producer contract and the user-selected Path B project-agnostic scrub are both met. Issue advances to `D-merge`.

### Fix Checklist

- [x] No required fixes remain after this independent re-check.
- [x] Finished the project-agnostic scrub in the three previously remaining surfaces.
  - [x] `.claude/skills/arch-create-ia/kit/contracts.md` lines 108/120 now use `CORE SERVICES (header - no link)` and `Core Services → /services/core-services/` examples; the non-clickable header vs clickable link contract is preserved.
  - [x] `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/manifest.json` `Installation Service` cluster (lines 60-62) is `["installation service", "installation", "install service"]` — no `"bee"`/`"bees"`.
  - [x] `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/manifest.json` cluster KEYs are all neutral synthetic service names; `"Mice / Rodents"` is gone.
  - [x] `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/expected-normalised.json` cluster taxonomy block (lines 8072-8081) matches the cleaned manifest key-for-key.
  - [x] Quoted-token sweep across `.claude/skills/test-audit-backlink-portfolio/` for `"bee"|"bees"|"rodent"|"mice"|"wasp"|"tick"|"flea"|"cockroach"|"mosquito"|"termite"|"bed bug"`: zero matches.
  - [x] Substring sweep across `.claude/skills/` for `pest control|exterminator|Bed Bug|Bee Removal|Pest Control|Mice / Rodents`: zero matches.
- [x] Verifier suite (rerun this session).
  - [x] `python .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py` exit 0
  - [x] `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py` exit 0
  - [x] `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-diff-fixture.py` exit 0
  - [x] `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-disavow-tail-build-fixtures.py` exit 0
  - [x] `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-validation-fixtures.py` exit 0
  - [x] `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-toxicity-and-spam-signals-kits.py` exit 0
- [x] `git --no-pager diff --check`: clean (only line-ending warnings, no whitespace/conflict markers).

## Regression checklist

- [x] Subroutine file exists at `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md` and is a single file (not a directory).
- [x] Frontmatter declares `runs_in_scope: target-only` (or equivalent target-only guard).
- [x] Frontmatter `inputs` includes `run_root`, `manifest_path`, `backlink_pull`.
- [x] Frontmatter `outputs_written` lists `raw/toxic-links.csv`, `raw/toxic-links-summary.json`, and the manifest update target.
- [x] Frontmatter `outputs` lists `ToxicLinkRow[]` (or named typed array) and `ToxicLinkSummary`.
- [x] Frontmatter `depends_on` (or equivalent) references `libraries/free-text-stripping`, `kit/toxicity-rules`, `kit/spam-signals`, `kit/patent-reference`.
- [x] All four tier files exist with `tier_id` frontmatter and citation strings matching `kit/patent-reference/INDEX.md` byte-for-byte.
- [x] `tier-0.md` carries no patent citation.
- [x] `EVALUATION-ORDER.md` evaluation steps are first-match-wins; Tier 3 first, then strip, then Tier 2, then Tier 1, then Tier 0; cluster lookup last.
- [x] `kit/toxicity-rules/INDEX.md` exposes resolver keys `toxicity-tier-0`, `toxicity-tier-1`, `toxicity-tier-2`, `toxicity-tier-3`.
- [x] `kit/spam-signals/README.md` explicitly lists what is NOT in the kit.
- [x] `kit/INDEX.md` lists `toxicity-rules` and `spam-signals` resolver rows.
- [x] `kit/patent-reference/INDEX.md` `binds_to_subroutines` includes `analysis/toxicity-tiering` for the four required keys.
- [x] `kit/disavow-rules/rules-adopted.md` `tier-primary-toxic-tail` provenance does not contain any `P-draft-...`, `I-draft-...`, `P-synth-...`, `I-synth-...`, `C-ready-...`, `C-fix-...`, or `D-merge-...` substring.
- [x] Subroutine consumes `libraries/free-text-stripping.md` exactly; no duplicate regex patterns appear in the subroutine file or kit.
- [x] Subroutine reads `target_site_tokens` and `toxicity_window_days` from manifest; no parallel config path.
- [x] Off-window rows are excluded from CSV row count; the CSV row count equals `total_in_window`.
- [x] `raw/toxic-links.csv` has exactly the columns: `Tier, Reason, Cluster, Anchor, Referring domain, Referring page URL, Target URL, First seen, Last seen, DR, Type, Nofollow, Ahrefs Is spam, Platform, Page type` in that order.
- [x] CSV is sorted Tier 1 -> Tier 2 -> Tier 3 -> Tier 0, then by `First seen` ascending.
- [x] `raw/toxic-links-summary.json` matches the schema: `generated_at`, `toxicity_window_days`, `total_in_window`, `by_tier`, `by_cluster`, `by_reason`.
- [x] `manifest.toxicity_summary` payload equals the JSON file payload (modulo whitespace/key ordering normalization).
- [x] Empty-window run emits header-only CSV, JSON `total_in_window: 0`, manifest block populated. Does not block.
- [x] Missing required tokens (`brand_tokens`, `service_tokens`, `body_scrape_sentinels`) HALT at `prep/target-resolution.md` (`EMPTY_TARGET_SITE_TOKENS`) before [16] runs. [16] does not silently relax.
- [x] Competitor-pull dispatch attempt blocks with a structured HALT at the subroutine level.
- [x] Tier 3 competitor-domain hit only fires when `target_site_tokens.competitor_domain_tokens` is non-empty; otherwise that rule is a no-op.
- [x] Cluster lookup only fires when `target_site_tokens.cluster_taxonomy` is non-empty; if empty, `cluster` is `null` for all rows.
- [x] Sponsored fixture row with service-keyword anchor lands in Tier 1; [11]'s consensus gate withholds it from `disavow.txt` (verified through [11] regression with the new fixture).
- [x] Vocabulary swap to plumbing tokens shifts cluster mapping and tier assignments without code change; the swap fixture leaves at least one optional list empty to exercise conditional gating.
- [x] No string `spam_score_raw` or `SS<30` appears anywhere in the new subroutine, the two new kits, or `kit/disavow-rules/rules-adopted.md`.
- [x] No nested `subroutines/analysis/toxicity-tiering/` directory exists.
- [x] SKILL.md "Subroutines" table contains a row for `analysis/toxicity-tiering` with `key outputs` mentioning `ToxicLinkRow[]`, `ToxicLinkSummary`, `raw/toxic-links.csv`, `raw/toxic-links-summary.json`.
- [x] All five existing verifiers exit 0 (`kit-smoke-check.py`, `verify-canonical-pull-fixture.py`, `verify-diff-fixture.py`, `verify-disavow-tail-build-fixtures.py`, `verify-validation-fixtures.py`).
- [x] New focused verifier `verify-toxicity-and-spam-signals-kits.py` (or `kit-smoke-check.py` extension) exits 0 and asserts: tier resolver keys; patent-key resolution; citation-string byte equivalence; evaluation-order file presence; spam-signal provenance per entry; root `kit/INDEX.md` rows present.
- [x] Citation runtime resolution path verified: a renderer (or stand-in lookup) resolving citations from `kit/toxicity-rules/INDEX.md` keyed by the row's `Tier` (translated to `toxicity-tier-{0,1,2,3}`) returns the expected `citation_keys` for sample Tier 1/2/3 rows.
- [x] Stale-label cleanup edits in `analysis/anchor-classification.md`, `analysis/diff-vs-prior-run.md`, `report/render-team-report.md`, `report/render-client-report.md` are text-only — no diffs touching procedure bodies, fixture sets, or output schemas beyond the source pointer in `diff-vs-prior-run.md`.
- [x] `git --no-pager diff` inspection: no unrelated issue files, no case-only peer-file modifications.

## Rollout notes

- Forward-only implementation; no backwards-compatibility shim. [11], [12], and the renderer subroutines all reference [16] under contracts that already expect the producer.
- The `analysis/diff-vs-prior-run.md` source pointer flip is in scope as a text edit; further [10] diff behavior changes (new dimensions, schema changes) remain a separate [10]-owned follow-up.
- New renderer functionality (chart shapes, prose templates, evidence-table layouts) for the toxic-link audit section remains a separate [12]-owned follow-up. [16]'s scope is limited to text-only stale-label cleanups so the renderer's existing references stop reading as future-tense.
- The `tier-primary-toxic-tail` provenance edit is one-time. The replacement form (path into the shipped kit, or generic prose) does not require subsequent refresh on issue-state transitions.
- No data migration. No deprecation. No feature flag.

## Done means

`analysis/toxicity-tiering` runs against the canonical fixture under the live skill layout, produces both raw artifacts plus the manifest block, the patent kit and the new kits resolve through the existing validators plus the new focused verifier, the regression checklist passes, the SKILL.md "Subroutines" table contains the registered row, all five existing verifiers exit 0, and the focused new-kit verifier exits 0. `analysis/disavow-tail-build` consumes `raw/toxic-links.csv` under the existing two-detector consensus gate without code changes. `rules-adopted.md`'s `tier-primary-toxic-tail` provenance is free of transient issue-state prefixes. Stale-label cleanups land in the four named files. Implementation passes a reviewer-agent QA pass (with one fix-pass budgeted) and the issue advances to `C-ready`. New renderer functionality and new [10] diff behavior are explicitly outside this done-means and migrate to follow-up issues; this implementation does not inherit them from the planning brief.

## Addendum log

- 2026-04-29: Implementation plan placeholder created during issue scaffolding. To be filled after planning synthesis.
- 2026-05-04: Initial implementation plan drafted from the synthesized planning brief and live framework state. Two notable simplifications discovered: (a) `prep/target-resolution.md` already implements the manifest schema with `target_site_tokens` and `toxicity_window_days` default-90; (b) `kit/disavow-rules/rules-adopted.md` already encodes the four [16]-related rules pointing at the planning brief. Implementation work concentrated in the new subroutine file plus the two new kit roots plus their entries plus fixture extension plus registration.
- 2026-05-04: Implementation synthesis written. Both consultants converged on the architectural core; six execution details collapsed by live evidence (registration is a SKILL.md table-row append plus the existing `meta-update-skill-subroutines` skill, not a missing CLI; verification runs all five existing `scripts/` verifiers plus a new focused verifier for the two new kit types because `kit-smoke-check.py` does not validate them; the JSON / typed shape is the established `ToxicLinkSummary` already declared on the renderer SKILL.md rows; resolver keys follow the `toxicity-tier-{0,1,2,3}` convention; `body_scrape_sentinels` is treated as required because `prep/target-resolution.md` HALTs `EMPTY_TARGET_SITE_TOKENS` on it — conditional rule gating applies only to `competitor_domain_tokens` and `cluster_taxonomy`; transient issue-state prefixes are removed from runtime kit source rather than refreshed every state transition). Renderer and [10] diff ownership clarified explicitly: [16] owns producer-side contracts plus stale-label cleanups in four files; new renderer functionality and [10] diff behavior shifts move to follow-up issues and are not part of [16]'s done-means. Aggregate-once-write-twice and `run_root` + `manifest_path` frontmatter pair adopted from Claude. Issue advances to `I-synth`; awaits user approval before execution.
- 2026-05-04: Codex QA review addendum authored in the active plan. Checked by agent: Codex. Checker LLM: Codex GPT-5 session. The core subroutine, new kits, focused verifier, citation resolution, raw toxicity fixtures, project-specific terminology scrub, and requested verifier suite were verified. Required fixes remain for R8 long-form Tier 3 fixture coverage, generated `__pycache__` cleanup, case-only planning file state, and one scrubbed report wording typo.
- 2026-05-04: Codex fix pass completed after QA. Added long-form body-scrape-sentinel positive and branded-negative fixture coverage, extended the focused verifier, removed generated Python cache artifacts, reconciled the planning position file to canonical `claude.md` casing, fixed the report wording typo, restored one unrelated scrub artifact, and reran all five existing verifiers plus the focused toxicity/spam-signals verifier. Project-specific local-business terms and banned spam-score tokens return no matches in the relevant search surfaces.
- 2026-05-05: Codex check-issue review addendum authored in the active plan. Checked by agent: Codex. Checker LLM: Codex GPT-5 session. All five existing verifiers, the focused toxicity/spam-signals verifier, and `git --no-pager diff --check` pass. Required fixes remain for the incomplete project-agnostic scrub, the out-of-scope `anchor-classification.md` output-shape change, and renderer behavior added beyond stale-label cleanup scope. Issue moves to `C-fix`.
- 2026-05-05: Claude check-issue re-check authored in the active plan. Checked by agent: Claude. Checker LLM: Claude Opus 4.7 (1M context). Confirmed all 6 verifiers pass (kit-smoke-check, verify-canonical-pull-fixture, verify-diff-fixture, verify-disavow-tail-build-fixtures, verify-validation-fixtures, verify-toxicity-and-spam-signals-kits). [16] producer surfaces match the regression checklist exactly: subroutine, two new kits, citation strings byte-for-byte, patent-INDEX `binds_to_subroutines` extension, `kit/INDEX.md` resolver rows, SKILL.md table-row registration, `rules-adopted.md` provenance scrub free of transient prefixes, four-tier resolver keys, conditional rule gating, aggregate-once-write-twice, fixture coverage including R8 long-form positive/negative. Confirmed Codex's three findings (incomplete scrub, `other_spam_kind` schema change, render-team-report new step 10). Surfaced five additional out-of-scope edits Codex missed: `anchor-cluster-keywords.md` schema change `cluster_id?` → `cluster_id` plus cluster taxonomy renames; `anti-ai-smell.md` two schema changes (`rule_id?`, `suggested_rewrite?` → required); `arch-create-ia/subroutines/detection/business-type.md` modified — entirely different skill; `.claude/docs/reference-index.md` prose updated; `validation/source-citation-check.md` text edits; competitor folder rename `riverside-services-test` → `northside-services-test`; multiple fixture-set edits across `render-client-report/`, `render-team-report/`, and `validation/` that are not in plan deliverables. Reframed the fix checklist as two paths: (A) revert all out-of-scope edits to honor the original plan scope, or (B) explicitly amend the plan to commit to the scrub + schema-tightening cleanup and finish it consistently. Both paths require a verifier rerun and a clean `git --no-pager diff --stat` against the chosen scope.

- 2026-05-05: Codex C-fix pass completed after Claude review. Followed the user-selected project-agnostic scrub path, restored non-[16] schema optionality, removed the out-of-scope render-team-report procedure step, converted the active blueprint and affected fixture/verifier surfaces to neutral synthetic service vocabulary, regenerated the canonical expected-normalised fixture after target URL changes, and verified the broad old-vocabulary search returns no matches.
- 2026-05-05: Codex QA reviewer pass returned no findings after rerunning the six verifier scripts and `git --no-pager diff --check`. Issue advances to `C-ready` for independent check-issue review.
- 2026-05-05: Codex check-issue review addendum authored in the active plan. Checked by agent: Codex. Checker LLM: Codex GPT-5 session. All six verifier scripts and `git --no-pager diff --check` pass, and the [16] producer surfaces match the implementation contract. Required fixes remain because the project-agnostic scrub verification skipped hidden framework directories; `rg --hidden` still finds old local-business fixture vocabulary in active framework files. Issue moves back to `C-fix`.
- 2026-05-05: Claude check-issue re-check authored in the active plan after Codex's C-fix review. Checked by agent: Claude. Checker LLM: Claude Opus 4.7 (1M context). Verified all six verifiers still pass (kit-smoke-check, verify-canonical-pull-fixture, verify-diff-fixture, verify-disavow-tail-build-fixtures, verify-validation-fixtures, verify-toxicity-and-spam-signals-kits). Confirmed Codex's three findings are real and unaddressed: `arch-create-ia/kit/contracts.md` lines 108/120 still carry `GENERAL PEST CONTROL` example text; `canonical-pull/manifest.json` lines 61-62 still carry `"bee"`/`"bees"` tokens and line 70 still has the `"Mice / Rodents"` cluster KEY; `canonical-pull/expected-normalised.json` lines 8074-8077 mirror the same leftovers because they derive from the manifest. Quoted-token sweep across the skill returned exactly those two fixture files; the broader `pest control|exterminator` substring sweep returned only `arch-create-ia/kit/contracts.md`. Verified the user-requested Path B scrub IS substantively done elsewhere — anchor-cluster-keywords cluster vocabulary, business-type service descriptions, ahrefs-competitor-pull example slug, reference-index.md "Buffalo-shape" → "canonical-section", source-citation-check.md and anti-ai-smell.md "Buffalo run" notes, render-team-report section title rename ("Toxic-link audit (4-tier classification)") with the inserted step 10 removed, schema reverts on `other_spam_kind?`, `cluster_id?`, `rule_id?`, `suggested_rewrite?` — all confirmed correct. Worktree filesystem and main checkout filesystem both at `C-fix` and in sync; `git ls-files --stage -- issues` matches. Issue stays at `C-fix` pending the three remaining scrub fixes.
- 2026-05-05: Codex QA reviewer pass authored in the active plan after the C-fix repair. Checked by agent: Codex. Checker LLM: Codex GPT-5 session. No findings remain. Verified the three repaired surfaces: `arch-create-ia/kit/contracts.md` now uses neutral Core Services examples; `canonical-pull/manifest.json` has no `"bee"`/`"bees"` tokens and no `"Mice / Rodents"` cluster key; `canonical-pull/expected-normalised.json` semantically matches the cleaned manifest cluster taxonomy. Exact quoted-token sweep across `.claude/skills/test-audit-backlink-portfolio/` returned no matches for the old service tokens, and word-boundary `pest control|exterminator` search across `.claude/skills/` returned no matches. Reran and passed all six verifier scripts plus `git --no-pager diff --check`. Remaining diff scope matches the [16] producer surfaces plus the user-selected Path B project-agnostic scrub surfaces. Issue advances to `C-ready` for independent check-issue review.
- 2026-05-05: Codex check-issue review addendum authored in the active plan. Checked by agent: Codex. Checker LLM: Codex GPT-5 session. No findings remain. Verified hidden old-vocabulary search across `.claude/skills`, exact quoted-token sweep across `.claude/skills/test-audit-backlink-portfolio/`, the six verifier scripts, absence of forbidden `spam_score_raw` / `SS<30` wording in [16] runtime surfaces, absence of a nested `toxicity-tiering` directory, and `git --no-pager diff --check`. Issue advances to `D-merge`.
- 2026-05-05: Claude check-issue independent re-check authored in the active plan after Codex's `D-merge` advance. Checked by agent: Claude. Checker LLM: Claude Opus 4.7 (1M context). Confirmed all three previously-flagged scrub surfaces are repaired: `arch-create-ia/kit/contracts.md` lines 108/120 now show `CORE SERVICES (header - no link)` and `Core Services → /services/core-services/`; `canonical-pull/manifest.json` `Installation Service` cluster shows `["installation service", "installation", "install service"]` and `"Mice / Rodents"` cluster key is gone (replaced by `"Maintenance"`); `expected-normalised.json` lines 8072-8081 mirror the cleaned manifest. Independently re-ran all six verifiers: kit-smoke-check, verify-canonical-pull-fixture, verify-diff-fixture, verify-disavow-tail-build-fixtures, verify-validation-fixtures, verify-toxicity-and-spam-signals-kits — all exit 0. Comprehensive vocabulary sweep across `.claude/skills/` for `pest control|exterminator|"bee"|"bees"|"rodent"|"mice"|"wasp"|"tick"|"flea"|"cockroach"|"mosquito"|"termite"|"bed bug"|Mice / Rodents|Bed Bug|Bee Removal|Pest Control` returned zero files. Worktree filesystem, main checkout filesystem, and worktree git index all in sync at `D-merge-16-backlink-audit-toxicity-tiering` (verified via `git ls-files --stage -- issues/backlink-audit-blueprint/`). Confirmed Codex's `D-merge` advance.
