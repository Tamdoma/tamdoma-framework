---
phase: planning
slug: social-brain-analysis-parity
---

# Planning Brief — Social-Brain Analysis Parity

Parent seed: `issues/open/diffusion-curve-capability.md`
Series: `issues/open/diffusion-curve-capability/`
Phase: `02-social-parity`
Issue root: `issues/open/diffusion-curve-capability/02-social-parity/02s-social-brain-analysis-parity/`
Leaf seed: `issues/open/social-brain-analysis-parity.md`

> **Migration note (2026-07-07):** This issue was created as the standalone `issues/open/social-brain-analysis-parity/` (P-draft, seeded from `issues/open/social-brain-analysis-parity.md`, grilled the same day). It was migrated intact into the `diffusion-curve-capability` series as leaf `02s-social-brain-analysis-parity` — this brief and `planning/claude.md` (the substantive Claude independent position) carried over unchanged; `planning/codex.md` remains placeholder-pending; the standalone issue root and its standalone state entry were retired with no content loss. Series context it inherits: leaf 01 lands first (shared surfaces: `report-structure.md`, `recon.md`, the `report-coverage` verifier scope), and the series' capability leaf (04s-diffusion-curve) depends on this leaf's four-layer analysis vocabulary.

## User Intent Snapshot

- **Requested change:** Give the four-brain page model's social brain (Personal Trust / WHO gate) an audience-side analysis counterpart, so substrate mining, persona resolution, and the report psychology sections capture personal-trust *demand* instead of the WHO gate being fed brand-side supply only.
- **Outcome sought:** Every Journey Strategy run analyzes who the buyer trusts as people — account-layer distrust, faceless-vendor fear, founder-checking behavior, social-trust vocabulary — at honest evidence strength, and the report's audience sections render that layer wherever the render model demands a WHO answer.
- **Why this matters now:** A live `journey-strategy-audit` self-audit shipped sixteen parts plus the client report, passed coverage verification, and reached the manual report-review gate with the social brain rendered only in the prescriptive sections (§11 four-trusts bridge, §15 WHO block) — the audience-analysis sections carried old/limbic/new only. A human caught the gap by reading the report; no method or verifier would have.
- **Constraints and exclusions:** The interim consumer-run amendment to the tamdoma report (additive, labeled, six deliverables, at the open report-review gate) is out of scope. This issue is the framework contract only. The old→limbic→new ordering law is not changed.
- **Decision trigger:** Operator directed the run-local amendment and this seed on 2026-07-07 after asking "where is the social brain in all of this (WHO)?" at the report-review gate.

## Scope

Close the render-to-analysis parity gap at the doctrine level and let it propagate to every surface that tags, mines, resolves, renders, or verifies brain-layer material.

