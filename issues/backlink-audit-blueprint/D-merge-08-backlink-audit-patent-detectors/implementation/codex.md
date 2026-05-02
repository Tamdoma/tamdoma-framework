# Position

The current `implementation/plan.md` is still a scaffold placeholder, so it is not executable as written. The implementation synthesis should derive the real execution brief from `../planning/plan.md`, then replace the placeholder instead of treating it as already-approved work instructions.

The implementation itself should be a tightly scoped skill-contract change inside `.claude/skills/test-audit-backlink-portfolio`: add the four patent detector subroutine documents, register them in `SKILL.md`, and verify that the new contracts line up with the existing row types, patent kit, and canonical fixture. It should not add runtime TypeScript helpers, renderer prose, validator behavior, disavow logic, vendor-quality gates, or new fixture data.

One path correction matters before execution: the synthesized planning brief names `subroutines/analysis/<detector>/SUBROUTINE.md`, but the live skill uses flat subroutine files such as `subroutines/analysis/anchor-classification.md` and `subroutines/analysis/competitor-benchmark.md`. The implementation contract should target:

- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/patent-surge-detection.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/patent-context-fingerprint.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/patent-source-topicality.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/patent-branded-share.md`

The planning decision remains otherwise sound: four independent detectors, literal `citation_keys`, explicit evidence arrays, deterministic `finding_id`, kit-derived caveats, no prose findings, no percentage prescriptions, no silent algorithm fallback, no DR/vendor-quality gate, target and competitor dispatch, and fixture-only use of `source_cluster` for threshold derivation.

# Recommended Direction

1. Rewrite `implementation/plan.md` before execution. The first implementation synthesis deliverable should replace the placeholder with an execution-grade plan that inherits the synthesized planning decision and uses the current flat subroutine file convention.
2. Add the four detector subroutine markdown files manually in the existing analysis-subroutine style. Each file should include frontmatter, Purpose, Required Inputs, Output Shape, Detector Contract, Threshold Derivation, Procedure, Outputs, Verification, and HALT Conditions.
3. Put the shared `PatentFinding` contract in one place, not four divergent copies. The lowest-risk path is a small shared markdown library such as `.claude/skills/test-audit-backlink-portfolio/libraries/patent-finding-contract.md`, then each detector document references that library and states only its detector-specific `detector_id`, `citation_keys`, severity map, evidence requirements, caveat rule, and metrics. If synthesis rejects the extra library file, the implementation plan must still prevent drift by keeping identical contract text across the four detector files.
4. Update `.claude/skills/test-audit-backlink-portfolio/SKILL.md` with four lexicographically sorted `analysis/patent-*` rows. Do not change the skill dispatch logic beyond registration; analysis and review scaffold behavior can remain unless a later issue wires execution.
5. Use the patent kit as the authority for citation keys, hook labels, and caveats. The implementation should not transcribe "grounded" or "interpretive" from memory when the files exist at `kit/patent-reference/us-*.md`.
6. Keep detector docs strict about absent evidence. Context fingerprint rows without snippets do not contribute. Source-topicality rows without source text do not contribute. Surge emits no finding without usable link or referring-domain time data. These are contract outcomes, not algorithm fallbacks.
7. Treat `source_cluster` as a threshold-derivation fixture label only. It may appear in `## Threshold Derivation` and verification notes, but not in runtime Procedure steps.
8. Verification should combine existing repo checks with targeted static checks: run the kit smoke check, run the canonical fixture verifier, confirm the four subroutine files exist, confirm all four SKILL table entries exist, confirm every citation key appears in `kit/patent-reference/INDEX.md`, and grep for forbidden fallback or vendor-gate language.

# Risks

- The placeholder `implementation/plan.md` can accidentally pass through synthesis, leaving the executor with no file-level contract.
- The path mismatch can create nested `SUBROUTINE.md` files that the current skill table and subroutine convention do not use.
- Duplicating the full `PatentFinding` interface in four documents invites later drift, especially around `finding_id`, evidence arrays, and caveat population.
- Using `meta-update-skill-subroutines` as a mandatory generation step may be higher churn than the issue needs. Its published schema requires `outputs_written` to be non-empty, while existing in-memory analysis subroutines often declare `outputs_written: []`. A manual minimal edit is safer unless synthesis supplies exact specs that satisfy the meta skill without broad manifest changes.
- The detector contracts can accidentally weaken the planning decision by reintroducing anchor-text-only context fingerprinting, domain-name source topicality, `DR < 30`, or branded-share severity above `info`.
- Verification can overpromise actual runtime detector execution if the implementation only adds markdown subroutine contracts. The implementation plan should be explicit about what is objectively verified now versus what [13] later validates.

# Simpler Alternative

Skip the shared `PatentFinding` library and write four self-contained subroutine files plus the `SKILL.md` table update. This is fewer files, but I do not prefer it unless synthesis decides avoiding one new library outweighs the documentation-drift risk.

Do not create new detector-firing scripts in this issue. The existing framework is currently markdown-subroutine driven, and [13] owns report validation. This issue should make the detector procedures executable by the skill workflow; it should not build a parallel test harness unless the synthesized implementation plan explicitly expands the scope.

# Checklist

