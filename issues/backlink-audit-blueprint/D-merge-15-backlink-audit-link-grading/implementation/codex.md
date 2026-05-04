# Position

Codex supports implementing [15], but the current `implementation/plan.md` is still a scaffold placeholder. The execution contract therefore has to be inherited from the synthesized `planning/plan.md`, and the implementation synthesis should first rewrite `implementation/plan.md` into a real ordered brief before `implement-issue` runs.

The lowest-risk implementation path is not to create a parallel "score" system. It is to extend the existing `test-audit-backlink-portfolio` skill in the same flat-subroutine style already present on disk:

- add `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/ahrefs-spam-signals.md`;
- add the live `kit/ahrefs-signal-reference/` citation kit;
- register the subroutine in `.claude/skills/test-audit-backlink-portfolio/SKILL.md`;
- back-edit [05], [11], [12], [13], and [14] surfaces only where the planning synthesis explicitly requires it.

The most important implementation invariant is that no runtime, report, validator, fixture, or citation key reintroduces a fictional Ahrefs 0-100 spam score. The grader reads `is_spam`, `domain_rating_source`, `url_rating_source`, `traffic`, `traffic_domain` when present, `link_type`, `rel_attributes`, and `is_redirect`. `spam_score_raw` remains CSV enrichment only, rendered only under the explicit "User-supplied CSV enrichment (not Ahrefs API)" label.

# Recommended Direction

Use a docs-and-contract implementation pass across the backlink audit skill, with fixture/verifier updates in the same change. This repo surface is primarily markdown subroutines, kit contracts, fixture JSON/CSV, and Python verifier scripts, so the implementation should modify those contracts directly and verify their consistency.

Recommended execution order:

1. Create the Ahrefs signal kit first.
   - Add `kit/ahrefs-signal-reference/INDEX.md`.
   - Add `ahrefs-is-spam-field.md`, `ahrefs-link-attributes.md`, `ahrefs-domain-rating.md`, `ahrefs-url-rating.md`, `ahrefs-traffic.md`, `ahrefs-no-spam-score-note.md`, and `google-link-attributes.md`.
   - Use the existing patent-kit citation shape: frontmatter key, mechanism summary, detection-pattern hooks, caveats, citation string, source.

2. Add the grader subroutine as a flat file.
   - Path: `subroutines/analysis/ahrefs-spam-signals.md`, not a nested `SUBROUTINE.md`.
   - Inputs: target `BacklinkPull`, competitor `Record<string, BacklinkPull>`.
   - Outputs: `LinkGradeFinding[]`, `LinkGradeSummary`, and written `link-grades.json`.
   - Evaluation: top-to-bottom, first-match-wins.
   - Critical rule: `is_spam == true` plus weak-source corroboration.
   - Single `is_spam == true`: `high`, not `critical`.
   - Missing required fields: `ungraded`.
   - Sponsored/UGC where `is_spam != true`: `low`.
   - Competitor findings are produced for benchmark/reporting but never become [11] disavow candidates.

3. Register and wire the subroutine.
   - Update the `SKILL.md` subroutine table with `analysis/ahrefs-spam-signals`.
   - If using `meta-update-skill-subroutines`, provide a complete spec. The local meta skill exists, but it is not a shell command on PATH and it halts without a spec.
   - Update `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` only if [14] synthesis requires the blueprint text itself to name the phase wiring. The current blueprint intentionally delegates phase target selection to `SKILL.md`.

4. Fix the [05] data boundary.
   - In `subroutines/data/ahrefs-backlinks-pull.md`, remove `spam_score_raw` from the API-path canonical header list because the API `select=` does not request such a field.
   - In `subroutines/data/csv-normalise.md`, keep the `spam_score_raw` alias as optional CSV enrichment and add a caveat that no analysis subroutine consumes it.
   - Update canonical-pull verifier expectations carefully: CSV-mode fixtures may still exercise `spam_score_raw`; API-path docs must not claim it.

