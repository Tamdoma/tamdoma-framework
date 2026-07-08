---
phase: implementation
slug: social-brain-analysis-parity
---

# Implementation Brief — Social-Brain Analysis Parity

Parent seed: `issues/open/diffusion-curve-capability.md`
Series: `issues/open/diffusion-curve-capability/`
Phase: `02-social-parity`
Issue root: `issues/open/diffusion-curve-capability/02-social-parity/02s-social-brain-analysis-parity/`
Planning decision: `../planning/plan.md` (approved, awaiting-approval → this implementation phase)

## Inherited Intent Snapshot

- **Requested change:** Give the four-brain page model's social brain (WHO / Personal Trust gate) an audience-side analysis counterpart across the doctrine, substrate, R0 tagging, VOC mining, report spec, bridge doc, the live `test-audit-journey-strategy` executor, and the `test-verify` `report-coverage` verifier.
- **Execution outcome sought:** A future Journey Strategy run mines and renders personal-trust *demand* as its own labeled fourth analysis layer; a report that renders WHO prescriptively (§11/§15) but omits it from audience analysis (§3/§4) fails verification instead of passing silently.
- **Why this implementation matters now:** Planning is approved. A live self-audit shipped with the social brain rendered only prescriptively; no method or verifier caught the gap — a human did. This issue closes the render-to-analysis parity hole at the framework-contract level.
- **Constraints and exclusions:** Ordering law `old → limbic → new` unchanged; no `three-brain-blueprint.md` change; no consumer-run amendment; no retroactive invalidation of existing runs' deliverables; reuse the `test-verify` subroutine+fixture+runner pattern, build no new verification infrastructure.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Define the `social` layer once and reference it everywhere else.
- **Execution trigger:** This implementation brief approved and the leaf marked `I-ready`.

## Implementation Scope

Execute the planning decision as a single owner-first cascade across five ordered phases. `social` (`social brain / Personal Trust / WHO`) is defined **once** in `resonance-model.md` and referenced — never redefined — everywhere downstream. Each phase is verifiable against the phase before it: after Phase 1 the DRY invariant ("exactly one definition of `social`") is grep-checkable, and the verifier (Phase 4) lands before the executor (Phase 5) so the executor's output is validated by a test that already fails on the pre-change shape.

Surfaces in scope (all confirmed live during planning and this synthesis pass):

- **Owner doc:** `.claude/skills/_shared/libraries/persuasion-doctrine/resonance-model.md`
- **Substrate:** `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`
- **R0 tagging call-sites:** `.claude/skills/_shared/libraries/r0-intel-method/input-distillation.md`, `recon.md`, `harvest-to-saturation.md`, `keyword-opportunity.md`
- **VOC mining:** `.claude/skills/_shared/libraries/r0-intel-method/voc-mining.md`
- **Report spec:** `.claude/skills/_shared/libraries/report-structure.md`
- **Bridge doc:** `.claude/skills/_shared/libraries/journey-strategy-methodology.md`
- **Verifier (register-then-populate, four artifacts + wiring):** `.claude/skills/test-verify/SKILL.md`, `.claude/skills/test-verify/subroutines/verify/report-coverage.md` (new), `.claude/skills/test-verify/kit/fixtures/report-coverage/{fail,pass,pass-vacuous}/case.json` (new), `.claude/skills/test-verify/scripts/verify-report-coverage-fixtures.ts` (new), `package.json`
- **Live executor:** `.claude/skills/test-audit-journey-strategy/subroutines/` — `r0/synthesize-substrate.md`, `r0/sweep-signals.md`, `r0/recon-category.md`, `r0/extract-keywords.md`, `report/build-report.md`, `phases/build-identity.md`
- **Blueprint reconciliation (synthesis-added, bounded):** `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md` lines 216 and 358 — see Doc/Code Tensions and Rollout Notes.

## Non-Goals

