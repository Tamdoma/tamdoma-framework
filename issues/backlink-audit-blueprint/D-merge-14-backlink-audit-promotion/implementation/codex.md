# Position

The current `implementation/plan.md` is still placeholder text, so the implementation phase should not be approved for execution from that file as-is. The inherited planning synthesis is complete enough to define the implementation shape, but the next synthesis must convert it into a concrete execution brief before this issue becomes `I-ready`.

My implementation position: keep [14] narrow and procedural. This issue should wire the existing backlink audit skill and blueprint into the final pipeline, add the local `finalize/promote-deliverable` subroutine, and prove the curated promotion contract with fixture smoke checks. It should not refactor framework-level shared promotion automation or invent a second promotion abstraction.

Live repo context supports that boundary:

- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` is still scaffold-level. It has four phases and checkpoints, but no concrete subroutine order, no handoff contracts, and only placeholder constraints.
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` already dispatches setup and pull through `phases/whole-skill-setup` and `phases/whole-skill-pull`, and explicit analysis targets through registered subroutine ids.
- The skill has existing prep, data, detector, disavow, renderer, and validator leaves, plus fixture verification scripts under `.claude/skills/test-audit-backlink-portfolio/scripts/`.
- The late [15]/[16] surfaces are partially referenced by downstream contracts (`link-grades.json`, `raw/toxic-links.csv`, `toxic-links-summary.json`, `LinkGradeFinding`, `ToxicLinkSummary`), but this worktree does not currently show `subroutines/analysis/ahrefs-spam-signals.md` or `subroutines/analysis/toxicity-tiering.md`. The execution plan must treat those as registration/input blockers to verify or import before wiring them into the final phase order.

# Recommended Direction

Use a five-workstream implementation plan.

1. Replace the scaffold blueprint with explicit phase wiring.

The blueprint should keep the four existing phase names and checkpoint shape, then add the canonical subroutine order from planning synthesis:

- `backlink-preflight`: `prep/input-source-select`, `prep/target-resolution`, source-specific doctor, `prep/justification-gate`.
- `backlink-pull`: API leaves in the live order, including `data/ahrefs-backlinks-pull`, then competitor discovery/pull and `data/csv-normalise`; CSV mode normalises directly.
- `backlink-analysis`: classification, clustering, [16] toxicity tiering target-only, benchmark, patent detectors, [15] spam signals, service coverage, temporal sanity, diff, disavow build target-only, both renderers, both validators.
- `backlink-review`: user checkpoint followed by `finalize/promote-deliverable` only after approval.

The wiring should be explicit enough that future readers do not have to infer target-only versus target-plus-competitor dispatch. The blueprint should also receive the thirteen constraints block from the planning synthesis, with enforcement surfaces named inline.

2. Add `subroutines/finalize/promote-deliverable.md` as the local curated promotion contract.

This subroutine should be written as a deterministic procedure, not a framework hook change. It should define:

- the exact nine promoted artifacts in order;
- the explicit exclusions;
- manifest-derived `site_slug` and run root provenance;
- staging and target flip semantics;
- rollback expectations;
- Step 7 exclusion verification;
- scoped Step 8 unknown top-level analytical artifact failure.

The subroutine should promote only:

- `report-team.md`
- `report-client.md`
- `findings.json`
- `classification.csv`
- `cluster.csv`
- `competitor-benchmark.csv`
- `diff.json`
- `link-grades.json`
- `toxic-links-summary.json`

It must never promote the three disavow files, `raw/toxic-links.csv`, either pass-2 note, `manifest.json`, or `raw/**/*`.

3. Register and verify the final subroutine table.

Run the local subroutine metadata update path for `finalize/promote-deliverable`, then verify every phase-wired id resolves through `.claude/skills/test-audit-backlink-portfolio/SKILL.md`. This verification is especially important for `analysis/toxicity-tiering` and `analysis/ahrefs-spam-signals`, because the inherited plan requires them but the live file list in this worktree does not currently show their subroutine markdown files.

If those two leaves are intentionally supplied by sibling issue branches and have not landed in this worktree, implementation should stop at that concrete blocker rather than shipping blueprint wiring to ids that cannot resolve.

4. Build the smoke checks around the artifact contract, not around prose.

