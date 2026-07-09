---
phase: implementation
slug: diffusion-curve
---

# Implementation Brief — Diffusion Curve Capability

Parent seed: `issues/open/diffusion-curve-capability.md`
Series: `issues/open/diffusion-curve-capability/`
Issue root: `issues/open/diffusion-curve-capability/04-curve-capability/04s-diffusion-curve/`

## Inherited Intent Snapshot

- **Requested change:** Build the measured adoption-curve placement capability: a new ◆-gated producer phase `r0-diffusion-curve` between `r0-substrate-verify` and `r1-reach` per the operator-locked 25-question specification (two curves per market, tribe-mix mapping, calibration rails, budget ceilings, living assets).
- **Execution outcome sought:** Per market, calibrated mechanism and offer curve bands with `modeled (semantic-mix)` provenance, operator-approved at the new gate against a machine verification bundle, steering R1–R7 and report §10/§12; the tamdoma "curve phase + deltas" re-run is executable.
- **Why this implementation matters now:** Planning is synthesized and approved; the consumer website line is operator-held until the tamdoma re-run completes.
- **Constraints and exclusions:** Every operator-locked decision in `planning/plan.md` §Operator-Locked Specification binds. The shared Ahrefs client is landed live infrastructure to bind to, not to rebuild. AI-assistant demand out of scope v1 (named blind spot + extension hook); no proxy procurement; leaves 01–03 landed first.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** This synthesis approved and the leaf marked `I-ready`.

## Implementation Scope

Five ordered stages (the browser-core half of stage 5 may run in parallel with stages 1–2 — disjoint surfaces; everything else is strictly ordered because the calibration gate cannot pass and the bundle cannot be emitted until the codebook, reference set, and scorer exist):

1. Living method assets in `_shared/libraries/diffusion-curve-method/`.
2. Deterministic scorer + fixtures in the skill's `scripts/`.
3. Blueprint + skill dispatch wiring (`journey-strategy-audit.md`, `SKILL.md`, `kit/quickref.md`, new subroutine, run-spine allowance).
4. Downstream consumption (R1/R2/R7, report build, §10/§12, `diffusion_*` field extension).
5. Browser-core locale operations + tamdoma re-run runbook note.

### The deterministic boundary (binding execution contract)

The acceptance bar "same corpus + codebook → same band" is satisfied by an explicit boundary, written into the method doc and the subroutine contract, not left as scorer internals:

- LLM-native steps (predicted-query generation via analog transfer + JTBD; tribe classification of measured queries) write their outputs as **recorded artifacts**: the labeled predicted-query set and the classified measured-corpus rows.
- Everything downstream of those artifacts runs in the deterministic scorer: volume weighting, center of mass, band from spread, coverage ratio, saturation normalization against reference anchors, corroboration composition with band-widening, calibration rank-order verdict, demotion stamping, reproducibility hash, bundle emission.
- "Corpus" in the reproducibility clause means the recorded classified corpus artifact; the bundle carries it, so re-scoring replays bit-identically while the LLM steps remain honestly upstream of the hash.

## Non-Goals