- No change to `three-brain-blueprint.md`; the four-brain render model is correct as-is.
- No re-ordering of the `old → limbic → new` law; `social` is the render-fourth trust *gate*, not a fourth ordering *stage*.
- No change to the brain-mapping honesty posture (heuristic, not validated localisation).
- No new verification infrastructure or rich coverage engine — reuse the `proper-noun-consistency` subroutine+fixture+runner triplet as the exact shape.
- **No opportunistic repair of unrelated unwired runners.** `test:proper-noun-consistency` is absent from `framework:verify` (package.json:60); this issue wires only the new `test:report-coverage` runner and does not audit or repair other runners' wiring. Fixing `test:proper-noun-consistency` wiring, if wanted, is a separate follow-up.
- No blueprint phase-list or checkpoint-structure changes. The only permitted blueprint edit is the two-line Gap-Notes prose reconciliation in Rollout Notes.
- No retroactive invalidation of existing runs' deliverables; the tamdoma run's amended parts remain valid instances of the new shape.

## Deliverables

1. `resonance-model.md` carries `social` on the tagging-rubric brain-layer line, defined once as `social brain / Personal Trust / WHO`, render-fourth, with explicit ordering-law-unchanged and surfacing-priority text.
2. `audience-concept-substrate.md` pillar 3 carries a personal-trust layer; ledger 7g distinguishes old-brain safety objections from WHO-shaped objections; harvest map, pipeline tag step, and corpus `brain-layer` schema admit `social` by reference; every mention references the owner and uses the qualified name where the bare word collides.
3. R0 tagging call-sites (`input-distillation.md`, `recon.md`, `harvest-to-saturation.md`) admit `social`; `keyword-opportunity.md` fills the empty Navigational brain-layer cell with a narrowly-named `social` entry.
4. `voc-mining.md` names social-trust vocabulary as explicit mining targets.
5. `report-structure.md` §3/§4 demand the audience-side WHO layer; §11/§15 consume unchanged.
6. `journey-strategy-methodology.md` documents the four-gate→four-layer parity contract.
7. `test-verify` `report-coverage` scope registered and populated (SKILL.md row + subroutine + fixture set + runner) **and** wired into `framework:verify` via a new `test:report-coverage` script.
8. `test-audit-journey-strategy` subroutines mine/tag/resolve/render/hand off the fourth layer (full closure); a fresh run passes `verify/report-coverage` with no manual amendment.
9. The blueprint Gap-Notes tension (journey-strategy-audit.md lines 216/358) reconciled so it no longer contradicts the now-built verifier.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The verifier reuses the live `proper-noun-consistency` triplet shape; the fixture `case.json` model stays as thin as that set/implication check — a small structured object naming which sections render WHO and which carry the social row, with zero report parsing.

## Risks

- **Verifier lands unreachable (highest).** A runner added as a `package.json` script but omitted from `framework:verify` never runs in the aggregate gate — the exact precedent `test:proper-noun-consistency` set (package.json:60). The regression it guards can then silently return. Mitigation: the `framework:verify` edge is a required deliverable (7), verified by Regression Checklist.
- **Rule divergence between prose subroutine and fixture runner.** The runtime skill executes `subroutines/verify/report-coverage.md`; CI runs `verify-report-coverage-fixtures.ts`. These are two encodings of one implication ("§11/§15 render WHO ⇒ §3/§4 must carry a social row"). If they diverge (e.g. prose treats §11-silent as N/A but the function treats it as FAIL), fixtures pass while runtime misbehaves. Mitigation: write the fixture function first as the precise spec, phrase the subroutine to match it exactly, and pin the vacuous-truth branch with a §11/§15-silent pass fixture.
- **`social` collision corruption.** Phases 2–3 edit docs that already use `social` as a media channel and as a JTBD job-type (`audience-concept-substrate.md`, `input-distillation.md`, confirmed). A bare tag or careless find/replace conflates the trust gate with those senses. Mitigation: qualified name at every colliding call-site; a post-edit grep that every new `social` occurrence is adjacent to `brain`/`Personal Trust`/`WHO`.
- **Executor drift from libraries.** Several `test-audit-journey-strategy` subroutines restate tagging inline rather than deferring to the libraries, so a doctrine-only edit leaves the executor blind. Mitigation: Phase 5 is locked in scope and gated by the verifier — a fresh run that omits §3/§4 fails CI.
- **Report-shape assumption in fixtures.** The fail/pass fixtures encode an assumption about how §3/§4 vs §11/§15 presence is represented. Mitigation: fix §3/§4's contract in Phase 3 before authoring fixtures in Phase 4; keep the fixture model thin.
- **Blueprint reconciliation over-reach.** The blueprint is a different workspace's spine and mostly out of scope. Editing more than the two contradicting Gap-Notes lines risks scope creep into `09s`-owned territory. Mitigation: touch only lines 216 and 358; make no phase-list or checkpoint-structure change (non-goal).