Reuse the existing fixture scripts where possible, then add only the minimum new fixture verification needed for [14]:

- clean smoke proves the full pipeline reaches promotion and the canonical target has exactly the nine files;
- poison smoke proves validators block promotion;
- unjustified smoke proves caveat banners render while disavow files remain raw-only;
- cumulative smoke proves the prior disavow source is the prior raw run, while diff source remains the promoted canonical pack.

5. Keep framework promotion untouched.

The planning synthesis decided that this issue is not the place to reshape `.claude/hooks/infrastructure/shared-promotion.ts`. Existing shared promotion works at a broader deliverable-root level; [14] needs a site-slug-specific curated pack. Put that behavior in `finalize/promote-deliverable` and leave shared hooks alone unless implementation discovers a direct impossibility, which would be a separate issue.

# Risks

- **Blocking risk: execution plan placeholder.** `implementation/plan.md` does not yet carry the execution contract. A synthesized implementation brief is required before `implement-issue` should run.
- **Registration risk: late subroutines.** The planning synthesis requires `analysis/toxicity-tiering` and `analysis/ahrefs-spam-signals`; this worktree currently references their outputs but does not show those leaf files in `subroutines/analysis/`. Wiring unresolved ids would create a false-complete blueprint.
- **Promotion leakage risk.** Any implementation that copies whole run folders, whole deliverable roots, or `raw/` content can leak disavow files. The implementation must use an allowlist first, then verify exclusions.
- **Rollback risk.** A prose-only "transactional" instruction is weak if smoke checks do not prove target state after failure. The poison and excluded-artifact checks must assert that the canonical target stayed unchanged.
- **Mode dispatch risk.** API-only, CSV-only, target-only, and target-plus-competitor dispatch are easy to blur in one large phase list. The blueprint and smoke checks need explicit annotations.
- **Diff/cumulative source confusion.** The canonical pack is the prior source for `diff-vs-prior-run`; the prior raw run is the source for cumulative disavow. Mixing those paths would violate the disavow non-promotion rule.

# Simpler Alternative

The simplest acceptable implementation is documentation-driven wiring plus fixture verification inside the existing skill structure:

- edit the backlink blueprint;
- add one `finalize/promote-deliverable` subroutine file;
- update the skill subroutine table/metadata;
- add or extend fixture verification scripts for the four smoke variants;
- leave framework hooks and unrelated audit skills untouched.

Do not add a new orchestrator primitive, shared promotion filter, manifest registry, or generalized artifact transaction framework for this issue.

# Checklist

- [ ] Rewrite `implementation/plan.md` from placeholder into a concrete execution contract before execution approval.
- [ ] Confirm live availability of `analysis/toxicity-tiering` and `analysis/ahrefs-spam-signals`; block or import/land them before wiring if unresolved.
- [ ] Update `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` with explicit four-phase subroutine order.
- [ ] Preserve both checkpoints: preflight checkpoint and review checkpoint with `actor: user`.
- [ ] Add the thirteen constraints and enforcement surfaces to the blueprint.
- [ ] Add `subroutines/finalize/promote-deliverable.md`.
- [ ] Define the exact nine-artifact promotion allowlist in declared order.
- [ ] Define the full exclusion list: three disavow files, `raw/toxic-links.csv`, pass-2 notes, `manifest.json`, and `raw/**/*`.
- [ ] Define manifest-derived `site_slug` and target derivation verification.
- [ ] Define staging, flip, rollback, Step 7 exclusion verification, and scoped Step 8 unknown top-level analytical file failure.
- [ ] Register `finalize/promote-deliverable` in the backlink skill subroutine table.
- [ ] Verify every wired subroutine id resolves through the skill table and exists as a subroutine file.
- [ ] Extend fixture smoke coverage for clean, poison, unjustified, and cumulative passes.
- [ ] In clean smoke, assert exactly nine promoted target files and no excluded files.
- [ ] In clean smoke, include a competitor and assert target-only toxicity dispatch plus competitor spam-signal dispatch.
- [ ] In poison smoke, assert validators fail before review and promotion does not mutate the canonical target.
- [ ] In unjustified smoke, assert caveat banners render and disavow artifacts remain raw-only.
- [ ] In cumulative smoke, assert prior raw-run disavow union and canonical-pack diff source remain distinct.
- [ ] Run existing relevant fixture scripts plus the new [14] smoke verification.
- [ ] Run `git --no-pager diff` and verify only intended issue/planning artifacts changed during this consult pass.

