# Seeded Issue

## User Intent Snapshot

- **Requested change:** Give the four-brain page model's social-brain (Personal Trust / WHO) gate an audience-side analysis counterpart, so substrate mining, persona resolution, and the report psychology sections capture personal-trust demand instead of the WHO gate being filled from brand-side supply only.
- **Outcome sought:** Every Journey Strategy run analyzes who the buyer trusts as people — account-layer distrust, faceless-vendor fear, founder-checking behavior, social-trust vocabulary — at honest evidence strength, and the report's audience sections render that layer wherever the render-side model demands a WHO answer.
- **Why this matters now:** A live Journey Strategy audit run (the tamdoma self-audit) shipped sixteen parts plus the client-facing report, passed coverage verification, and reached the manual report-review gate with the social brain rendered only in the prescriptive sections (§11 four-trusts bridge, §15 WHO block) — the audience psychology sections carried old/limbic/new only. The operator caught the gap by reading the report; no method or verifier would have.
- **Constraints and exclusions:** The interim consumer-run fix for the tamdoma report (an additive, labeled amendment across six deliverables at the open report-review gate) is explicitly out of scope; this seed covers only the framework contract. The old→limbic→new ordering law itself is not to be changed.
- **Decision trigger:** Operator directed the run-local amendment and this seed on 2026-07-07 after asking "where is the social brain in all of this (Who)?" at the report-review gate.

## Observed Symptom

In a full `journey-strategy-audit` run, the audience-analysis deliverables (substrate psychology pillar, trust/objection ledger, persona table, report §3/§4) tag every driver as old, limbic, or new brain. The social-brain layer that the six-part page blueprint demands an answer for ("who are you, as people?" — Personal Trust, mPFC/TPJ) never appears as an analysis category. The report's WHO content (§11 gate 4, §15 block 5) is filled entirely from brand-side supply — founder bios, the direct-to-expert line — with no audience-side evidence row it could be checked against. The `report-coverage` verifier passed the report, because it grades against the same three-layer section specs.

## Expected Behavior

Per the four-brain page model, personal trust is one of four brain systems every page must answer. An analysis pipeline that feeds that model should mine and carry personal-trust demand as its own labeled layer: which of the buyer's fears are social-trust-shaped (distrust of the unnamed account layer, faceless black-box delivery), what checking behavior the buyer runs on the humans behind a vendor, and what social-trust vocabulary the VOC pass must capture. The render-side WHO gate should then be answerable — and falsifiable — against that audience-side layer.

## Violated Intent

`persuasion-doctrine/three-brain-blueprint.md` defines the six-part four-brain page model with block 5 (WHO) mapped to the social brain and instructs per-region Say/Show communication. `report-structure.md` §11 renders the four-gate bridge (Relevance→Authority→Credibility→Personal-Trust across frontal/limbic/old/social) and §15 renders the six-part blueprint. But the analysis vocabulary those sections must be fed from is three-layer only: `persuasion-doctrine/resonance-model.md` defines brain-layer tags as `old | limbic | new`; `audience-concept-substrate/audience-concept-substrate.md` pillar 3 (psychology) captures old-brain fears, limbic aspirations, and neocortex criteria, and its trust/objection ledger (7g) is declared old-brain; `r0-intel-method/recon.md` and `input-distillation.md` tag mined material old/limbic/new; `report-structure.md` specifies §3 as "Old + limbic" and §4's persona columns carry an "old-brain fear" only. The WHO gate's input is demanded by the render model and produced by nothing.

## Why This Is Systemic

Two shared contracts fail, not one run:

1. **Render-to-analysis parity.** `journey-strategy-methodology.md` documents the two vocabularies side by side — "Brain layers: old / limbic / new" and "Four-brain page model: frontal · limbic · old brain · social brain (distinct from the three-layer ordering law)" — with no bridge and no requirement that the fourth system's input exist upstream. Every skill consuming the persuasion doctrine inherits the asymmetry: any future run of `test-audit-journey-strategy` (or any new skill built on the substrate method) reproduces a WHO gate filled brand-side only.
2. **Verification blindness.** The lossy-render verifier (`test-verify` scope `report-coverage`) grades the report against `report-structure.md` section specs, which themselves omit the social layer from §3/§4 — so a structurally missing analysis layer verifies as complete. The gap is only catchable by a human at the manual gate, which is exactly what happened.

## Broken Systemic Contract

A render-side persuasion model may only demand a gate whose input an analysis-side stage produces and a verification scope checks. If the page model has four brain systems, the substrate psychology model, the mined-material tag vocabulary, the persona spec, the report section specs, and the coverage verifier must carry all four — or the doctrine must explicitly document why one gate is brand-supply-only.

## Scope Of The Problem

- **Analysis-side:** `resonance-model.md` tag vocabulary; `audience-concept-substrate.md` pillar 3 (psychology) and ledger 7g (trust/objection); `r0-intel-method/recon.md`, `input-distillation.md`, `harvest-to-saturation.md` brain-layer tagging; the VOC mining source table (no social-trust vocabulary targets: who-will-work-on-my-account phrasing, founder-checking, account-layer complaints).
- **Render-spec side:** `report-structure.md` §3 ("Old + limbic") and §4 (persona "old-brain fear" column) — the sections that should carry the audience-side WHO layer that §11/§15 consume.
- **Bridge documentation:** `journey-strategy-methodology.md` vocabulary table (declares the two models distinct without a parity requirement).
- **Verification:** the `report-coverage` verify intent — coverage of a layer the section specs omit cannot fail.
- Not in scope as defects: `three-brain-blueprint.md` itself (the four-brain render model is correct) and the old→limbic→new ordering law (correct as an ordering law; the social brain enters as the fourth trust gate, not a re-ordering).