- Not touching the shared Ahrefs client beyond adding curve-specific missing endpoints in place (its `test/` lane exists); no raw fetches from the subroutine.
- No AI-assistant demand measurement in v1; no proxy procurement; no second run-spine; no new standalone skill; no renumbering of existing PCC ids.
- No re-opening of leaf 01–03 scope or planning-resolved forks; no change to the existing four commitment gates or the commercial-close review.
- v1 supply signal narrows to Google Ads Transparency Center as the single ads-library provider plus explicit missing-signal band widening; Meta Ad Library attaches later without contract change (compatible with locked decision 6's "where relevant").

## Deliverables

1. `_shared/libraries/diffusion-curve-method/` (persuasion-doctrine directory shape): `INDEX.md` (versioned entry point; owns `modeled (semantic-mix)` + demote rule + the deterministic-boundary statement), `prediction-law.md`, `mapping-law.md`, `supply-signal.md`, `geo-emulation.md`, `tribe-codebook.md`, `calibration-reference/` (reference-set definition, tracked promoted calibration snapshot, version/market/language/source/date/cost ledger, refresh rule with mandatory promotion step).
2. `scripts/score-diffusion-curve.ts` + `scripts/test/diffusion-scorer.test.ts` in `test-audit-journey-strategy`. Typed output states: `calibrated-pass` / `calibrated-fail` / `demoted` as distinct states (an un-demoted-but-uncalibrated bundle is unrepresentable). The scorer is the only writer of the demotion stamp. Output: per-curve dot + band, composition verdicts, rank-order calibration verdict against the tracked snapshot, reproducibility hash, full verification bundle JSON.
3. Blueprint wiring in `journey-strategy-audit.md`: frontmatter entry (`name: r0-diffusion-curve`, `skill: test-audit-journey-strategy`, `checkpoint: true`, `scope: diffusion-curve`) between `r0-substrate-verify` and `r1-reach`; workflow diagram; Phase Intent (approval object = verification bundle; markets confirmed at dispatch); handoff split of `substrate-reach` into `substrate-verify → diffusion-curve` and `diffusion-curve → reach`; PCC-JSA-007 row replaced by two rows carrying **new ids appended after PCC-JSA-020** (no renumbering); Constraints 2 and 3 wording plus the "20 adjacent transitions" count (→21) revised in the same atomic edit; Skill Gap Analysis and User Checkpoints updated.
4. Skill wiring: `SKILL.md` scope enum 19→20, dispatch row `diffusion-curve -> phases/build-diffusion-curve`, catalog row advertising `diffusion-curve.md` + verification bundle, every "18/19 scopes" count string; `kit/quickref.md` registration; new `subroutines/phases/build-diffusion-curve.md` (run-spine compliant, five-section part shape, recorded LLM artifacts, scorer invocation, `limitsAndUsage()` preflight + 50k hard/20k target ceilings with projected-vs-actual log rows, calibration served from the tracked snapshot — absent snapshot → calibration fail → demote, never implicit live pulls, both deliverable paths declared per leaf 03); one scoped run-spine sentence allowing a leaf to declare machine side-artifacts beside its part when its catalog row advertises them.
5. Downstream consumption: `phases/build-reach.md`, `phases/build-relevance.md`, `phases/build-reality-pr.md`, `phases/build-reality-audit.md`, `report/build-report.md` read the dots; `report-structure.md` §10/§12 reference the INDEX-owned label; mechanism-curve extension of the substrate `diffusion_*` field set defined explicitly with demote fallback onto `diffusion_category_stage`/`diffusion_offer_stage`.
6. Browser-core: `set_locale` (Accept-Language via CDP locale override) and `set_timezone` (CDP timezone override) as first-class single-purpose operations in `scripts/cdp-core.mjs`, the `scripts/browser-core.mjs` CLI surface, the SKILL.md operation table, and the tests lane; exact inputs and CDP effects named in the operation table; clear-on-stop semantics mirroring `set_geolocation`.
7. Tamdoma runbook note: "curve phase + deltas" re-run scope (existing verified substrate/corpus, re-issued reach/relevance/reality strategy rows + §10/§12, four approved gates standing).

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: compose on `limitsAndUsage()`, follow the `run-ahrefs-pull.ts` runner/fixture pattern, follow the persuasion-doctrine pack shape, extend the `diffusion_*` contract instead of a parallel vocabulary, and keep the run-spine fix to one scoped sentence.

## Risks

1. **Reproducibility bar vs LLM-native steps (highest).** Without the explicit deterministic boundary the bar is unfalsifiable and the hash is theater. Mitigation: the boundary is a binding contract in the method INDEX and the subroutine; fixtures prove scorer determinism on the recorded artifacts.
2. **Producer self-certification.** Mitigation: typed scorer output states; the scorer, never prose, stamps calibration/demotion/budget/reproducibility; the checkpoint body directs approval at the bundle.
3. **Run-spine single-output wording.** "Produce only the selected audit part under `run_path`" conflicts with the bundle. Mitigation: the scoped side-artifact allowance sentence; no spine fork.
4. **Scattered self-describing counts.** "20 adjacent transitions" and "18/19 scopes" appear in multiple places. Mitigation: regression grep for the stale literals after the edit.
5. **Calibration promotion discipline.** Unpromoted calibration pulls get silently re-paid on fresh checkouts (violates locked decision 8). Mitigation: promotion is a mandatory refresh step; absent snapshot → calibration fail → demote.
6. **Vocabulary drift.** Mechanism/offer curves vs substrate category/offer fields. Mitigation: the mechanism extension and demote fallback are defined once and all consumers read that one shape.
7. **Browser override interplay.** Leaked locale/timezone overrides would poison subsequent sessions. Mitigation: clear-on-stop tested explicitly; compose-with-`set_user_agent`/`emulate_device` covered in the ops tests.
8. **Ahrefs endpoint coverage.** The SERP-overview pull may need a client surface `ahrefs-client` lacks; extend the shared client in place, never raw-fetch from the subroutine.

## Ordered Execution Structure

1. **Stage 1 — Living assets (workstream A).** Create `_shared/libraries/diffusion-curve-method/` per Deliverable 1: codebook with ambiguous head-term rule and per-language adaptation/contribution-back rule; calibration reference set (2–3 categories, known positions with rationale, rank-order check definition); method laws with vocal-left and real-IP bias statements and the AI-Overview extension hook; INDEX owning the label, demote rule, and deterministic boundary.
2. **Stage 2 — Scorer (workstream C, deterministic half).** `score-diffusion-curve.ts` + fixtures. Fixtures prove: same recorded input → same band; rank-order calibration pass/fail (known-early scores earlier than known-late); signal disagreement widens the band; missing advertiser-density widens without demoting; budget-ceiling refusal; demotion stamping; bundle shape + hash stability.
3. **Stage 3 — Wiring (workstream B + C).** Blueprint edits per Deliverable 3 (one coherent edit set, atomic wording workstream for Constraints 2/3 + transition count); skill edits per Deliverable 4 including the new subroutine and the run-spine allowance.
4. **Stage 4 — Consumers (workstream D).** R1/R2/R7 + report subroutine edits; §10/§12 label references; `diffusion_*` mechanism extension + demote fallback; blind-spot documentation.
5. **Stage 5 — Browser-core + runbook (workstream C/E).** Locale/timezone ops (may start in parallel with stages 1–2); then the tamdoma runbook note (last — requires the capability to be executable).

Dependency check recorded at execution start: shared `ahrefs-client` surfaces present (`limitsAndUsage()` resolves).

## Review Addendum

Pending.

## Regression Checklist

- [ ] Existing 20 phase contracts unbroken; `validate-handoff-schema` passes on the two new transitions.
- [ ] Scorer fixtures green; Journey Strategy Ahrefs runner tests green; browser-core operation tests green (including clear-on-stop teardown).
- [ ] `bun run hooks:verify` green.
- [ ] Grep confirms no stale "20 adjacent transitions" / "18 scopes" / "19 scopes" literals remain on edited surfaces.
- [ ] Honesty-label vocabulary consistent across report, parts, and run log; banned-word lint passes on all edited docs.
- [ ] Non-diffusion scopes still dispatch unchanged (spot-check one producer scope + `distill`).
- [ ] No writes into `.spec/` from tracked framework assets; calibration snapshot and ledger tracked under `_shared/libraries/`.

## Rollout Notes

- The new phase is inert for existing clients until dispatched; no data migration.
- First consumer is the tamdoma "curve phase + deltas" re-run; the consumer website line stays operator-held until it completes; the four approved gates stand.
- The bundle schema is stable and verifier-ready so a future `verify/diffusion-curve-coverage` route and additional supply providers (Meta Ad Library) attach without rewriting the phase contract.

## Done Means

Report §10 renders a measured, calibrated, operator-gated curve placement per market — or an honestly demoted directional one — with every rail (boundary, calibration, budget, bundle) machine-stamped, and the tamdoma curve-phase re-run is executable on the existing verified substrate.

## Grounding Anchors

- .claude/workspaces/strategy/blueprints/journey-strategy-audit.md — insertion point, PCC table, Constraints 2/3, "20 adjacent transitions", checkpoint narratives.
- .claude/skills/test-audit-journey-strategy/SKILL.md — 19-scope enum, dispatch map, catalog table, count strings.
- .claude/skills/test-audit-journey-strategy/libraries/run-spine.md — five-section part shape; single-output wording needing the scoped allowance.
- .claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts and scripts/test/ahrefs-pull-runner.test.ts — runner + fixture placement precedent.
- .claude/skills/test-audit-journey-strategy/kit/quickref.md — scope registration surface.
- .claude/skills/_shared/libraries/ahrefs-client/index.ts — `limitsAndUsage()` preflight primitive.
- .claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md — six `diffusion_*` fields to extend.
- .claude/skills/_shared/libraries/persuasion-doctrine/INDEX.md — living-asset pack shape precedent.
- .claude/browser-core/SKILL.md, scripts/cdp-core.mjs, scripts/browser-core.mjs — operation table gap and the two script layers the locale ops touch.
- .claude/docs/llm-context.md and .gitignore — engine-vs-memory split; `.spec/` untracked contract.

## Doc/Code Tensions

- Run-spine "Produce only the selected audit part under `run_path`" vs the verification bundle as a second output — resolved by this leaf's scoped side-artifact allowance sentence.
- Blueprint Constraint 2 ("canon order… no phase skipped or merged"), Constraint 3 (verify-then-approve narrative), and the "20 adjacent transitions" count all describe the pre-insertion shape — revised atomically in the stage-3 blueprint edit.
- Substrate `diffusion_category_stage`/`diffusion_offer_stage` (category/offer) vs locked mechanism/offer curve subjects — resolved by the stage-4 mechanism-curve field extension with demote fallback onto the substrate's directional values.
- Browser-core operation table lacks Accept-Language/timezone overrides while the locked geo-emulation spec requires them — resolved by the stage-5 `set_locale`/`set_timezone` operations.

## Addendum Log

- 2026-07-07 — Scaffold created during series materialization.
- 2026-07-09 — Implementation synthesis: both independent positions plus both rebuttal addendums merged; all deltas resolved by mutual concession (deterministic boundary + run-spine allowance from Claude; typed scorer output states, quickref registration, v1 supply narrowing, browser-core parallel start from Codex; stable appended PCC ids adopted by both); awaiting operator approval to mark I-ready.