## Rebuttal Addendum

Claude's position materially improves the implementation shape in three places, and I would carry those into synthesis.

First, Claude is right that executable phase wiring should mirror the existing `phases/whole-skill-setup.md` and `phases/whole-skill-pull.md` pattern. My independent position said the blueprint needs explicit phase wiring; the implementation-safe version is: add `phases/whole-skill-analysis.md` and `phases/whole-skill-review.md` as the executable wiring, update `SKILL.md` dispatch so `scope=analysis` and `scope=review` no longer scaffold-stop, and make `backlink-portfolio-audit.md` document the canonical order and handoff contracts. That respects the current framework style better than trying to put a complex target-only/target-plus-competitor procedure into blueprint frontmatter.

Second, Claude is right to surface `findings.json` as an unowned producer. The planning synthesis names `findings.json` as one of the nine promoted artifacts, but the current repo evidence does not show a dedicated writer. Synthesis should make this explicit. If implementation confirms no existing leaf writes the consolidated artifact, add `analysis/findings-consolidate.md` and register it. That is not scope creep; it is necessary to produce a required promoted artifact. The subroutine should stay narrow: collect already-produced detector, diff, coverage, link-grade, and toxic-tier outputs, then write `<run_root>/findings.json` with `schema_version` and `run_id`.

Third, Claude's smoke-script framing is the right test shape. The four-pass smoke should live under the skill's existing `scripts/` convention, not as a production subroutine. Production dispatch should stop at the actual phase leaves; smoke orchestration is maintainer verification.

I disagree with Claude on one load-bearing gate: [14] should not "land code now" with unresolved `analysis/toxicity-tiering` and `analysis/ahrefs-spam-signals` ids while registry verification excludes them. The planning synthesis made registry verification and four smoke passes acceptance criteria, and this issue is explicitly the final integration issue. Wiring names that do not resolve creates exactly the false-complete blueprint [14] is supposed to prevent. The implementation plan can record those leaves as blockers if [15]/[16] are not present, but execution should not advance to `I-ready`, `C-ready`, or merge with a carved-out registry exception for the two late leaves.

The better synthesis rule is stricter and simpler:

- implementation planning may name [15]/[16] as dependencies;
- implementation execution must verify `analysis/toxicity-tiering.md` and `analysis/ahrefs-spam-signals.md` exist and resolve before final phase wiring is considered complete;
- all four smoke passes remain pre-merge gates, not deferred follow-up work;
- if those leaves are absent, the issue stays in implementation planning or blocked execution state with a concrete blocker, rather than shipping partial wiring.

I also partially disagree with Claude's proposed per-file `fs.renameSync` mechanics as a required implementation detail. The consult artifact should specify the outcome contract and Windows-aware rollback requirement, not overfit to one Node/Bun primitive before implementation has inspected local scripting conventions. The important implementation requirement is: snapshot prior target state, stage all nine artifacts, apply the flip in a same-volume operation strategy that works on Windows, restore prior state on any failure, and prove no mixed canonical pack remains. If implementation chooses per-artifact rename with `.staging-prior/`, that is acceptable, but synthesis should phrase it as the recommended mechanic, not the only valid mechanism.

Finally, Claude's constraints-enforcement audit is worth adopting, but with scope discipline. If an existing [04]-[13] enforcer is named by [14]'s constraints block and fails the rule, [14] should repair or explicitly block. If the gap belongs to missing [15]/[16] implementation, [14] should not paper over it with a local fallback; it should wait for those subroutines to land and then verify them. That keeps this issue as the integration point rather than a parallel implementation of upstream leaves.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
- 2026-05-04: Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and narrow live repo context. Position flags the placeholder implementation plan as a synthesis blocker, recommends local curated promotion plus explicit phase wiring, and calls out unresolved late [15]/[16] subroutine availability as a verification gate.
- 2026-05-04: Codex rebuttal addendum written against Claude's independent implementation position. Accepts phase orchestrators, smoke script shape, and explicit `findings.json` producer resolution; rejects landing [14] with unresolved [15]/[16] subroutine ids or deferred smoke verification.
