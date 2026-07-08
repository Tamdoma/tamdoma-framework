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

> **Migration note (2026-07-07):** This issue was created as the standalone `issues/open/social-brain-analysis-parity/` (P-draft, seeded from `issues/open/social-brain-analysis-parity.md`, grilled the same day). It was migrated intact into the `diffusion-curve-capability` series as leaf `02s-social-brain-analysis-parity`. Series context it inherits: leaf 01 lands first (shared surfaces: `report-structure.md`, `recon.md`, the `report-coverage` verifier scope), and the series' capability leaf (04s-diffusion-curve) depends on this leaf's four-layer analysis vocabulary.

## User Intent Snapshot

- **Requested change:** Give the four-brain page model's social brain (Personal Trust / WHO gate) an audience-side analysis counterpart, so substrate mining, persona resolution, and the report psychology sections capture personal-trust *demand* instead of the WHO gate being fed brand-side supply only.
- **Outcome sought:** Every Journey Strategy run analyzes who the buyer trusts as people — account-layer distrust, faceless-vendor fear, founder-checking behavior, social-trust vocabulary — at honest evidence strength, and the report's audience sections render that layer wherever the render model demands a WHO answer.
- **Why this matters now:** A live `journey-strategy-audit` self-audit shipped sixteen parts plus the client report, passed coverage verification, and reached the manual report-review gate with the social brain rendered only in the prescriptive sections (§11 four-trusts bridge, §15 WHO block) — the audience-analysis sections carried old/limbic/new only. A human caught the gap by reading the report; no method or verifier would have.
- **Constraints and exclusions:** The interim consumer-run amendment to the tamdoma report (additive, labeled, six deliverables, at the open report-review gate) is out of scope. This issue is the framework contract only. The old→limbic→new ordering law is not changed.
- **Decision trigger:** Operator directed the run-local amendment and this seed on 2026-07-07 after asking "where is the social brain in all of this (WHO)?" at the report-review gate.

## Scope

Close the render-to-analysis parity gap at the doctrine level and let it propagate to every surface that tags, mines, resolves, renders, or verifies brain-layer material.