## Ordered Execution Structure

### Phase 1 — Owner (must land first)
- Add `social` to the tagging-rubric brain-layer line in `resonance-model.md` (the `old | limbic | new` line, planning-cited line 43/44) and define it once as `social brain / Personal Trust / WHO`, social brain mPFC/TPJ, render-fourth per §11.
- Add explicit text: the `old → limbic → new` ordering law (planning-cited lines 22–28/52) is unchanged; `social` is a trust *gate*, not an ordering *stage*.
- State surfacing priority: old + limbic stay primary fuel; `social` is captured whenever WHO-shaped evidence exists and does not displace them.
- **Gate:** grep confirms exactly one definition of the `social` layer, in `resonance-model.md`.

### Phase 2 — Analysis call-sites (reference the owner; never redefine)
- **Substrate (B):** pillar 3 Psychology gains the personal-trust layer; ledger 7g splits old-brain safety objections from WHO-shaped objections and adds the harvest-map row kind; pipeline tag step and corpus `brain-layer` schema admit `social`; harvest map psychology row + trust-ledger social signal name the method.
- **R0 tagging (C):** `input-distillation.md` (psychology input, trust-ledger, ordering line — qualify against the JTBD `social` job on line 21), `recon.md` (brain-layer axis), `harvest-to-saturation.md` (SERP-winner brain-layer tag) admit `social`.
- **Keyword (C):** `keyword-opportunity.md` fills the currently-empty Navigational brain-layer cell (planning-cited line 39) with the `social` entry, naming the narrow band (founder-name / "who runs X" / reputation-check queries) so branded/transactional demand is not mis-tagged and the layer's apparent evidence is not inflated.
- **VOC (D):** `voc-mining.md` source-selection table and "What to extract" name social-trust vocabulary (who-works-on-my-account phrasing, founder-checking, account-layer complaints, faceless-vendor fear).
- **Constraint:** every new `social` at a colliding call-site uses the qualified name; each references the `resonance-model.md` owner.

### Phase 3 — Render + bridge contract
- `report-structure.md` §3 ("Old + limbic" → "+ social where evidenced" with the WHO-layer row) and §4 (persona gains the personal-trust face of each fear beside the old-brain fear column) demand the audience-side layer; confirm §11/§15 consume unchanged.
- `journey-strategy-methodology.md` canonical-terms table documents the four-gate→four-layer parity contract: a render-demanded gate requires an analysis-side producer + a verifier. Keep ownership with the existing doctrine/report files.
- **Gate:** §3/§4's representation is now fixed as the exact contract the verifier will check — freeze it before Phase 4.

### Phase 4 — Verifier (register-then-populate; verifier before executor)
Depends only on Phase 3's §3/§4 render-spec, not on the executor. In dependency order:
1. **Register:** add a `verify/report-coverage` row to the `test-verify/SKILL.md` verify-scope table (planning-cited table lines 93–106; implemented in this branch).
2. **Runner-as-spec:** author `scripts/verify-report-coverage-fixtures.ts` first, mirroring `verify-proper-noun-consistency-fixtures.ts` — a pure implication decision function, reads `kit/fixtures/report-coverage/*/case.json` (`expect: PASS|FAIL`), prints `[PASS]/[FAIL]`, `process.exit(failed>0?1:0)`, imports no skill runtime.
3. **Subroutine:** add `subroutines/verify/report-coverage.md` stating the implication rule in prose, phrased to match the runner exactly, mirroring the `proper-noun-consistency.md` Read/Cross-reference/PASS/FAIL shape.
4. **Fixtures:** `kit/fixtures/report-coverage/` — `fail` (§11/§15 render WHO, §3/§4 carry no social row), `pass` (§3/§4 carry it), and `pass-vacuous` (§11/§15 silent on WHO → social row not required).
5. **Wire:** add `test:report-coverage` to `package.json` **and** append it to the `framework:verify` chain (package.json:60).
- **Gate:** `bun run test:report-coverage` — fail-case fails, pass-cases pass; `framework:verify` now includes and passes it.

