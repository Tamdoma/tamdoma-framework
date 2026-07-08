---
phase: implementation
slug: render-time-analysis-lenses
---

# Implementation Brief - Render-Time Analysis Lenses

Parent seed: `issues/open/diffusion-curve-capability.md`
Series: `issues/open/diffusion-curve-capability/`
Issue root: `issues/open/diffusion-curve-capability/01-lens-ownership/01s-render-time-analysis-lenses/`

## Inherited Intent Snapshot

- **Requested change:** Give the FCB grid and diffusion/chasm analysis lenses gated producer-phase homes; report sections 9/10 distill from named parts; the coverage verifier checks fidelity.
- **Execution outcome sought:** A run of the updated Journey Strategy method produces both lens analyses in gated producer parts before report-build; drift or a missing source part fails report-coverage verification.
- **Why this implementation matters now:** Planning is approved and the leaf is in implementation planning; the execution plan must turn the synthesized planning decision into bounded framework edits.
- **Constraints and exclusions:** No new blueprint phase in this leaf; no lens-definition change beyond ownership mapping; no deterministic report-coverage fixture; no measured diffusion machinery; no consumer-run back-fill work.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Implementation synthesis approved and leaf marked `I-ready`.

## Implementation Scope

Implement the approved producer-home model in framework documentation and consuming subroutine contracts:

- `.claude/skills/_shared/libraries/r0-intel-method/recon.md` gains the FCB placement step inside the existing SERP/competitive recon method.
- `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md` gains the diffusion/chasm read docked to element 7d beside 7e.
- `.claude/skills/_shared/libraries/report-structure.md` sections 9/10 stop originating the lenses and instead distill named fields from recon/substrate.
- `.claude/skills/_shared/libraries/report-build-method.md` adds the source mapping for the new report sections.
- `.claude/skills/_shared/libraries/persuasion-doctrine/three-brain-blueprint.md` names the executing stage for each analysis lens at the doctrine definition site.
- `.claude/skills/_shared/libraries/persuasion-doctrine/INDEX.md` may receive only a locator pointer, not a second mapping contract.
- `.claude/skills/test-audit-journey-strategy/subroutines/r0/recon-category.md`, `.claude/skills/test-audit-journey-strategy/subroutines/r0/synthesize-substrate.md`, and `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md` align their procedure and verification text with the new producer fields.
- `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md` extends the prompt-native `report-coverage` intent in the `report-verify` body without adding a new phase or claiming a real verifier subroutine.

## Non-Goals

- Do not add or rename blueprint phases.
- Do not create `test-verify/kit/fixtures/report-coverage/`.
- Do not add journey-strategy-specific `test-verify` subroutines.
- Do not implement leaf 04's measured curve model, prediction logic, tribe mix, calibration, or codebook.
- Do not alter the FCB or diffusion lens honesty posture: placements remain analyst judgement / directional unless measured inputs exist.
- Do not retrofit the completed tamdoma consumer run.

## Deliverables

1. FCB producer contract in recon: named report-consumable fields for quadrant occupants, owned quadrant/gap, persuasion order, evidence basis, and confidence/honesty label.
2. Diffusion producer contract in substrate: named report-consumable fields for category stage, differentiated-offer stage, bridge mechanism, locale/segment sequencing, evidence basis, and honesty label.
3. Report sections 9/10 rewritten as distillation instructions from those named fields.
4. Report-build wiring updated so sections 9/10 read recon and substrate outputs. This is two concrete edits, not one: (a) ADD two rows to `report-build-method.md`'s "Inputs → sections (synthesis map)" table (FCB grid → recon fields; market & chasm → substrate fields) — the table has no §9/§10 row today, so this is an addition; (b) ADD `recon.md` to `build-report.md`'s step-1 validated/read inputs — it validates `substrate.md` and the R1-R7 parts but not `recon.md`, so §9's recon source is currently unreadable by the builder.
5. Doctrine ownership statement in `three-brain-blueprint.md`, with at most one INDEX pointer.
6. Consuming subroutines updated so run outputs actually land the named fields in `recon.md`, `substrate.md`, and `report.md`.
7. `report-coverage` blueprint intent extended to fail missing source parts or drift in sections 9/10.

## Complexity Posture

This is a documentation-contract implementation, not a runtime build. Keep edits inside the existing method libraries, subroutine contracts, and blueprint intent text. Prefer changing existing sections over adding parallel sections with overlapping authority.

## Risks