- [ ] Rewrite `implementation/plan.md` from placeholder into an execution brief before implementation begins.
- [ ] Use flat target paths under `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/*.md`.
- [ ] Add `analysis/patent-surge-detection` with link-first surge time series, declared domain-level source when links are empty, citation keys `us-8407231` and `us-8577893`, grounded hook notes, severity thresholds, and no fallback beyond the declared evidence sources.
- [ ] Add `analysis/patent-context-fingerprint` with per-link `snippet_left + anchor + snippet_right` evidence, citation key `us-8577893`, grounded hook notes, rare-token thresholds, and no anchor-text-only degraded mode.
- [ ] Add `analysis/patent-source-topicality` with clustered-anchor versus source-text similarity, citation keys `us-7603345` and `us-10235423`, interpretive caveats, no DR gate, and no domain-name topic synthesis.
- [ ] Add `analysis/patent-branded-share` with branded/naked/exact/generic/spam counts, spam excluded from `total_legitimate`, `branded_share`, `editorial_citation_gap`, citation key `us-6285999`, interpretive caveats, and severity fixed at `info`.
- [ ] Define or reference the shared `PatentFinding` contract exactly once, including literal citation key union, explicit evidence arrays, deterministic `finding_id`, `scope`, `competitor_slug`, metrics, and kit-derived caveats.
- [ ] Register all four subroutines in `.claude/skills/test-audit-backlink-portfolio/SKILL.md` in sorted table order.
- [ ] Do not modify patent kit entries, canonical fixture rows, renderer behavior, disavow behavior, vendor-quality logic, or validator behavior.
- [ ] Verify with `python .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py`.
- [ ] Verify with `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`.
- [ ] Verify with `rg "DR < 30|anchor-text-only|domain-name|percentage prescription|source_cluster" .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/patent-*.md` and inspect any hits for allowed context only.
- [ ] Verify `SKILL.md` contains exactly one row for each new `analysis/patent-*` subroutine.

## Rebuttal Addendum

Claude's implementation position is strong on several execution details. I agree with the flat-file subroutine layout, the need to rewrite the placeholder `implementation/plan.md`, in-memory detector outputs, target-plus-competitor orchestration staying out of this issue, deterministic finding order, no fallback algorithms, no DR/vendor gate, branded-share severity fixed at `info`, and `source_cluster` staying fixture-only.

The remaining disagreements are implementation-contract issues, not directional disagreements.

1. **Do not replace `caveats: string[]` with `caveat_keys` in this issue.** The synthesized planning brief explicitly defines `PatentFinding.caveats: string[]` and says caveats are sourced from bound kit entries. Switching to `caveat_keys` changes the output schema, creates new [12]/[13] obligations, and makes this implementation phase silently reopen a planning decision. The drift concern is legitimate, but the smallest safe fix is to make each detector's subroutine document say caveat strings must be resolved from the kit at emission time and never hard-coded locally. If the framework later wants key-based caveat resolution, that should be a separate planning change because it affects renderer and validator contracts.

2. **The context-fingerprint corpus gap is real, but Claude's exact replacement formula should not be accepted unreviewed.** The planning brief leaves "corpus" underdefined for `rare_token_corpus_frequency_max: 1e-4`; implementation synthesis should fix that. But Claude's proposed `max(2 / count(retained_rows), 0.005)` rule is a new detector heuristic, not a mere implementation detail, and it may classify tokens appearing in multiple retained rows as rare in small pulls. The safer synthesis path is to require an explicit `## Threshold derivation` subsection that defines the corpus and documents the chosen cutoff against the canonical fixture, then let the implementation plan choose a calibrated rule only after inspecting actual fixture rows. In other words: agree on "define corpus precisely"; do not lock Claude's formula from consultant prose alone.

3. **A shared `PatentFinding` contract file is still preferable to four copied schemas.** Claude rejects a shared helper file and asks for identical schema text in every detector. That is workable for one implementation, but it is brittle for future edits to `finding_id`, evidence arrays, or caveat semantics. This repo already has `libraries/` for shared markdown contracts such as free-text stripping and URL normalization. A small `libraries/patent-finding-contract.md` fits that pattern and reduces drift without adding runtime code. If synthesis avoids the extra file, it should at least include a verification step that diffs the four copied `PatentFinding` blocks for byte-identical schema text.

4. **Do not make `meta-update-skill-subroutines` a mandatory execution mechanism unless exact specs are part of the plan.** Claude's checklist says to run the meta skill once per detector and pass `context_targets`, but this target skill does not currently expose conditional `context_loading`, and the meta skill's own schema expects shapes that may not match the existing in-memory analysis subroutine convention cleanly. Registration must happen, and sorted `SKILL.md` rows must be verified. Whether that is manual or through the meta skill should be a synthesis decision based on the smallest safe diff.

5. **Be precise about what [08] can verify.** Claude's calibration assertions are useful, but the implementation likely creates markdown subroutine contracts, not executable detector code. The plan should distinguish static verification available in [08] from future [13] runtime/test-corpus enforcement. Otherwise the executor may claim "detector fires on seeded cluster" before there is a runnable detector harness.

Recommended synthesis: take Claude's flat layout, persistence boundary, deterministic ordering rule, and "define rare-token corpus" concern; keep Codex's schema fidelity (`caveats: string[]`), shared-contract preference, cautious meta-tool posture, and verification boundary. The merged implementation plan should rewrite `implementation/plan.md` into an execution brief before any code/docs are changed.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
- 2026-05-02: Codex wrote independent implementation position from `implementation/plan.md`, inherited `planning/plan.md`, and live skill/subroutine/patent-kit context without reading Claude's implementation position.
- 2026-05-02: Codex wrote implementation rebuttal addendum after reading Claude's independent implementation position only, without reading Claude's rebuttal addendum.