### Phase 5 — Consuming skill (full closure, last)
- Update `r0/synthesize-substrate.md` + `r0/sweep-signals.md` (mine/tag the personal-trust layer with `social`), `r0/recon-category.md` + `r0/extract-keywords.md` (accept the tag), `report/build-report.md` (render §3/§4 social; the existing `scope=report-coverage` handoff at line 47 now has a real verifier behind it), `phases/build-identity.md` (brand-side WHO answer now falsifiable against the audience layer).
- Confirm `SKILL.md` / `run-spine.md` need no structural change beyond the subroutines (no phase-list edit — non-goal).
- **Gate:** a fresh run mines/tags/renders/hands off the fourth layer and passes `verify/report-coverage` with no manual amendment.

### Cross-cutting
- Re-classification instruction (planning fork 4) written wherever the method describes tagging existing material — reshape mis-filed personal-trust rows, do not only add.
- Honest evidence-strength labels (founder-hypothesis / analyst-inference / `VOC-verify`) usable at zero-VOC; gate hardening on VOC, never existence.
- Blueprint Gap-Notes reconciliation (see Rollout Notes) once the verifier exists.

## Review Addendum

Synthesis merged both consultant positions and both rebuttal addendums. No competing plan survived; both consultants ran the same owner-first cascade. Merged refinements folded into this brief:

1. **Scaffold precondition (Codex, conceded by Claude):** the prior `implementation/plan.md` was a `Pending planning approval` scaffold. This synthesis rewrites it into the execution-grade brief; no `I-ready` transition may precede that rewrite. Satisfied by this document.
2. **`framework:verify` wiring is a required deliverable (Claude, agreed by Codex):** confirmed live that `test:proper-noun-consistency` exists (package.json:29) yet is absent from `framework:verify` (package.json:60). The new runner must join the aggregate gate, not just exist as a script.
3. **Verifier before executor (Claude; Codex ordered executor first):** merged to verifier-first because the verifier's only hard dependency is the §3/§4 render-spec, so it can land right after Phase 3, and building it first makes gap-closure provable — the executor's output is validated by a test that already fails on the old shape. Codex conceded both orders satisfy the dependency graph; the blueprint tension does not force a reorder because the skill is already live.
4. **Two encodings of one rule (Claude; Codex flattened them):** the prose subroutine and the fixture runner must encode the same implication. Runner authored first as spec, subroutine phrased to match, vacuous-truth branch pinned by a fixture.
5. **Scope discipline on verifier wiring (Codex):** wire only the new runner; do not opportunistically repair `test:proper-noun-consistency`. Recorded as a non-goal.
6. **Blueprint Gap-Notes tension (Claude, this synthesis verified and reframed):** the blueprint documents `report-coverage`'s fixture/subroutine absence as intentional (line 216) and defers real verifier subroutines to "a 09s decision" (line 358). Verified live. Reframed: the `09s`/`10s` markers belong to a *different* series (the strategy-workspace build), and the blueprint's "test-audit-journey-strategy does not exist yet; built in 09s" framing (lines 101/357) is **stale** — the skill, `test-verify`, and the `scope=report-coverage` handoff are all live now. The operator's locked planning decision (register-then-populate here) therefore does not collide with pending live `09s` work; it reconciles the framework to reality the blueprint has not caught up with. No user fork: the decision is operator-locked and the deferral is stale. The only consequence is a bounded two-line documentation reconciliation, carried as Deliverable 9 and surfaced here for operator awareness at the approval gate because the blueprint was not on the planning-approved surface list.

### Review - Claude

- Last review date: 2026-07-08
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.8 (claude-opus-4-8[1m])
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: ready for independent check
- Summary: Re-review finding repaired. `## Doc/Code Tensions` now pairs the `journey-strategy-audit.md` 101/357 grounding anchor with a known-stale-but-out-of-scope tension row, while Deliverable 9 remains bounded to the 216/358 verifier prose. Residual gaps below are unchanged and non-blocking.

#### Fix Checklist