- **Duplicate authority risk:** Repeating lens ownership in `INDEX.md` could drift from `three-brain-blueprint.md`; keep INDEX as a pointer only.
- **Verifier overreach risk:** Adding fixture or subroutine machinery would contradict the blueprint's current prompt-native verifier posture.
- **Report demotion incompleteness risk:** If report sections 9/10 are softened without producer named fields, report-coverage still cannot check fidelity.
- **Field-name drift risk:** The named fields are asserted on four surfaces (method library, subroutine verification, report-structure distillation instruction, report-build synthesis map + verifier intent). If the strings diverge, the prompt-native "named field present" check silently binds to nothing. Mitigation: lock the strings once in Step 1/2 and grep every edited surface in Step 6.
- **Build-report input-gap risk:** If `recon.md` is not added to `build-report.md`'s validated inputs, §9 distillation points at a part the builder never reads — a checking-phase failure that looks like a report defect but is a wiring defect.
- **Synthesis-map omission risk:** If the two `report-build-method.md` rows are not added, the method layer still originates §9/§10 even after the report-structure prose is softened.
- **Forward-compatibility risk:** Diffusion wording must leave a clean upgrade hook for leaf 04 without prebuilding measured-curve mechanics.
- **Encoding churn risk:** Existing docs contain non-ASCII punctuation; keep edits minimal and avoid broad formatting rewrites.

## Ordered Execution Structure

Field-name discipline binds every step: the exact FCB and diffusion field strings are locked once when Step 1/Step 2 first author them, then reused verbatim across the producer methods, the subroutine `## Verification` blocks, the `report-structure.md` demotion, the `report-build-method.md` synthesis-map rows, and the `report-coverage` intent. Field-name drift across those surfaces is the highest-probability silent defect (a prompt-native "named field present" check binds to nothing if a string diverges), so Step 6 greps the locked names across all edited surfaces.

### Step 1 - Recon FCB ownership

- [x] Edit `.claude/skills/_shared/libraries/r0-intel-method/recon.md`.
- [x] Add the FCB placement after the existing SERP recon and roll-up synthesis material, where competitor angles, intent distribution, and brain-layer notes already exist.
- [x] State the exact inputs: rival angles and brain-layer notes for thinking-vs-feeling; SERP intent distribution and commercial/transactional weighting for involvement.
- [x] Require named output fields: `fcb_quadrant_occupants`, `fcb_owned_quadrant_or_gap`, `fcb_persuasion_order`, `fcb_evidence_basis`, `fcb_honesty_label`.
- [x] Preserve the directional analyst-judgement label.
- [x] Edit `.claude/skills/test-audit-journey-strategy/subroutines/r0/recon-category.md` so the procedure and verification expect those fields in run-local `recon.md`.

### Step 2 - Substrate diffusion ownership

- [x] Edit `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`.
- [x] Dock the diffusion/chasm read to element 7d, beside 7e demand landscape: category stage, differentiated-offer stage, chasm bridge mechanism, locale/segment sequencing.
- [x] Require named output fields: `diffusion_category_stage`, `diffusion_offer_stage`, `diffusion_bridge_mechanism`, `diffusion_locale_segment_sequence`, `diffusion_evidence_basis`, `diffusion_honesty_label`.
- [x] Add one forward-compatible sentence that a later measured curve part can supply measured placement inputs when present.
- [x] Preserve the directional-unless-measured honesty label.
- [x] Edit `.claude/skills/test-audit-journey-strategy/subroutines/r0/synthesize-substrate.md` so the procedure and verification expect those fields in run-local `substrate.md`.

### Step 3 - Report render demotion

- [x] Edit `.claude/skills/_shared/libraries/report-structure.md`.
- [x] Rewrite section 9 to distill the FCB fields from `recon.md`, not to place the brand/rivals directly at render time.
- [x] Rewrite section 10 to distill the diffusion fields from `substrate.md`, not to place category/offer directly at render time.
- [x] Keep section order, labels, and honesty wording intact.
- [x] Edit `.claude/skills/_shared/libraries/report-build-method.md`: ADD two rows to the "Inputs → sections (synthesis map)" table — FCB grid → recon named fields, and market & chasm → substrate named fields. The table currently stops at "One next step" with no §9/§10 row, so this is an addition; editing only `report-structure.md` prose without these rows leaves the method layer still originating §9/§10.
- [x] Edit `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`: ADD `recon.md` to the step-1 validated/read input list (it currently lists `substrate.md` through `reality-audit.md`, with `recon.md` absent), and add a procedure line that §9/§10 read the named upstream fields from recon/substrate without changing upstream findings. Without the recon.md input, §9's named source field points at a part the builder never reads.

### Step 4 - Doctrine ownership

- [x] Edit `.claude/skills/_shared/libraries/persuasion-doctrine/three-brain-blueprint.md`.
- [x] Add a single ownership statement near the opening lens description or before the lens sections: four-brain page mapping is owned by this page blueprint / leaf 02 home, FCB is executed in recon, diffusion is executed in substrate.
- [x] Keep the existing FCB and diffusion definitions intact.
- [x] Edit `.claude/skills/_shared/libraries/persuasion-doctrine/INDEX.md` only if a locator pointer is useful; do not restate the full stage mapping there.