5. Replace [11]'s direct-disavow behavior with the safe-default consensus gate.
   - `subroutines/analysis/disavow-tail-build.md` currently still says Tier 3 can emit unconditionally and [15] critical emits after dropping sponsored/UGC. That conflicts with the synthesized policy.
   - `kit/disavow-rules/rules-adopted.yaml` also still encodes `link-grade-critical-disavow` and older [16] semantics.
   - Update both to model a candidate pool and a disavow emission gate: at least two distinct detectors from `[16]`, `[15]`, and `[08]` must agree on the same link/domain.
   - Treat [15] `high` and `critical` as candidate-pool inputs, but not as two separate detectors.
   - Add sponsored/UGC de-escalation: for properly attributed sponsored/UGC with `is_spam != true`, one corroborating signal must be [16] Tier 2/3 or [08] topicality.

6. Update [12] report contracts.
   - `render-team-report.md` already has a [15] section slot. Expand it to require grade distribution, `is_spam` distribution, DR/UR buckets, high/critical per-link evidence, sponsored/UGC spot-check table, single-detector candidates table, and the labelled CSV-enrichment surface.
   - `render-client-report.md` should add the count-only link quality reference frame and keep client language free of Spam Score, SS, and folklore percentage ranges.
   - Keep [15] grade vocabulary and [16] tier vocabulary separate.

7. Update [13] fixtures and validators in the same pass.
   - Add or migrate fixtures for `grade-clean`, `grade-critical-corroborated`, `grade-is-spam-uncorroborated`, `grade-sponsored-not-overflagged`, `grade-ungraded`, and `disavow-requires-two-signals`.
   - Migrate existing `ahrefs-signal-spam-score` and `grade-critical-floor` style fixture residue to documented Ahrefs fields or explicit CSV-enrichment tests.
   - Tighten `source-citation-check.md` and `scripts/verify-validation-fixtures.py` so rendered Spam Score/SS language is allowed only with a literal source value and the CSV-enrichment label.
   - Extend `scripts/verify-disavow-tail-build-fixtures.py` so single-detector lines in `disavow.txt` fail and every emitted line proves two distinct detector sources.

8. Verify by running the focused fixture scripts and targeted greps.
   - Run the canonical-pull verifier after data-boundary edits.
   - Run disavow-tail fixture verification after [11] edits.
   - Run validation fixture verification after [12]/[13] edits.
   - Run `rg --hidden -n "Ahrefs Spam Score|Spam Score|\\bSS\\b|ahrefs-signal-spam-score|grade-critical-floor|vendor_quality_metric"` and inspect every remaining hit.
   - Run `git --no-pager diff` before sign-off.

# Risks

1. The implementation brief is empty. If synthesis does not rewrite it before execution, implementers will be forced to infer ordering and may miss cross-surface edits.

2. [11] is the highest-risk edit. The live disavow builder contract and YAML still use older semantics where some signals emit candidates too directly. The implementation must update docs, YAML, fixtures, and verifier logic together or the safe-default policy will be only prose.

3. Fixture residue is already present. Existing validation fixtures and mock kits still mention `ahrefs-signal-spam-score`, `Spam Score`, and `grade-critical-floor`. Leaving those as "just tests" will undermine the anti-folklore contract because future validators can continue treating invented score language as normal.

4. [16] is sibling-owned and not implemented in this issue. [15] should encode the expected input contract for [16] only where [11] needs detector consensus, without implementing [16]'s classifier or inventing its runtime artifacts.

5. The CSV enrichment path needs a narrow exception. A blanket ban on all `spam_score_raw` strings would break the explicitly preserved user-CSV enrichment behavior; a broad allowance would let fake API Spam Score claims leak back in. The validator must require both source value and label.

6. Registration can drift if the meta skill is treated like a CLI. The local `meta-update-skill-subroutines` skill requires a full handoff/spec route. For a direct implementation pass, manual `SKILL.md` table registration is acceptable if it preserves the existing table style.

# Simpler Alternative

A smaller but incomplete path would add only `analysis/ahrefs-spam-signals.md`, the Ahrefs kit, and `link-grades.json`, then defer [11], [12], [13], and [14] edits to sibling issues. I do not recommend that for this issue because the planning synthesis explicitly makes the safe-default disavow policy, renderer surfaces, and no-invented-spam-score validator part of [15]'s acceptance contract.