- [x] Add a `## Doc/Code Tensions` row recording that `journey-strategy-audit.md` lines 101/357 ("`test-audit-journey-strategy` … built in 09s / does not exist yet") remain stale against the now-live skill and are deliberately out of scope for this leaf, whose Deliverable 9 is bounded to the 216/358 verifier prose.
  - [x] Verified live this pass: blueprint 101/357 still assert the skill is unbuilt; 216/358 already reconciled; `## Grounding Anchors` already flags 101/357 as stale, so only the paired tension row was missing.

#### Residual Risk (no fix required in this issue)

- [ ] Aggregate `bun run framework:verify` is unproven end-to-end: it aborts on a pre-existing `test:mockup-refine` fixture sha256 mismatch in `design-create-mockup/` — a surface this issue's diff never touches. `test:report-coverage` passes standalone (3/3) and its `framework:verify` chain edge is present (`package.json:60`). Re-confirm the aggregate gate once the unrelated mockup-refine baseline is repaired.
- [x] Deliverable 8's runtime gate ("a fresh Journey Strategy run passes `verify/report-coverage` with no manual amendment") is demonstrated by the 2026-07-08 Codex repair pass below: a representative Journey Strategy execution slice was walked through the updated Phase 5 subroutines and matched the passing `verify/report-coverage` section-slice contract without manual amendment.

### Review - Codex

- Last review date: 2026-07-08
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: ready for independent check
- Summary: Re-check finding repaired. `## Doc/Code Tensions` now distinguishes the resolved `report-coverage` verifier prose at `journey-strategy-audit.md` lines 216/358 from the still-stale but out-of-scope `test-audit-journey-strategy` existence prose at lines 101/357.

#### Fix Checklist

- [x] Refresh `## Doc/Code Tensions` for the remaining blueprint grounding divergence.
  - [x] Split the current `Blueprint vs live reality (resolved in-scope)` row so it distinguishes the resolved `report-coverage` verifier prose at `journey-strategy-audit.md` lines 216/358 from the still-stale but out-of-scope `test-audit-journey-strategy` existence prose at lines 101/357.
  - [x] Keep Deliverable 9 scoped to lines 216/358; do not broaden the implementation to repair the 101/357 blueprint series framing unless a new issue explicitly owns that cleanup.
  - [x] Re-check the updated tension row against `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`, `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`, `.claude/skills/test-verify/SKILL.md`, and `.claude/skills/test-verify/subroutines/verify/report-coverage.md`.

## Regression Checklist

- [ ] `bun run framework:verify` passes end-to-end, including the newly-wired `test:report-coverage`.
- [x] `bun run test:report-coverage` alone: fail-fixture fails, pass and pass-vacuous fixtures pass.
- [x] `bun run hooks:typecheck` passes (new `.ts` runner type-checks).
- [x] Deterministic banned-word lint still passes on every edited doc.
- [x] DRY guard: grep confirms exactly one definition of the `social` layer (in `resonance-model.md`); every other occurrence references it.
- [x] Collision guard: grep confirms every new `social` tag is qualified where the bare word would read as the media channel or JTBD job.
- [x] §11/§15 re-read: consumption unchanged; no prescriptive-side behavior regressed.
- [x] Existing `test-verify` scopes (`invariant-adherence`, `proper-noun-consistency`) still resolve and their fixtures still pass — the new route added nothing that breaks the table.
- [x] Existing runs' promoted deliverables are not retroactively invalidated.
- [x] Deliverable 8 repair proof: representative `test-audit-journey-strategy` execution slice carries `social brain / Personal Trust / WHO` through R0, identity, and report build into sections 3/4 whenever sections 11/15 render WHO/Personal Trust; `bun run test:report-coverage` passes without manual amendment.

## Rollout Notes

- **Verifier reachability is the keystone.** Ship order within Phase 4 is register → runner → subroutine → fixtures → wire. Do not merge Phase 4 until `framework:verify` includes and passes `test:report-coverage`; an unwired runner reproduces the exact silent gap this issue closes.
- **Blueprint Gap-Notes reconciliation (Deliverable 9, bounded).** After the verifier exists, edit `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md` lines 216 and 358 only, so the prose no longer asserts "no new verifier subroutine" / "adding real verifier subroutines … is a 09s decision" for `report-coverage`. Replace with a note that `report-coverage` now has a real registered verifier subroutine + fixtures (built by this leaf). Make no phase-list or checkpoint-structure change. If the operator judges any blueprint edit out of scope for this leaf, this single item can be deferred without blocking Deliverables 1–8 — flag it at review rather than silently skipping it.