### Step 5 - Prompt-native coverage intent

- [x] Edit `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`.
- [x] In the `report-verify` body, require `report-coverage` to verify sections 9/10 against the named recon/substrate fields.
- [x] Include explicit fail conditions: missing source part, missing named field, quadrant/chasm/bridge/sequencing drift, and measured figures not copied verbatim when measured inputs exist.
- [x] Do not add frontmatter phases, checkpoint changes, subroutine declarations, or fixture references.
- [x] Keep the 09s defer-to-real-subroutine posture intact.

### Step 6 - Regression and proof

- [x] Grep the locked FCB and diffusion field names across every edited surface (producer methods, subroutine verification, report-structure, report-build-method synthesis map, report-coverage intent) and confirm the strings are identical everywhere.
- [x] Confirm `recon.md` is present in `build-report.md`'s step-1 validated/read input list.
- [x] Confirm the two new synthesis-map rows exist in `report-build-method.md` (FCB grid → recon; market & chasm → substrate).
- [x] Run a targeted placeholder scan across edited docs for leftover "place the brand" / "place the category" render-time instructions in report-owned surfaces.
- [x] Run `git --no-pager diff --check -- <edited files>`.
- [x] Run the narrow existing verification lane that covers framework docs/contracts if available from `package.json`; otherwise record why no deterministic lane exists for prompt-native report-coverage. Ran `hooks:verify-mojibake` (PASS — the non-ASCII glyph edits introduced no mojibake) and `hooks:verify-libraries` (PASS — 74 skills classified). No deterministic lane covers report-structure prose distillation or the prompt-native `report-coverage` scope; `package.json` lanes cover hooks/contracts/schemas, not report render fidelity — that verification stays prompt-native by the approved planning decision.
- [x] Confirm no `test-verify/kit/fixtures/report-coverage/` directory was created.
- [x] Confirm `journey-strategy-audit.md` frontmatter phase list is unchanged.

## Review Addendum

### Review - Claude

- Last review date: 2026-07-08
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.8 (1M context)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check confirms Codex's repair landed both report-consumer findings: `report-structure.md` §9/§10 now render `fcb_evidence_basis`/`diffusion_evidence_basis` alongside the placement fields and honesty labels, and `build-report.md` gained `recon.md` as a validated input plus a `## Verification` item asserting §9/§10 preserve the named `fcb_*`/`diffusion_*` fields without changing upstream findings. All 10 surfaces remain faithful; both fix items verified real and left checked. No open findings.

#### Fix Checklist

- [x] §9/§10 render contract drops the evidence-basis fields the synthesis map feeds them.
  - [x] `report-structure.md` §9 renders `fcb_quadrant_occupants`/`fcb_owned_quadrant_or_gap`/`fcb_persuasion_order` + carries `fcb_honesty_label` but omits `fcb_evidence_basis`; §10 omits `diffusion_evidence_basis` — yet `report-build-method.md` synthesis-map rows list both evidence-basis fields as §9/§10 inputs. Render the evidence-basis field in each section (or reconcile the map), keeping order/labels/honesty wording intact.
- [x] Consumer subroutine lacks the field-fidelity verification its producer siblings have.
  - [x] `build-report.md` `## Verification` has no §9/§10 check, while `recon-category.md` and `synthesize-substrate.md` each gained a named-field-presence item. Add a `## Verification` item asserting §9/§10 preserve the named `fcb_*`/`diffusion_*` fields from `recon.md`/`substrate.md` without changing upstream findings.

### Review - Codex

- Last review date: 2026-07-08
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex (current Codex session)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check verified both report-consumer repair items. Sections 9/10 now preserve evidence-basis fields, `build-report.md` verifies named-field fidelity, and the issue is clean for merge approval.

#### Fix Checklist

- [x] Tighten the report-consumer contract for sections 9/10.
  - [x] Update `.claude/skills/_shared/libraries/report-structure.md` sections 9/10 so the report explicitly distills the evidence-basis fields (`fcb_evidence_basis`, `diffusion_evidence_basis`) alongside the placement fields and honesty labels.
  - [x] Update `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md` `## Verification` so it checks that sections 9/10 preserve the named upstream `fcb_*` and `diffusion_*` fields from `recon.md` and `substrate.md` without changing upstream findings.

## Regression Checklist

- [x] Report sections 9/10 no longer originate FCB or diffusion analysis.
- [x] Recon/substrate producer fields exist before report-build in the method contract.
- [x] `report/build-report.md` still preserves the "without changing upstream findings" law.
- [x] `report-coverage` remains prompt-native, with no new deterministic fixture lane.
- [x] The lens definitions and honesty labels remain materially unchanged.
- [x] Leaf 04 remains the sole home for measured diffusion-curve machinery.