The acceptable simplification is narrower: keep implementation mostly declarative and fixture-backed. Do not build a new runtime engine, scoring library, or generalized vendor-signal abstraction. The subroutine can document deterministic rule evaluation and output shape in the same markdown-contract style as the rest of the skill.

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis before execution; it is currently placeholder text.
- [ ] Add `.claude/skills/test-audit-backlink-portfolio/kit/ahrefs-signal-reference/INDEX.md`.
- [ ] Add the seven required Ahrefs/Google kit entries with citation keys matching `planning/plan.md`.
- [ ] Add `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/ahrefs-spam-signals.md` as a flat dispatcher-compatible subroutine.
- [ ] Define `AhrefsLinkSignals`, `LinkGradeFinding`, and `LinkGradeSummary` in the grader subroutine.
- [ ] Record top-to-bottom first-match rule evaluation.
- [ ] Implement `critical-is-spam-corroborated`.
- [ ] Implement `high-is-spam-uncorroborated`.
- [ ] Implement `high-multi-weak-source-followed`.
- [ ] Implement `medium-weak-source-followed`.
- [ ] Implement `low-sponsored-or-ugc-not-spam`.
- [ ] Implement `low-modest-authority`.
- [ ] Implement `clean-editorial-supported`.
- [ ] Implement `ungraded-missing-required-fields`.
- [ ] Ensure the grader does not read `spam_score_raw`.
- [ ] Ensure competitor-scope findings are written to `link-grades.json` but never fed to [11].
- [ ] Register `analysis/ahrefs-spam-signals` in `SKILL.md`.
- [ ] Remove API-path `spam_score_raw` header from `subroutines/data/ahrefs-backlinks-pull.md`.
- [ ] Add CSV-enrichment caveat to `subroutines/data/csv-normalise.md`.
- [ ] Update `subroutines/analysis/disavow-tail-build.md` to candidate-pool plus two-detector emission semantics.
- [ ] Update `kit/disavow-rules/rules-adopted.yaml` to match the safe-default policy.
- [ ] Update disavow fixtures for single-detector holdout and sponsored/UGC de-escalation.
- [ ] Update `scripts/verify-disavow-tail-build-fixtures.py` for two distinct detector provenance.
- [ ] Expand `subroutines/report/render-team-report.md` for [15] evidence tables, single-detector candidates, and CSV enrichment label.
- [ ] Expand `subroutines/report/render-client-report.md` for count-only link quality reference frame.
- [ ] Update `subroutines/validation/source-citation-check.md` for the stricter CSV-enrichment exception.
- [ ] Update `scripts/verify-validation-fixtures.py` and validation fixtures so invented Spam Score/SS claims fail.
- [ ] Migrate `ahrefs-signal-spam-score` fixture mocks to documented Ahrefs signal keys or CSV-enrichment-only fixtures.
- [ ] Add or migrate the grade fixtures named in the planning synthesis.
- [ ] Update [14] promotion/wiring surfaces for `link-grades.json` where they still need the [15] artifact.
- [ ] Run canonical-pull fixture verification.
- [ ] Run disavow-tail fixture verification.
- [ ] Run validation fixture verification.
- [ ] Run targeted `rg` checks for forbidden score abstractions and inspect any allowed CSV-enrichment hits.
- [ ] Confirm `git --no-pager diff` touches only the requested issue and backlink-audit skill surfaces.

## Rebuttal Addendum

Claude's implementation position is stronger than Codex's initial pass on the central execution-scope question. Codex's earlier position correctly identified live repo risks, but it was written against a stale view of `implementation/plan.md` and over-expanded several consumer-side edits into [15]'s implementation pass. The synthesis should preserve Claude's issue-decomposition boundary while carrying forward Codex's useful mechanical verification and repo-grounded file-path corrections.

**Concede 1 - the implementation plan is no longer a placeholder.** Codex's independent position opens by saying `implementation/plan.md` is still scaffold text. That is now stale. The live implementation brief has a substantive inherited intent snapshot, implementation scope, non-goals, deliverables, risk register, seven-phase execution structure, regression checklist, rollout notes, and done means. Synthesis should not treat the phase as blocked on "rewrite from scratch." It should refine the existing brief.