## Recommended Direction

Close the parity gap at the doctrine level and let it propagate:

1. **Extend the tag vocabulary.** Add `social` (personal trust — the WHO gate) to the brain-layer tags in `resonance-model.md`, explicitly documented as the fourth gate from the four-brain page model, positioned render-fourth per §11, with the old→limbic→new ordering law unchanged.
2. **Extend the substrate method.** `audience-concept-substrate.md` pillar 3 gains the personal-trust layer (social-trust fears, checking behavior, faces/names expectations); ledger 7g distinguishes old-brain safety objections from personal-trust (WHO-shaped) objections; the VOC mining playbook names social-trust vocabulary as an explicit mining target.
3. **Extend the report spec.** `report-structure.md` §3 becomes "Old + limbic + social where evidenced" with the WHO layer row; §4 persona spec gains the personal-trust face of each fear alongside the old-brain fear.
4. **Document the bridge.** `journey-strategy-methodology.md` vocabulary table states the parity contract: the four-brain page model's gates map onto analysis layers old/limbic/new/social.
5. **Close the verifier hole.** The `report-coverage` verification intent includes the social layer's presence in §3/§4 once the specs carry it.
6. Propagate mechanically to the tagging call-sites (`recon.md`, `input-distillation.md`, `harvest-to-saturation.md`) so mined material can carry the `social` tag.

Lessons from the consumer-run interim amendment that the framework fix should encode:

- With zero captured customer voice, the social layer is expressible honestly — founder-hypothesis / analyst-inference / `VOC-verify` labels — so the method must not gate the layer's existence on VOC availability; it gates the layer's *hardening* on it.
- Existing three-layer material often contains mis-filed social-brain content: in the live run, the "paying for neglect / account layer" fear sat as an old-brain row when its account-layer face is personal-trust-shaped. The method should instruct re-classification, not just addition.
- The brand-side answer already exists in the identity system (named-human presence token, direct expert line); the fix is audience-side demand capture, which makes that brand-side render falsifiable.

## Acceptance Criteria

- The brain-layer tag vocabulary includes `social`, defined once in the persuasion doctrine, with the ordering law's text unchanged as law.
- A substrate produced by the updated method carries a personal-trust layer in pillar 3 and WHO-shaped rows in the trust ledger, at honest evidence-strength labels, including for zero-VOC clients.
- The VOC mining method names social-trust vocabulary targets explicitly.
- `report-structure.md` §3/§4 specs demand the audience-side WHO layer; §11/§15 consume it unchanged.
- A `report-coverage` verification fails a report whose §3/§4 omit the social layer while §11/§15 render WHO content.
- `journey-strategy-methodology.md` documents the four-gate-to-four-layer parity contract.
- Existing runs' deliverables are not retroactively invalidated; the tamdoma run's amended parts remain valid instances of the new shape.

## Constraints And Exclusions

- The old→limbic→new ordering law is not re-ordered; the social brain is the fourth trust gate (render position per §11), not a fourth ordering stage.
- The brain mapping stays declared as a persuasion heuristic, not a validated localisation claim (existing honesty posture in both doctrine files).
- Excluded: the tamdoma-website consumer run's interim amendment (already applied additively at its report-review gate); any change to blueprint phase lists or checkpoint structure; OCEAN scoring; the FCB/diffusion lenses.

## Sanitized Evidence Summary

- A full journey-strategy-audit run produced sixteen audience/strategy parts and a 17-section client report; the report passed automated coverage verification with the social brain present only in the two prescriptive sections the spec assigns it (§11 four-trusts bridge, §15 WHO block) and absent from every audience-analysis surface.
- The operator detected the gap by reading the report at the manual commercial-close gate and asking where the social brain (WHO) was — demonstrating the verifier cannot catch a layer the section specs themselves omit.
- The interim amendment integrated the layer additively across six files in one pass, entirely at founder-hypothesis / analyst-inference / `VOC-verify` strength, with the deterministic banned-word lint passing — confirming the fix is a vocabulary-and-spec parity change, not a data or evidence problem.
- The run's strongest social-brain material already existed mis-filed: the account-layer/neglect fear (founder-hypothesis + 1 external surface) sat in an old-brain row; the anti-persona filtering and black-box distrust likewise carried unclassified personal-trust faces.

## Grounding Anchors

- .claude/skills/_shared/libraries/persuasion-doctrine/three-brain-blueprint.md
- .claude/skills/_shared/libraries/persuasion-doctrine/resonance-model.md
- .claude/skills/_shared/libraries/persuasion-doctrine/relatability-model.md
- .claude/skills/_shared/libraries/persuasion-doctrine/INDEX.md
- .claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md
- .claude/skills/_shared/libraries/report-structure.md
- .claude/skills/_shared/libraries/journey-strategy-methodology.md
- .claude/skills/_shared/libraries/journey-strategy-canon.md
- .claude/skills/_shared/libraries/r0-intel-method/recon.md
- .claude/skills/_shared/libraries/r0-intel-method/input-distillation.md
- .claude/skills/_shared/libraries/r0-intel-method/harvest-to-saturation.md

## Doc/Code Tensions

- `journey-strategy-methodology.md` documents the three-layer ordering law and the four-brain page model as distinct vocabularies in the same table, with no parity requirement between them — the omission this seed names as the broken contract.
- `report-structure.md` §11 and §15 demand social-brain (Personal Trust / WHO) render content while its own §3 is specified "Old + limbic" and §4 carries only an "old-brain fear" persona column — the render spec demands a gate its analysis sections never feed.
- `resonance-model.md` line-level tag list (`old | limbic | new`) has no `social` member, so no mined record anywhere in the pipeline can legally carry the tag the WHO gate would consume.