## Rollout Notes

This changes framework method contracts only. Existing completed runs are not migrated or invalidated. New Journey Strategy runs should emit the producer fields once the implementation lands.

## Done Means

The implementation plan is complete when the framework docs and subroutine contracts make the two lenses producer-owned, the report only distills them, and the verifier intent can fail missing or drifted section 9/10 source claims without introducing new verifier machinery.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/docs/llm-context.md
- .claude/docs/framework-overview.md
- issues/config.yaml
- issues/.scripts/lifecycle.ts
- .claude/skills/_shared/libraries/r0-intel-method/recon.md
- .claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md
- .claude/skills/_shared/libraries/report-structure.md
- .claude/skills/_shared/libraries/report-build-method.md
- .claude/skills/_shared/libraries/persuasion-doctrine/three-brain-blueprint.md
- .claude/skills/_shared/libraries/persuasion-doctrine/INDEX.md
- .claude/skills/test-audit-journey-strategy/subroutines/r0/recon-category.md
- .claude/skills/test-audit-journey-strategy/subroutines/r0/synthesize-substrate.md
- .claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md
- .claude/workspaces/strategy/blueprints/journey-strategy-audit.md
- .claude/skills/test-verify/kit/fixtures/

## Doc/Code Tensions

- `recon.md` and `audience-concept-substrate.md` now provide the named producer fields for sections 9/10, and `three-brain-blueprint.md` now names the executing producer homes.
- `report-build-method.md` and `journey-strategy-audit.md` now wire sections 9/10 to upstream fields and keep `report-coverage` prompt-native; no `test-verify/kit/fixtures/report-coverage/` lane exists or should be added in this leaf.
- Repair pass resolved the report-consumer tension: `report-structure.md` now explicitly preserves the evidence-basis fields, and `report/build-report.md` verifies the `fcb_*` / `diffusion_*` section fidelity without changing upstream findings.

## Addendum Log

- 2026-07-08 - Review by Codex using GPT-5 Codex (current Codex session): re-checked the repaired worktree, verified both prior required fixes are complete, reran the narrow framework verification lanes, and composed state `C-ready` / merge-ready awaiting operator approval.
- 2026-07-08 - Re-check by Claude using Claude Opus 4.8 (1M context): independently verified Codex's repair landed both report-consumer findings. `report-structure.md` §9/§10 now render the evidence-basis fields (`fcb_evidence_basis`, `diffusion_evidence_basis`) with the placement fields and honesty labels; `build-report.md` adds `recon.md` to step-1 validation, a §9/§10 distillation procedure line, and a `## Verification` field-fidelity item — the "without changing upstream findings" law intact. Evidence-basis field names bind byte-identically across all 5 surfaces each; no fixture lane; frontmatter phases unchanged. Both Claude and Codex fix-checklists fully checked and confirmed real. Composed target merge-ready over both present-and-clean subsections; phase already `C-ready`, so recorded `merge-ready, awaiting operator approval` and held without transition (normal review never advances to D-merge).
- 2026-07-08 - Review by Claude using Claude Opus 4.8 (1M context): independently verified all 10 implementation surfaces against the plan (producer homes, §9/§10 distillation, byte-identical field names, no fixture lane, frontmatter phases unchanged, upstream-findings law intact). Confirmed both Codex findings as real low-severity report-consumer-edge gaps (evidence-basis fields omitted from §9/§10 render despite being synthesis-map inputs; `build-report.md` `## Verification` lacks the §9/§10 field-fidelity check its producer siblings have). Composed state `C-fix`; wrote `### Review - Claude` and held merge approval.
- 2026-07-08 - Review by Codex using GPT-5 Codex (current Codex session): found the implementation direction correct but moved the issue to `C-fix` for report-consumer verification/render tightening around sections 9/10 evidence-basis and named-field fidelity.
- 2026-07-08 - Repair by Codex using GPT-5 Codex (current Codex session): fixed both report-consumer addendum findings, verified the narrow framework lanes, and received a clean QA reviewer pass.
- 2026-07-07 - Scaffold created during series materialization.
- 2026-07-07 - Codex hydrated the implementation brief from the approved planning synthesis after the leaf entered `I-draft`.
- 2026-07-07 - Implementation synthesis: both consultants converged with no directional fork. Folded Claude's two live-surface wiring wrinkles into the brief as explicit edits (add two `report-build-method.md` synthesis-map rows; add `recon.md` to `build-report.md` validated inputs — both confirmed live), made the field-name-lock-once-and-grep invariant a binding preamble to the ordered structure, and added the field-drift / build-report-input-gap / synthesis-map-omission risks and their regression checks. Codex accepted both wrinkles and rejected the substrate-reroute alternative on evidence-locality grounds; no user choice remains.