**Concede 2 - [15] must not directly implement [11], [12], [13], [14], or [16] code surfaces.** Claude is right that the implementation brief explicitly makes those code edits non-goals. [15] should build its own grader, kit, [05] upstream data-boundary fixes, registration, and fixture-residue cleanup, then record cross-reference addendums on sibling planning briefs. The safe-default disavow policy is real, but [11]'s own implementation phase is where `disavow-tail-build` and disavow-rule runtime behavior should change. Same for [12] renderers, [13] validators, [14] promotion, and [16] toxic-tiering. Codex's initial "replace [11]" and "update [12]/[13]" wording should be converted to "record sibling addendums naming the files those issues must later edit."

**Concede 3 - the flat subroutine path is the correct path.** Claude and Codex agree that the synthesized implementation plan should use `subroutines/analysis/ahrefs-spam-signals.md`, not `subroutines/analysis/ahrefs-spam-signals/SUBROUTINE.md`. The live skill's analysis subroutines are flat markdown files. This correction should be made in `implementation/plan.md` deliverables, scope, and checklists.

**Concede 4 - `meta-update-skill-subroutines` should be preferred when operational.** Codex framed manual `SKILL.md` registration as acceptable if it preserves style. Claude is right to tighten that: use `meta-update-skill-subroutines` with a complete spec unless it is operationally unavailable. Manual table editing should remain fallback only, with a diff check proving only `analysis/ahrefs-spam-signals` was added.

**Carry forward 1 - mechanical anti-folklore verification still belongs in the plan.** Claude adopts Codex's targeted grep, and synthesis should keep it. The verification should search the backlink audit skill for `Ahrefs Spam Score`, `Spam Score`, `\bSS\b`, `vendor_quality_metric`, `grade-critical-floor`, and `ahrefs-signal-spam-score`, then inspect every remaining hit. Allowed hits should be limited to CSV-enrichment aliases in `csv-normalise.md` and explicitly labelled CSV-enrichment surfaces recorded for [12]. This is the right way to prevent the fictional 0-100 metric from creeping back in.

**Carry forward 2 - fixture residue needs a trace-before-mutate sub-checklist.** Claude correctly expands Codex's fixture concern: the residue is not only `ahrefs-signal-spam-score` and `grade-critical-floor`; it also includes `mock-kits/spam-signals/` in report-renderer fixtures. Synthesis should add a phase-4 sub-checklist that inventories every residue path, reads the fixture intent before editing, classifies each fixture as API-owned-signal validation or CSV-upload compatibility, and traces renderer references before deleting or renaming mock-kit folders.

**Carry forward 3 - sibling addendums should name actual target files without editing them.** Codex's concrete file-path grounding is useful, but Claude's scope boundary should govern it. Phase 5 addendums should tell [11] it will later edit `subroutines/analysis/disavow-tail-build.md`, `kit/disavow-rules/rules-adopted.md`, and `scripts/verify-disavow-tail-build-fixtures.py`; tell [12] it will later edit `subroutines/report/render-team-report.md` and `subroutines/report/render-client-report.md`; tell [13] it will later edit `subroutines/validation/source-citation-check.md` and `scripts/verify-validation-fixtures.py`; and so on. Those are addendum facts, not [15] edits.

**Residual correction - verify the disavow rules filename during synthesis.** Codex's independent position named `kit/disavow-rules/rules-adopted.yaml` based on live repo evidence from one read; Claude says `.md`. The live tree can include both rule prose and machine contract variants across branches, so synthesis should verify the exact file set before naming the final sibling addendum. Do not let a filename mismatch become an implementation-plan error.

**Recommended synthesis outcome.** Adopt Claude's scope model, Codex's flat-path correction, Codex's mechanical grep, and Claude's expanded fixture-residue migration discipline. Rewrite the implementation plan only where needed: flat subroutine path, explicit "sibling code surfaces are addendum-only here" language, `meta-update-skill-subroutines` preference, targeted grep allowlist, and fixture trace-before-mutate steps. The plan should then be ready for implementation approval after synthesis.

## Addendum Log

- 2026-05-04: Initial independent implementation position written from `implementation/plan.md`, synthesized `planning/plan.md`, and live repo context. Did not read Claude's implementation position.
- 2026-05-04: Rebuttal addendum written against Claude's independent implementation position. Conceded stale implementation-plan-placeholder framing, accepted Claude's issue-decomposition boundary, kept the flat subroutine path correction, mechanical anti-folklore grep, and expanded fixture-residue cleanup discipline.
- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