**Analysis-side (tag + mine):**
- `persuasion-doctrine/resonance-model.md` — the `old | limbic | new` tag vocabulary (lines 44, 52); add `social` as the fourth gate, defined **once** here as the tag owner.
- `audience-concept-substrate/audience-concept-substrate.md` — pillar 3 Psychology (line 45), ledger 7g Trust/objection (line 69, 180), the harvest map (§6), the pipeline tag step (§3 step 3), the corpus `brain-layer` schema (§9). Each surface *references* the owner definition; none re-defines the layer.
- `r0-intel-method/input-distillation.md` — psychology input (line 20), trust-ledger input (line 33), the old→limbic→new ordering line (line 59).
- `r0-intel-method/recon.md` — brain-layer axis (lines 41, 52, 60, 73).
- `r0-intel-method/harvest-to-saturation.md` — SERP-winner brain-layer tag (line 43).
- `r0-intel-method/voc-mining.md` — the source-selection table (lines 21–28) and "What to extract" (lines 30–37): name social-trust vocabulary as an explicit mining target. **(The real VOC mining playbook; the seed pointed at harvest-to-saturation.md.)**
- `r0-intel-method/keyword-opportunity.md` — intent→brain-layer table (lines 34–39). **(Additional call-site not in the seed's list; gets a `social` entry on the Navigational intent band per the locked full-peer decision.)**

**Render-spec side:**
- `report-structure.md` §3 "Old + limbic" (line 20) → add the audience-side WHO layer; §4 persona "old-brain fear" column (line 21) → add the personal-trust face of each fear.

**Bridge documentation:**
- `journey-strategy-methodology.md` canonical-terms table (lines 64–65) — declares the three-layer law and the four-brain page model distinct with no parity requirement; add the four-gate→four-layer parity contract.

**Verification (locked in scope — executable-in-skill + thin deterministic; register-then-populate):**
- The `report-coverage` scope of the `test-verify` skill. `build-report.md` hands the report toward `test-verify` with `scope=report-coverage`, but `test-verify` **does not currently advertise** a `verify/report-coverage` route or a `report-coverage` fixture family (only `invariant-adherence` and `proper-noun-consistency` exist). The `test-verify` skill pairs a prompt-native `subroutines/verify/<scope>-coverage.md` with a deterministic `scripts/verify-*-fixtures.ts` runner over `kit/fixtures/<scope>/{pass,fail}/case.json`. The verifier work therefore **registers the missing route and then populates it** by reusing that existing pattern — four artifacts, no new infrastructure.

**Live consuming skill (locked in scope — full closure):**
- `.claude/skills/test-audit-journey-strategy/subroutines/` — `r0/synthesize-substrate.md`, `r0/sweep-signals.md`, `r0/recon-category.md`, `r0/extract-keywords.md`, `report/build-report.md`, `phases/build-identity.md` operationalize the doctrine; they are the executor that reproduces the WHO gap unless updated. In scope.

## Non-Goals

- No change to `three-brain-blueprint.md` — the four-brain render model is correct as-is.
- No re-ordering of the old→limbic→new law; `social` is the render-fourth trust gate, not a fourth ordering stage.
- No change to the brain-mapping honesty posture (heuristic, not validated localisation).
- Excluded: the tamdoma-website consumer run's interim amendment (already applied); blueprint phase-list or checkpoint-structure changes; OCEAN scoring; FCB / diffusion lenses.
- No retroactive invalidation of existing runs' deliverables.
- No new verification infrastructure — reuse the `test-verify` subroutine + fixture + runner pattern; no rich coverage engine.

## Deliverables

1. `resonance-model.md` carries a defined `social` brain-layer tag, positioned render-fourth, ordering-law text unchanged, defined **once** as the sole owner. The definition uses a collision-proof name (`social brain / Personal Trust / WHO`).
2. `audience-concept-substrate.md` pillar 3 carries a personal-trust layer; ledger 7g distinguishes old-brain safety objections from WHO-shaped objections; the harvest map + pipeline tag step + corpus `brain-layer` schema carry `social`; every mention references the owner, none re-defines it.
3. The R0 tagging call-sites (`input-distillation.md`, `recon.md`, `harvest-to-saturation.md`) accept the `social` tag.
4. `voc-mining.md` names social-trust vocabulary as an explicit mining target.
5. `report-structure.md` §3/§4 demand the audience-side WHO layer; §11/§15 consume it unchanged.
6. `journey-strategy-methodology.md` documents the four-gate→four-layer parity contract.
7. The `test-verify` `report-coverage` scope is **registered and populated** — a `SKILL.md` table row, a `subroutines/verify/report-coverage.md`, a `kit/fixtures/report-coverage/{pass,fail}/case.json` pair, and a `scripts/verify-report-coverage-fixtures.ts` runner — that fails on a missing §3/§4 social layer, reusing the existing fixture pattern.
8. The `test-audit-journey-strategy` subroutines that mine/resolve/render/verify inherit the fourth layer (full closure — locked in scope).
9. `keyword-opportunity.md`'s intent→brain-layer table carries a `social` entry on the Navigational intent band (full-peer — locked; narrow-band named).

## Inputs Reviewed

- Seed report: `issues/open/social-brain-analysis-parity.md` (imported 2026-07-07).
- Both planning consultant positions plus both rebuttal addendums, and the operator-requested rebuttal-of-rebuttal (round 2).
- Grounding anchors listed below, all re-resolved against live surfaces across the planning passes.

## Findings

- **Every seed claim about the doctrine files is confirmed live.** `resonance-model.md` tag list is `old | limbic | new` with no `social`. `audience-concept-substrate.md` pillar 3 and ledger 7g are old-brain-anchored. `report-structure.md` §3 = "Old + limbic", §4 = "old-brain fear" column, §11/§15 render the social/WHO gate. `journey-strategy-methodology.md` declares the two models distinct with no parity clause.
- **The seed's VOC-mining pointer is imprecise.** It listed `harvest-to-saturation.md` for the VOC mining source table, but the real mining playbook is `r0-intel-method/voc-mining.md`. That is where social-trust vocabulary targets belong.
- **A call-site the seed missed:** `r0-intel-method/keyword-opportunity.md` also carries an intent→brain-layer table (`old | limbic | new`). It is a fourth tagging call-site. Its table has four intent rows — Informational, Commercial, Transactional, and **Navigational** ("brand / competitor names") whose brain-layer cell is currently empty. The `social` layer's natural home is that Navigational band (founder-name / "who runs X" / reputation-check queries), not a peer-frequency intent class.
- **The verifier route is not advertised.** `test-verify/SKILL.md`'s verify-scope table lists twelve `verify/*` scopes and `report-coverage` is not among them; there is no `subroutines/verify/report-coverage.md` and no `kit/fixtures/report-coverage/` family — only `invariant-adherence/` and `proper-noun-consistency/` fixture families exist. The report builder nonetheless hands off `scope=report-coverage`. So the verifier work is register-then-populate (four artifacts), reusing the live `proper-noun-consistency` triplet as the shape.
- **There is a live consuming skill.** `.claude/skills/test-audit-journey-strategy/` operationalizes the whole doctrine via subroutines. The `_shared/libraries/` docs are knowledge; this skill is the executor, and several subroutines restate tagging instructions inline rather than deferring to the libraries. A doctrine-only fix leaves the executor blind unless the subroutines are updated too — locked into scope (full closure).
- **`social` is an overloaded word in these docs.** It already carries two live senses: a channel/data-source sense ("paid social", "organic social", "social/forum scrape", the "Social (IG/FB/TikTok)" source row) and a Christensen-JTBD job-type sense ("functional + emotional + social jobs"). A bare `social` brain-layer tag lands adjacent to both in the same documents it is added to, so the owner definition and every call-site tag must use a qualified form (`social brain / Personal Trust / WHO`) wherever the bare word would ambiguate.

## Judge Synthesis

Both consultants scanned the same live surfaces and arrived at the **same plan**: make `social` a first-class analysis layer across the whole tag → mine → resolve → render → verify chain, executed owner-first (define once in `resonance-model.md`, reference everywhere else), with the ordering law preserved and the verifier as the anti-regression keystone. Codex's rebuttal states plainly that "no additional user decision is needed … the remaining differences are implementation constraints, not competing plans," and the operator-requested rebuttal-of-rebuttal confirmed full convergence with no fork. There is therefore nothing to escalate; synthesis records the settled decision and folds in the three refinements the two rebuttal rounds produced.

The three refinements the rebuttal rounds added to the grill-settled brief:

1. **Verifier is register-then-populate, not "extend."** Both consultants independently confirmed the `report-coverage` route is unadvertised. The brief now names four concrete artifacts (SKILL.md row, subroutine, fixture pair, runner) so the fixtures cannot land as an unreachable scope.
2. **Disambiguation is an acceptance criterion, not a footnote.** Because `social` is doubly overloaded (channel + JTBD), the owner definition and every call-site must qualify the term. No edited surface may leave `social` readable as the JTBD job-type or the media channel where it means the trust gate.
3. **The keyword `social` row names its Navigational band.** Full-peer vocabulary status (locked) does not mean full-frequency intent: the `social` entry belongs on the Navigational intent band and must say so, or branded/transactional search gets mis-tagged and the layer's apparent evidence inflates.

The owner-first sequencing (Claude) and the vocabulary-contract framing (Codex) are the same idea in two vocabularies; the merged execution order below uses owner-first because it makes the DRY invariant checkable at each downstream edit.

## Decision

Proceed with the full-closure, owner-first cascade as the single execution plan, populated with the three rebuttal-round refinements. No user decision is outstanding. Phase is awaiting operator approval to advance to implementation planning.

Settled forks (from the 2026-07-07 grill; not re-opened):

1. **Propagation frontier — full closure.** Doctrine docs + report/bridge specs + `test-verify` `report-coverage` verifier + `test-audit-journey-strategy` subroutines.
2. **Tag peer-status — full peer everywhere,** including the `keyword-opportunity.md` table; the keyword entry is placed on the Navigational band and named as such.
3. **Verifier bar — executable-in-skill + thin deterministic,** now explicitly register-then-populate; do not overcomplicate.
4. **Re-classification obligation — instruct re-classification** of mis-filed personal-trust content, not only addition of fresh rows.
5. **VOC-availability gate — layer existence is not gated on VOC;** only its hardening gates on captured customer voice.

## Detailed Checklist

### Workstream A — Tag vocabulary (owner doc)
- [ ] `resonance-model.md`: add `social` to the tagging rubric (line 44) and the recon brain-layer list mirror; define it **once** as the fourth gate — `social brain / Personal Trust / WHO`, social brain mPFC/TPJ, render-fourth per §11.
- [ ] Add explicit text: ordering law `old → limbic → new` is unchanged; `social` is a trust *gate*, not an ordering stage.
- [ ] Preserve the "surface old + limbic as primary fuel" guidance; state where `social` sits in surfacing priority (captured whenever WHO-shaped evidence exists; does not displace old+limbic as primary fuel).

### Workstream B — Substrate method (reference the owner; never re-define)
- [ ] Pillar 3 Psychology (line 45): add the personal-trust layer (social-trust fears, checking behavior, faces/names expectations) alongside old-brain fears / limbic aspirations / neocortex criteria.
- [ ] Ledger 7g (lines 69, 180): distinguish old-brain safety objections from personal-trust (WHO-shaped) objections; add the social-trust row kind to the harvest map (line 180).
- [ ] Pipeline §3 step 3 (line 118) and corpus schema §9 `brain-layer` tag (line 221): admit `social`.
- [ ] Harvest map §6 Psychology row (line 169) + a trust-ledger social signal: name social-trust signal + method.
- [ ] Every `social` mention here references the `resonance-model.md` owner definition and uses the qualified name where the bare word would collide with the channel or JTBD sense.

### Workstream C — R0 tagging call-sites
- [ ] `input-distillation.md`: psychology input (line 20), trust-ledger (line 33), ordering line (line 59) — admit `social`, preserve ordering law, qualify the term against the JTBD `social` job usage on line 21.
- [ ] `recon.md`: brain-layer axis (lines 41, 52, 60, 73) — admit `social`.
- [ ] `harvest-to-saturation.md`: SERP-winner brain-layer tag (line 43) — admit `social`.
- [ ] `keyword-opportunity.md` (lines 34–39): add the `social` entry on the **Navigational** intent band (brand + founder-name / "who runs X" / reputation-check queries), filling the currently empty Navigational brain-layer cell; name the narrow band so it is not mistaken for a common intent class.

### Workstream D — VOC mining targets
- [ ] `voc-mining.md`: add social-trust vocabulary to the source-selection table and "What to extract" (who-will-work-on-my-account phrasing, founder-checking, account-layer complaints, faceless-vendor fear).

### Workstream E — Report spec
- [ ] `report-structure.md` §3 (line 20): "Old + limbic" → "Old + limbic + social where evidenced" with the WHO-layer row.
- [ ] §4 (line 21): persona spec gains the personal-trust face of each fear alongside the old-brain fear column.
- [ ] Confirm §11 (line 28) / §15 (line 32) consume unchanged.

### Workstream F — Bridge doc
- [ ] `journey-strategy-methodology.md` canonical-terms table (lines 64–65): add the parity contract — the four-brain page gates map onto analysis layers old/limbic/new/social; a render-demanded gate requires an analysis-side producer + a verifier. Keep ownership with the existing doctrine/report files; do not move it into the spine.

### Workstream G — Verifier (`test-verify` `report-coverage`, register-then-populate)
- [ ] **Register:** add a `verify/report-coverage` row to `test-verify/SKILL.md`'s verify-scope table.
- [ ] **Subroutine:** add `subroutines/verify/report-coverage.md` demanding the §3/§4 audience-side social layer whenever §11/§15 render WHO content.
- [ ] **Fixtures:** add one thin fail-fixture and one pass-fixture under `kit/fixtures/report-coverage/{fail,pass}/case.json`, mirroring the existing `proper-noun-consistency` fixture shape.
- [ ] **Runner:** add `scripts/verify-report-coverage-fixtures.ts` following the `verify-proper-noun-consistency-fixtures.ts` style. Do not build new infra.
- [ ] Fail condition: §11/§15 render WHO/Personal-Trust content but §3/§4 carry no social-layer row.

### Workstream H — Consuming skill (full closure, locked in scope)
- [ ] `r0/synthesize-substrate.md` + `r0/sweep-signals.md`: mine and tag the personal-trust layer (fears, checking behavior, social-trust vocabulary) with `social`.
- [ ] `r0/recon-category.md` + `r0/extract-keywords.md`: accept the `social` brain-layer / intent tag.
- [ ] `report/build-report.md`: render the §3/§4 social layer and hand the coverage claim to `test-verify` `scope=report-coverage`.
- [ ] `phases/build-identity.md`: confirm the brand-side WHO answer (named-human presence, direct-expert line) now renders falsifiable against the audience-side layer.
- [ ] Confirm `SKILL.md` / `run-spine.md` need no structural change beyond the subroutines (no phase-list edit — non-goal).

### Cross-cutting
- [ ] Re-classification instruction (fork 4) written wherever the method describes tagging existing material.
- [ ] Honest evidence-strength labels (founder-hypothesis / analyst-inference / `VOC-verify`) usable for the social layer at zero-VOC; gate hardening on VOC, never existence.
- [ ] Every non-owner `social` reference links to the owner definition; confirm no second definition of `social` exists anywhere but `resonance-model.md`.
- [ ] Qualified naming (`social brain / Personal Trust / WHO`) used wherever the bare word collides with the channel or JTBD sense.
- [ ] Deterministic banned-word lint still passes on all edited docs.

## Acceptance Criteria

- The brain-layer tag vocabulary includes `social`, defined **once** in the persuasion doctrine, ordering-law text unchanged.
- No edited surface leaves `social` readable as the JTBD job-type or the media channel where it means the trust gate — the qualified `social brain / Personal Trust / WHO` name is used wherever the bare word would ambiguate.
- A substrate produced by the updated method carries a personal-trust layer in pillar 3 and WHO-shaped rows in the trust ledger, at honest evidence-strength labels, including for zero-VOC clients.
- The VOC mining method names social-trust vocabulary targets explicitly.
- `report-structure.md` §3/§4 demand the audience-side WHO layer; §11/§15 consume it unchanged.
- The `test-verify` `report-coverage` scope is registered (a `SKILL.md` table row plus subroutine) and fails a report whose §3/§4 omit the social layer while §11/§15 render WHO content — proven by a thin deterministic fail-fixture and a passing pass-fixture on a `verify-report-coverage-fixtures.ts` runner reusing the existing pattern.
- The `test-audit-journey-strategy` subroutines mine, resolve, render, and hand off the fourth layer (full closure): a fresh run carries it without manual amendment.
- Every surface listing `old | limbic | new` — including `keyword-opportunity.md`'s intent table — admits `social`; the keyword entry sits on the Navigational band and names that narrow intent band.
- The method instructs re-classification of mis-filed personal-trust content, not only addition.
- `journey-strategy-methodology.md` documents the four-gate→four-layer parity contract.
- Existing runs' deliverables are not retroactively invalidated; the tamdoma run's amended parts remain valid instances of the new shape.

## Done Means

Any future Journey Strategy run mines and carries personal-trust demand as its own labeled analysis layer, the report's audience sections render it, the bridge doc names the parity contract, and a report that renders WHO prescriptively but omits it from the audience analysis fails verification instead of passing silently.

## Grounding Anchors

- .claude/skills/_shared/libraries/persuasion-doctrine/resonance-model.md — tag-owner surface; `old | limbic | new` vocabulary the `social` gate joins.
- .claude/skills/_shared/libraries/persuasion-doctrine/three-brain-blueprint.md — four-brain render model (out of scope; confirms render-fourth position).
- .claude/skills/_shared/libraries/persuasion-doctrine/relatability-model.md — sibling doctrine doc for ownership-seam pattern.
- .claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md — substrate pillar 3 / ledger 7g / corpus schema; also carries the channel and JTBD `social` senses.
- .claude/skills/_shared/libraries/report-structure.md — §3/§4 producers, §11/§15 consumers.
- .claude/skills/_shared/libraries/journey-strategy-methodology.md — ownership-seam law and the parity-contract target.
- .claude/skills/_shared/libraries/r0-intel-method/recon.md — brain-layer axis call-site.
- .claude/skills/_shared/libraries/r0-intel-method/input-distillation.md — psychology / trust-ledger inputs; JTBD `social` job usage.
- .claude/skills/_shared/libraries/r0-intel-method/harvest-to-saturation.md — SERP-winner brain-layer tag call-site.
- .claude/skills/_shared/libraries/r0-intel-method/voc-mining.md — the real VOC mining playbook.
- .claude/skills/_shared/libraries/r0-intel-method/keyword-opportunity.md — intent→brain-layer table with the empty Navigational cell.
- .claude/skills/test-audit-journey-strategy/subroutines/ (r0, report, phases, finalize) — the live executor.
- .claude/skills/test-verify/SKILL.md — verify-scope table; `report-coverage` absent.
- .claude/skills/test-verify/subroutines/verify/proper-noun-consistency.md, .claude/skills/test-verify/scripts/verify-proper-noun-consistency-fixtures.ts — the reuse triplet the verifier work mirrors.
- issues/config.yaml (grounding.index: .claude/docs/reference-index.md)

## Doc/Code Tensions

- `journey-strategy-methodology.md` (lines 64–65) declares the three-layer ordering law and the four-brain page model distinct in one table with no parity requirement — the omission the seed names as the broken contract. **(diverged: doc asserts distinctness, live render spec demands a gate the analysis layer never feeds.)**
- `report-structure.md` §11/§15 demand social-brain (Personal Trust / WHO) render content while §3 is "Old + limbic" and §4 carries only an "old-brain fear" column — render spec demands a gate its analysis sections never feed. **(confirmed against lines 20, 21, 28, 32.)**
- `resonance-model.md` tag list (`old | limbic | new`, lines 44/52) has no `social` member, so no mined record can legally carry the tag the WHO gate would consume. **(confirmed.)**
- **Seed imprecision:** seed listed `harvest-to-saturation.md` for the VOC mining source table; the real playbook is `voc-mining.md`. Corrected in scope. **(diverged from seed, not from doctrine.)**
- **Seed omission:** `keyword-opportunity.md` carries a fourth intent→brain-layer tagging table the seed did not list. Added to scope. Its "Intent → brain layer" table (lines 34–39) has a Navigational row ("brand / competitor names") with an empty brain-layer cell — the natural home of the `social` entry. **(confirmed live during the rebuttal-of-rebuttal pass.)**
- **Verifier route absent:** `test-verify/SKILL.md`'s verify-scope table lists twelve `verify/*` scopes and omits `report-coverage`; no `subroutines/verify/report-coverage.md` and no `kit/fixtures/report-coverage/` family exist, while `build-report.md` hands off `scope=report-coverage`. Locked resolution: register the route, then populate it (SKILL.md row + subroutine + fixture pair + runner) reusing the `proper-noun-consistency` pattern. **(confirmed the reusable pattern exists; diverged from the earlier assumption the route already exists.)**
- **Vocabulary collision:** `social` is used in two live senses in the target docs — a channel/data-source sense and a Christensen-JTBD job-type sense (`audience-concept-substrate.md` lines 46, 183, 254; `input-distillation.md` line 21). The new brain-layer tag must be qualified (`social brain / Personal Trust / WHO`) to avoid conflation. **(confirmed; resolved into an acceptance criterion.)**

## Addendum Log

- 2026-07-07 — Imported from seed `issues/open/social-brain-analysis-parity.md`; planning grill pass requested by operator.
- 2026-07-07 — Grill round 1 (4 questions, scope+acceptance): locked full-closure propagation, full-peer tag status, executable+thin-deterministic verifier, and instruct-re-classification. Forks folded into scope/deliverables/checklist/acceptance.
- 2026-07-07 — Migrated intact from standalone `issues/open/social-brain-analysis-parity/` into series `diffusion-curve-capability` as leaf `02s-social-brain-analysis-parity`; standalone issue root retired.
- 2026-07-08 — Codex independent planning pass corrected the verifier grounding: the `test-verify` fixture pattern exists, but `verify/report-coverage` is not currently advertised.
- 2026-07-08 — Both rebuttal addendums plus an operator-requested rebuttal-of-rebuttal (round 2) completed; confirmed full convergence, no user fork.
- 2026-07-08 — Planning synthesis: merged both positions into this brief. Folded in register-then-populate verifier (four artifacts), disambiguation-as-acceptance-criterion, and the keyword Navigational-band guard. Advanced to awaiting-approval.