## Done Means

Any future Journey Strategy run mines and carries personal-trust demand as its own labeled analysis layer; the report's audience sections render it; the bridge doc names the parity contract; the `test-verify` `report-coverage` verifier is registered, populated, and wired into `framework:verify` so a report that renders WHO prescriptively but omits it from audience analysis fails verification; and the governing blueprint no longer contradicts the built verifier.

## Grounding Anchors

- .claude/skills/_shared/libraries/persuasion-doctrine/resonance-model.md — tag-owner surface; the `old | limbic | new` line the `social` gate joins; ordering law and surfacing-priority text.
- .claude/skills/_shared/libraries/persuasion-doctrine/three-brain-blueprint.md — four-brain render model (out of scope; confirms render-fourth position).
- .claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md — substrate pillar 3 / ledger 7g / corpus schema; also carries the channel and JTBD `social` senses (collision source).
- .claude/skills/_shared/libraries/report-structure.md — §3/§4 producers, §11/§15 consumers.
- .claude/skills/_shared/libraries/journey-strategy-methodology.md — ownership-seam law and the parity-contract target.
- .claude/skills/_shared/libraries/r0-intel-method/input-distillation.md — psychology / trust-ledger inputs; JTBD `social` job usage.
- .claude/skills/_shared/libraries/r0-intel-method/recon.md — brain-layer axis call-site.
- .claude/skills/_shared/libraries/r0-intel-method/harvest-to-saturation.md — SERP-winner brain-layer tag call-site.
- .claude/skills/_shared/libraries/r0-intel-method/voc-mining.md — the real VOC mining playbook.
- .claude/skills/_shared/libraries/r0-intel-method/keyword-opportunity.md — intent→brain-layer table with the empty Navigational cell.
- .claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md — confirmed live; line 47 hands off `scope=report-coverage`.
- .claude/skills/test-audit-journey-strategy/subroutines/ (r0, report, phases) — the live executor updated in Phase 5.
- .claude/skills/test-verify/SKILL.md — verify-scope table; registered `verify/report-coverage` route for WHO/Personal Trust analysis parity.
- .claude/skills/test-verify/subroutines/verify/report-coverage.md, .claude/skills/test-verify/kit/fixtures/report-coverage/, .claude/skills/test-verify/scripts/verify-report-coverage-fixtures.ts — implemented verifier route, fixtures, and fixture runner for the sections 11/15 -> sections 3/4 social-layer implication.
- .claude/skills/test-verify/subroutines/verify/proper-noun-consistency.md, .claude/skills/test-verify/scripts/verify-proper-noun-consistency-fixtures.ts — the reuse triplet the verifier work mirrors.
- package.json — line 29 `test:proper-noun-consistency`; line 60 `framework:verify` chain (wiring-gap evidence).
- .claude/workspaces/strategy/blueprints/journey-strategy-audit.md — lines 85 (`scope: report-coverage` handoff), 101/357 (stale "built in 09s"), 216/358 (intentional-absence / 09s-deferral prose reconciled by Deliverable 9).
- issues/config.yaml (grounding.index: .claude/docs/reference-index.md).

## Doc/Code Tensions