**Analysis-side (tag + mine):**
- `persuasion-doctrine/resonance-model.md` — the `old | limbic | new` tag vocabulary (lines 44, 52); add `social` as the fourth gate.
- `audience-concept-substrate/audience-concept-substrate.md` — pillar 3 Psychology (line 45), ledger 7g Trust/objection (line 69, 180), the harvest map (§6), the pipeline tag step (§3 step 3).
- `r0-intel-method/input-distillation.md` — psychology input (line 20), trust-ledger input (line 33), the old→limbic→new ordering line (line 59).
- `r0-intel-method/recon.md` — brain-layer axis (lines 41, 52, 60, 73).
- `r0-intel-method/harvest-to-saturation.md` — SERP-winner brain-layer tag (line 43).
- `r0-intel-method/voc-mining.md` — the source-selection table (lines 21–28) and "What to extract" (lines 30–37): name social-trust vocabulary as an explicit mining target. **(The real VOC mining playbook; the seed pointed at harvest-to-saturation.md.)**
- `r0-intel-method/keyword-opportunity.md` — intent→brain-layer table (lines 34–41). **(Additional call-site not in the seed's list; gets a `social` row per the locked full-peer decision.)**

**Render-spec side:**
- `report-structure.md` §3 "Old + limbic" (line 20) → add the audience-side WHO layer; §4 persona "old-brain fear" column (line 21) → add the personal-trust face of each fear.

**Bridge documentation:**
- `journey-strategy-methodology.md` canonical-terms table (lines 64–65) — declares the three-layer law and the four-brain page model distinct with no parity requirement; add the four-gate→four-layer parity contract.

**Verification (locked in scope — executable-in-skill + thin deterministic):**
- The `report-coverage` scope of the `test-verify` skill. `build-report.md` line 45 hands the report to `test-verify scope=report-coverage`. The `test-verify` skill already pairs a prompt-native `subroutines/verify/<scope>-coverage.md` with a deterministic `scripts/verify-*-fixtures.ts` runner over `kit/fixtures/<scope>/{pass,fail}/case.json`. The verifier work **reuses that existing pattern** — a `report-coverage` subroutine that demands the §3/§4 social layer, plus one thin fail-fixture (§11/§15 render WHO, §3/§4 omit social) and one pass-fixture. No new verification infrastructure.

**Live consuming skill (locked in scope — full closure):**
- `.claude/skills/test-audit-journey-strategy/subroutines/` — `r0/synthesize-substrate.md`, `r0/sweep-signals.md`, `r0/recon-category.md`, `r0/extract-keywords.md`, `report/build-report.md`, `phases/build-identity.md` operationalize the doctrine; they are the executor that reproduces the WHO gap unless updated. In scope.

## Non-Goals

- No change to `three-brain-blueprint.md` — the four-brain render model is correct as-is.
- No re-ordering of the old→limbic→new law; `social` is the render-fourth trust gate, not a fourth ordering stage.
- No change to the brain-mapping honesty posture (heuristic, not validated localisation).
- Excluded: the tamdoma-website consumer run's interim amendment (already applied); blueprint phase-list or checkpoint-structure changes; OCEAN scoring; FCB / diffusion lenses.
- No retroactive invalidation of existing runs' deliverables.

## Deliverables

1. `resonance-model.md` carries a defined `social` brain-layer tag, positioned render-fourth, ordering-law text unchanged.
2. `audience-concept-substrate.md` pillar 3 carries a personal-trust layer; ledger 7g distinguishes old-brain safety objections from WHO-shaped objections; the harvest map + pipeline tag step carry `social`.
3. The R0 tagging call-sites (`input-distillation.md`, `recon.md`, `harvest-to-saturation.md`) accept the `social` tag.
4. `voc-mining.md` names social-trust vocabulary as an explicit mining target.
5. `report-structure.md` §3/§4 demand the audience-side WHO layer; §11/§15 consume it unchanged.
6. `journey-strategy-methodology.md` documents the four-gate→four-layer parity contract.
7. The `test-verify` `report-coverage` scope fails on a missing §3/§4 social layer — a prompt-native subroutine plus one thin deterministic fail-fixture, reusing the existing `test-verify` fixture pattern.
8. The `test-audit-journey-strategy` subroutines that mine/resolve/render/verify inherit the fourth layer (full closure — locked in scope).
9. `keyword-opportunity.md`'s intent→brain-layer table carries a `social` row (full-peer — locked).

## Inputs Reviewed

- Seed report: `issues/open/social-brain-analysis-parity.md` (imported 2026-07-07).
- Grounding anchors listed below, all re-resolved against live surfaces this pass.

## Findings

- **Every seed claim about the doctrine files is confirmed live.** `resonance-model.md` tag list is `old | limbic | new` with no `social`. `audience-concept-substrate.md` pillar 3 and ledger 7g are old-brain-anchored. `report-structure.md` §3 = "Old + limbic", §4 = "old-brain fear" column, §11/§15 render the social/WHO gate. `journey-strategy-methodology.md` declares the two models distinct with no parity clause.
- **The seed's VOC-mining pointer is imprecise.** It listed `harvest-to-saturation.md` for the VOC mining source table, but the real mining playbook is `r0-intel-method/voc-mining.md` (source-selection table + "What to extract"). That is where social-trust vocabulary targets belong.
- **A call-site the seed missed:** `r0-intel-method/keyword-opportunity.md` also carries an intent→brain-layer table (`old | limbic | new`). It is a fourth tagging call-site.
- **The verifier is prompt-native, not a runnable lint.** `report-coverage` lives as the `test-audit-journey-strategy` skill's report-verify subroutine + reference-pack handoffs (`.../reference-7r-audit/handoffs/*report-verify.json`, `verification/promotion-diagnostics.md`), not as a standalone TypeScript check. "A verification fails a report" therefore means tightening a skill/spec text, not editing a lint script.
- **There is a live consuming skill.** `.claude/skills/test-audit-journey-strategy/` operationalizes the whole doctrine via subroutines. The `_shared/libraries/` docs are knowledge; this skill is the executor. A doctrine-only fix leaves the executor unchanged unless the subroutines are updated too — locked into scope (full closure).
- **The verifier reuse anchor exists.** `test-verify` already pairs prompt-native `subroutines/verify/<scope>-coverage.md` checks with deterministic `scripts/verify-*-fixtures.ts` runners over `kit/fixtures/<scope>/{pass,fail}/case.json`. The operator's "executable + thin deterministic, don't overcomplicate" maps exactly onto this pattern — the verifier work extends it, it does not build parallel infra. The skill's own `scripts/` dir is currently just a `.gitkeep`, so any deterministic guard lives under `test-verify`, not under `test-audit-journey-strategy`.

## Decision Framing

All planning forks resolved by the 2026-07-07 grill; recorded here as settled (not re-opened):

1. **Propagation frontier — SETTLED: full closure.** The fix spans the `_shared/libraries/` doctrine docs, the report/bridge specs, the `test-verify` `report-coverage` verifier, AND the `test-audit-journey-strategy` subroutines that mine/resolve/render/verify. Rationale: a doctrine-only fix leaves the executor blind, reproducing the exact WHO gap the issue exists to close.
2. **Tag peer-status — SETTLED: full peer everywhere.** `social` is added to every surface listing `old | limbic | new`, including the `keyword-opportunity.md` intent→brain-layer table, for uniform vocabulary.
3. **Verifier bar — SETTLED: executable-in-skill + thin deterministic.** The `report-coverage` verification actually fails a report whose §3/§4 omit the social layer while §11/§15 render WHO, backed by a thin deterministic fixture reusing the existing `test-verify` pattern. Explicit operator guidance: do not overcomplicate.
4. **Re-classification obligation — SETTLED: instruct re-classification.** The method tells the analyst to re-file mis-filed personal-trust content (account-layer / faceless-vendor fears) into the social layer, not just add fresh rows.
5. **VOC-availability gate — SETTLED (carried from seed).** The layer's *existence* is not gated on VOC (founder-hypothesis / analyst-inference / `VOC-verify` labels); only its *hardening* gates on captured customer voice.

## Detailed Checklist

### Workstream A — Tag vocabulary (owner doc)
- [ ] `resonance-model.md`: add `social` to the tagging rubric (line 44) and the recon brain-layer list mirror; define it as the fourth gate (Personal Trust / WHO, social brain mPFC/TPJ), render-fourth per §11.
- [ ] Add explicit text: ordering law `old → limbic → new` is unchanged; `social` is a trust *gate*, not an ordering stage.
- [ ] Preserve the "surface old + limbic as primary fuel" guidance; state where `social` sits in surfacing priority.

### Workstream B — Substrate method
- [ ] Pillar 3 Psychology (line 45): add the personal-trust layer (social-trust fears, checking behavior, faces/names expectations) alongside old-brain fears / limbic aspirations / neocortex criteria.
- [ ] Ledger 7g (lines 69, 180): distinguish old-brain safety objections from personal-trust (WHO-shaped) objections; add the social-trust row kind to the harvest map (line 180).
- [ ] Pipeline §3 step 3 (line 118) and corpus schema §9 `brain-layer` tag (line 221): admit `social`.
- [ ] Harvest map §6 Psychology row (line 169) + a trust-ledger social signal: name social-trust signal + method.

### Workstream C — R0 tagging call-sites
- [ ] `input-distillation.md`: psychology input (line 20), trust-ledger (line 33), ordering line (line 59) — admit `social`, preserve ordering law.
- [ ] `recon.md`: brain-layer axis (lines 41, 52, 60, 73) — admit `social`.
- [ ] `harvest-to-saturation.md`: SERP-winner brain-layer tag (line 43) — admit `social`.
- [ ] `keyword-opportunity.md` (lines 34–41): add a `social` row to the intent→brain-layer table (full-peer, locked). Name the intent shape it maps to (brand+founder-name / "who runs X" / reputation-check queries).

### Workstream D — VOC mining targets
- [ ] `voc-mining.md`: add social-trust vocabulary to the source-selection table and "What to extract" (who-will-work-on-my-account phrasing, founder-checking, account-layer complaints, faceless-vendor fear).

### Workstream E — Report spec
- [ ] `report-structure.md` §3 (line 20): "Old + limbic" → "Old + limbic + social where evidenced" with the WHO-layer row.
- [ ] §4 (line 21): persona spec gains the personal-trust face of each fear alongside the old-brain fear column.
- [ ] Confirm §11 (line 28) / §15 (line 32) consume unchanged.

### Workstream F — Bridge doc
- [ ] `journey-strategy-methodology.md` canonical-terms table (lines 64–65): add the parity contract — the four-brain page gates map onto analysis layers old/limbic/new/social; a render-demanded gate requires an analysis-side producer.

### Workstream G — Verifier (`test-verify` `report-coverage`, reuse existing pattern)
- [ ] Add/extend the prompt-native `report-coverage` verify subroutine under `test-verify/subroutines/verify/` to demand the §3/§4 audience-side social layer whenever §11/§15 render WHO content.
- [ ] Add one thin deterministic fail-fixture and one pass-fixture under `test-verify/kit/fixtures/report-coverage/` mirroring the existing `{pass,fail}/case.json` shape; wire into the existing `scripts/verify-*-fixtures.ts` runner style. Do not build new infra.
- [ ] Fail condition: §11/§15 render WHO/Personal-Trust content but §3/§4 carry no social-layer row.

### Workstream H — Consuming skill (full closure, locked in scope)
- [ ] `r0/synthesize-substrate.md` + `r0/sweep-signals.md`: mine and tag the personal-trust layer (fears, checking behavior, social-trust vocabulary) with `social`.
- [ ] `r0/recon-category.md` + `r0/extract-keywords.md`: accept the `social` brain-layer / intent tag.
- [ ] `report/build-report.md`: render the §3/§4 social layer and hand the coverage claim to `test-verify`.
- [ ] `phases/build-identity.md`: confirm the brand-side WHO answer (named-human presence, direct-expert line) now renders falsifiable against the audience-side layer.
- [ ] Confirm `SKILL.md` / `run-spine.md` need no structural change beyond the subroutines (no phase-list edit — non-goal).

### Cross-cutting
- [ ] Re-classification instruction (fork 4) written wherever the method describes tagging existing material.
- [ ] Honest evidence-strength labels (founder-hypothesis / analyst-inference / `VOC-verify`) usable for the social layer at zero-VOC.
- [ ] Deterministic banned-word lint still passes on all edited docs.

## Acceptance Criteria

- The brain-layer tag vocabulary includes `social`, defined once in the persuasion doctrine, ordering-law text unchanged.
- A substrate produced by the updated method carries a personal-trust layer in pillar 3 and WHO-shaped rows in the trust ledger, at honest evidence-strength labels, including for zero-VOC clients.
- The VOC mining method names social-trust vocabulary targets explicitly.
- `report-structure.md` §3/§4 demand the audience-side WHO layer; §11/§15 consume it unchanged.
- The `test-verify` `report-coverage` scope fails a report whose §3/§4 omit the social layer while §11/§15 render WHO content — proven by a thin deterministic fail-fixture and a passing pass-fixture reusing the existing `test-verify` fixture runner.
- The `test-audit-journey-strategy` subroutines mine, resolve, render, and hand off the fourth layer (full closure): a fresh run carries it without manual amendment.
- Every surface listing `old | limbic | new` — including `keyword-opportunity.md`'s intent table — admits `social`.
- The method instructs re-classification of mis-filed personal-trust content, not only addition.
- `journey-strategy-methodology.md` documents the four-gate→four-layer parity contract.
- Existing runs' deliverables are not retroactively invalidated; the tamdoma run's amended parts remain valid instances of the new shape.

## Done Means

Any future Journey Strategy run mines and carries personal-trust demand as its own labeled analysis layer, the report's audience sections render it, the bridge doc names the parity contract, and a report that renders WHO prescriptively but omits it from the audience analysis fails verification instead of passing silently.

## Grounding Anchors

- .claude/skills/_shared/libraries/persuasion-doctrine/resonance-model.md
- .claude/skills/_shared/libraries/persuasion-doctrine/three-brain-blueprint.md
- .claude/skills/_shared/libraries/persuasion-doctrine/relatability-model.md
- .claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md
- .claude/skills/_shared/libraries/report-structure.md
- .claude/skills/_shared/libraries/journey-strategy-methodology.md
- .claude/skills/_shared/libraries/r0-intel-method/recon.md
- .claude/skills/_shared/libraries/r0-intel-method/input-distillation.md
- .claude/skills/_shared/libraries/r0-intel-method/harvest-to-saturation.md
- .claude/skills/_shared/libraries/r0-intel-method/voc-mining.md
- .claude/skills/_shared/libraries/r0-intel-method/keyword-opportunity.md
- .claude/skills/test-audit-journey-strategy/subroutines/ (r0, report, phases, finalize)
- issues/config.yaml (grounding.index: .claude/docs/reference-index.md)

## Doc/Code Tensions

- `journey-strategy-methodology.md` (lines 64–65) declares the three-layer ordering law and the four-brain page model distinct in one table with no parity requirement — the omission the seed names as the broken contract. **(diverged: doc asserts distinctness, live render spec demands a gate the analysis layer never feeds.)**
- `report-structure.md` §11/§15 demand social-brain (Personal Trust / WHO) render content while §3 is "Old + limbic" and §4 carries only an "old-brain fear" column — render spec demands a gate its analysis sections never feed. **(confirmed against lines 20, 21, 28, 32.)**
- `resonance-model.md` tag list (`old | limbic | new`, lines 44/52) has no `social` member, so no mined record can legally carry the tag the WHO gate would consume. **(confirmed.)**
- **Seed imprecision:** seed listed `harvest-to-saturation.md` for the VOC mining source table; the real playbook is `voc-mining.md`. Corrected in scope. **(diverged from seed, not from doctrine.)**
- **Seed omission:** `keyword-opportunity.md` carries a fourth intent→brain-layer tagging table the seed did not list. Added to scope as fork 2.
- **Seed assumption vs live:** seed's verifier acceptance criterion implies a runnable `report-coverage` check; live surface is the `test-verify` skill, which pairs prompt-native `subroutines/verify/<scope>-coverage.md` checks with deterministic `scripts/verify-*-fixtures.ts` runners over `kit/fixtures/<scope>/{pass,fail}/case.json` for some existing scopes. Locked resolution (fork 3): add the missing `verify/report-coverage` route plus one thin deterministic fixture pair by reusing that pattern. **(confirmed the reusable pattern exists; diverged from the earlier assumption that the specific route already exists.)**

## Addendum Log

- 2026-07-07 — Imported from seed `issues/open/social-brain-analysis-parity.md`; planning grill pass requested by operator.
- 2026-07-07 — Grill round 1 (4 questions, scope+acceptance): locked full-closure propagation, full-peer tag status, executable+thin-deterministic verifier, and instruct-re-classification. Forks folded into scope/deliverables/checklist/acceptance.
- 2026-07-07 — Migrated intact from standalone `issues/open/social-brain-analysis-parity/` into series `diffusion-curve-capability` as leaf `02s-social-brain-analysis-parity`; standalone issue root retired; no content changed beyond this note, the series locator lines, and this log entry.
- 2026-07-08 - Codex independent planning pass corrected the verifier grounding: the `test-verify` fixture pattern exists, but `verify/report-coverage` is not currently advertised.