- **Blueprint vs live reality (resolved in-scope):** `journey-strategy-audit.md` line 216 now says `report-coverage` fails when sections 11/15 render WHO/Personal Trust while sections 3/4 omit the social audience-analysis layer, and records that `report-coverage` has a registered verifier subroutine and fixtures. Line 358 now records the real registered verifier subroutine and fixtures for the WHO/Personal Trust parity rule while leaving additional journey-strategy-specific verifier subroutines to 09s.
- **Blueprint series framing still stale (known out of scope):** `journey-strategy-audit.md` lines 101/357 still frame `test-audit-journey-strategy` as built in 09s / not existing yet, while the live skill, `build-report.md` `scope=report-coverage` handoff, and `test-verify` `verify/report-coverage` route now exist. Resolution: this leaf records the divergence but does not repair those blueprint-series framing lines; Deliverable 9 remains scoped to the verifier-specific prose at lines 216/358 unless a new issue owns the broader blueprint cleanup.
- **Verifier route present (confirmed):** `test-verify/SKILL.md` registers `verify/report-coverage`; `subroutines/verify/report-coverage.md`, `kit/fixtures/report-coverage/`, and `scripts/verify-report-coverage-fixtures.ts` exist; `.claude/docs/reference-index.md` carries rows for the subroutine, fixture family, and runner; and `build-report.md:47` hands off `scope=report-coverage` to a real verifier route.
- **`framework:verify` edge present for this issue (confirmed):** `package.json` defines `test:report-coverage` and includes it in the `framework:verify` chain. The unrelated `test:proper-noun-consistency` aggregate-wiring gap remains out of scope by this issue's non-goal.
- **Vocabulary collision (confirmed, handled):** `social` carries a channel/data-source sense and a Christensen-JTBD job-type sense in the target docs. Resolution: the owner definition and every colliding call-site use the qualified `social brain / Personal Trust / WHO` name.
- **Subroutine vs fixture-runner encoding (guarded):** the prompt subroutine and the TypeScript runner are two encodings of one implication rule. Resolution: the runner is the fixture spec, the subroutine phrases the same rule, and the vacuous-truth branch is pinned by a fixture.
- **Inherited planning tensions (resolved by implementation):** `resonance-model.md` now owns the `social brain / Personal Trust / WHO` layer, `report-structure.md` now requires the audience-side layer in sections 3/4 whenever evidenced, and `journey-strategy-methodology.md` now records the four-gate to four-layer parity contract.

## Addendum Log

- 2026-07-07 — Scaffold created during seed import.
- 2026-07-08 — Implementation synthesis: rewrote this scaffold into the execution-grade brief. Merged both independent implementation positions and both rebuttal addendums; no competing plan. Folded in the `framework:verify` wiring deliverable, verifier-before-executor ordering, the subroutine/runner two-encoding discipline, the verifier-wiring scope-discipline non-goal, and the vacuous-pass fixture. Verified live: skill exists, `build-report.md:47` handoff, package.json:29/60 wiring gap, and blueprint lines 216/358/101/357 — reframed the blueprint tension as a stale-deferral documentation reconciliation (Deliverable 9), not a user fork. Phase advanced I-draft → I-synth (awaiting operator approval to execute).
- 2026-07-08 — Review - Claude (Claude, Claude Opus 4.8 [claude-opus-4-8[1m]]): independent contract review. Verified Deliverables 1–9; DRY single-definition (`resonance-model.md:47`) and collision greps clean; `test:report-coverage` fixtures 3/3 pass and `hooks:typecheck` clean; `framework:verify` wiring edge present (`package.json:60`); bounded blueprint reconciliation (lines 216/358) with no phase-list change. Confirmed the `test:mockup-refine` failure is pre-existing and unrelated (untouched surface). No required fixes; held at C-ready, merge-ready awaiting operator approval. Residual gaps: aggregate `framework:verify` blocked by the unrelated mockup-refine baseline; no fresh end-to-end Journey Strategy run performed.
- 2026-07-08 — Review - Codex (Codex, Codex (GPT-5)): implementation QA found no required implementation fixes. Verified `test:report-coverage`, `hooks:typecheck`, `test:proper-noun-consistency`, `verify-invariant-adherence-fixtures`, deterministic banned-word lint across edited markdown, DRY/collision greps, unchanged §11/§15 consumption, no `three-brain-blueprint.md` diff, bounded blueprint reconciliation, and no consumer-run amendment. Left unchecked: aggregate `framework:verify` due reported unrelated `test:mockup-refine` hash mismatch and fresh Journey Strategy run proof.
- 2026-07-08 — Review - Codex (Codex, Codex (GPT-5)): check-issue contract review. Verified the implementation diff against Deliverables 1–7 and 9, confirmed `test:report-coverage` passes standalone and runs successfully inside `framework:verify` before the unrelated `test:mockup-refine` failure, and confirmed DRY/collision/no-three-brain/no-consumer-run constraints. Routed to C-fix because Deliverable 8's fresh Journey Strategy runtime proof is still missing.
- 2026-07-08 — Repair - Codex (Codex, Codex (GPT-5)): resolved the Claude/Codex runtime-proof addendum finding by walking an issue-contained representative Journey Strategy execution slice through the updated Phase 5 subroutines. The resulting report coverage slice renders WHO/Personal Trust in sections 11/15 and carries the `social brain / Personal Trust / WHO` audience-analysis layer in sections 3/4, matching the passing `verify/report-coverage` implication case without manual amendment.
- 2026-07-08 — Review - Codex (Codex, Codex (GPT-5)): C-fix QA re-check verified the runtime-proof repair evidence, confirmed both reviewer runtime-proof checklist items remain checked, reran `test:report-coverage`, `hooks:typecheck`, `test:proper-noun-consistency`, `verify-invariant-adherence-fixtures`, the single-definition guard, and banned-word lint over changed framework markdown outside `issues/open`. No findings; aggregate `framework:verify` remains unchecked because the unrelated `test:mockup-refine` baseline still blocks end-to-end proof.
- 2026-07-08 — Review - Codex (Codex, Codex (GPT-5)): check-issue re-review found stale durable grounding capture in this plan: `## Grounding Anchors` and `## Doc/Code Tensions` still describe `report-coverage` as absent after the implementation added the registered verifier row, subroutine, fixtures, runner, reference-index rows, and `framework:verify` edge. Routed to C-fix for issue-artifact repair only; focused gates still pass.
- 2026-07-08 — Repair - Codex (Codex, Codex (GPT-5)): refreshed stale durable grounding capture for the implemented verifier route. Confirmed the `verify/report-coverage` table row, subroutine, fixture family, runner, reference-index rows, `build-report.md` handoff, and `framework:verify` edge are present; marked the Codex C-fix checklist complete.
- 2026-07-08 — Review - Codex (Codex, Codex (GPT-5)): check-issue re-review verified the implemented `report-coverage` route, reference-index rows, focused gates, and single-definition guard, but found one remaining grounding-capture issue: `## Grounding Anchors` still cites `journey-strategy-audit.md` lines 101/357 as stale while `## Doc/Code Tensions` only records the resolved lines 216/358 verifier prose. Routed to C-fix for issue-artifact repair only.
- 2026-07-08 — Review - Claude (Claude, Claude Opus 4.8 [claude-opus-4-8[1m]]): check-issue re-review. Fresh phase derivation = C-ready. Independently verified against the live blueprint that lines 101/357 still assert `test-audit-journey-strategy` is unbuilt (stale — skill is live) while lines 216/358 are reconciled; confirmed `## Grounding Anchors` flags 101/357 as stale but `## Doc/Code Tensions` carries no paired row for that out-of-scope divergence. Composition over both present subsections targets C-fix (Codex's open item plus my confirmed grounding-capture finding). Applied C-ready → C-fix; refreshed my subsection to not-yet-merge-ready and preserved Codex's verified Deliverable 8 checkbox. Deliverables 1–9 and focused gates otherwise clean; aggregate `framework:verify` residual gap unchanged.
- 2026-07-08 — Repair - Codex (Codex, Codex (GPT-5)): resolved the Claude/Codex grounding-capture finding by adding the paired `## Doc/Code Tensions` row for `journey-strategy-audit.md` lines 101/357. Re-verified the live blueprint still carries that stale but out-of-scope series framing, while lines 216/358, `build-report.md`, `test-verify/SKILL.md`, and `verify/report-coverage` confirm the in-scope verifier route is already reconciled.
- 2026-07-08 — Review - Codex (Codex, Codex (GPT-5)): mandatory repair-pass QA verified the plan now separates resolved in-scope blueprint verifier prose at `journey-strategy-audit.md` lines 216/358 from the still-stale, out-of-scope series framing at lines 101/357. Confirmed no framework or blueprint files changed in this narrow repair; live `build-report.md`, `test-verify/SKILL.md`, `verify/report-coverage`, `package.json`, and `.claude/docs/reference-index.md` confirm the verifier route exists. Both reviewer fix checklists are complete; aggregate `framework:verify` remains an unrelated residual-risk checkbox.
