# Position

This sibling remains a kept sibling with promotion criteria, not work absorbed by the refresh umbrella. Its runtime owner is still sibling-owned, so the current blueprint state is advisory until implementation lands.

# Recommended Direction

Carry an advisory Phase Contracts row on `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` for `development-render-verify` with reason_blocking_not_owned: owner created by issue P-draft-nav-rendering-layer. Promotion criterion: Runtime owner lands when the typed header/mobile-nav renderer and `nav-render-coverage` verifier are wired into every website-development blueprint. On promotion, make it blocking with enforced_by: test-verify, blocks_at_kind: verification-phase, and evidence `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`. Meta-skill upkeep gate: meta-update-skill-subroutines.

# Risks

The risk is treating advisory as optional. `contracts:verify` checks row shape, not whether the future owner exists, so the sibling implementer must promote the row in the same change that lands the owner. Expected malformed-row findings include unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion.

# Simpler Alternative

Keep the advisory row and promotion criterion in the planning brief now; defer the blocking-row promotion to this sibling's own implementation pass.

# Checklist

- [ ] planning/plan.md names `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` and `development-render-verify`.
- [ ] Required literals are present: enforced_by: test-verify, blocks_at_kind: verification-phase, evidence `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`, meta-skill upkeep gate meta-update-skill-subroutines.
- [ ] The advisory reason includes owner created by issue P-draft-nav-rendering-layer and Promotion criterion: before this sibling advances.

## Rebuttal Addendum

Codex's independent planning position is largely sound and I concede the three biggest framing moves. The points below tighten where Codex's position and my Phase Contracts position must agree before synthesis, and flag two gaps Codex's checklist would otherwise let through to implementation.

### Conceded: reuse `development-render-verify` instead of adding `nav-render-verify`

Codex is right, and the live blueprint surfaces prove it. `local-business-website.md` already defines phase 22 `development-render-verify` running `test-verify`, with handoffs `local-business-page-render-handoff` and `local-business-render-seo-validation-handoff`, and Phase Contracts row `PCC-LBW-903` already shaped as `enforced_by: test-verify, blocks_at_kind: verification-phase, blocks_at: development-render-verify, evidence: render-coverage.md` (`.claude/workspaces/website/blueprints/local-business-website.md`). Reusing that phase keeps the change inside the existing handoff, Phase Contracts row, and verification-phase model rather than creating a new phase that would require a new handoff row, a new state-machine transition, and four new Phase Contracts rows to satisfy `contracts-verify.ts` (`.claude/workflow/scripts/contracts-verify.ts`). Workstream 5 of the planning brief should be edited to "append `verify/nav-render-coverage` to the existing `development-render-verify` phase" before synthesis. My own Phase Contracts position becomes simpler under this framing: the advisory row sits next to `PCC-LBW-903`, and promotion replaces the evidence file rather than introducing a new row shape.

### Conceded: landing-page wiring must be conditional, not uniform

Codex's risk #1 lands on a real live-surface constraint. `advertising-landing-page.md:124` runs `validation/no-navigation`, and `advertising-landing-page.md:648` cites `.claude/skills/_shared/subroutines/validation/no-navigation.md` as a blueprint dependency. Wiring `verify/nav-render-coverage` uniformly into landing-pages would create a contract where a blueprint must simultaneously emit typed navigation and warn on navigation links — the two contracts cancel. The planning brief's Doc/Code Tensions section already flags this; the resolution must now flow into the Phase Contracts position as well. My advisory row on `advertising-landing-page.md` should be deleted entirely when landing-pages do not emit typed navigation, not merely "made conditional," because `contracts-verify.ts` treats an advisory row as a real surface that must promote on schedule (`.claude/workflow/scripts/contracts-verify.ts`). Synthesis should record the landing-page row as "conditional advisory: present iff the landing-page flow emits a typed header; otherwise the row is omitted and the exclusion is documented."

### Conceded: Strategy A and Strategy B are peers, not primary plus fallback

Codex is right that the brief's current wording — "falls back to inline rendering of the typed shape when the component library has not produced it" — quietly inverts the live `component-library-analysis.md` contract, which treats Strategy A (standalone components wired into the header) and Strategy B (hierarchical markup embedded inside the header) as equally valid satisfactions of the Navigation Coverage Contract (`.claude/skills/dev-build-astro/subroutines/phases/component-library-analysis.md`). The brief's findings already note this; Workstream 1 of the checklist needs to drop "falls back to inline" wording and instead say "renders Strategy A when the component map provides standalone nav components; renders Strategy B embedded typed markup otherwise." Missing or invalid input still fails at the existing upstream gates (`NAV_COVERAGE_FAILED` in `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md`; `NAV_PARITY_DRIFT` in `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`), and the renderer must not paper over an upstream failure by quietly emitting fewer panels than the spec declares.

### Refinement: pin the `blocks_at` literal, not just `blocks_at_kind`

Codex's checklist correctly names `enforced_by: test-verify, blocks_at_kind: verification-phase, evidence: .claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`, but it stops one literal short. The `PCC-LBW-903` precedent pairs `blocks_at_kind: verification-phase` with the explicit `blocks_at: development-render-verify` literal (`.claude/workspaces/website/blueprints/local-business-website.md`), and `contracts-verify.ts` validates the specific `blocks_at` literal against the phase set the blueprint defines via `CROSS_CHECK_MATRIX` (`.claude/workflow/scripts/contracts-verify.ts`). If implementation lands a promoted row carrying only `blocks_at_kind`, the verifier can fire `unknown-blocks-at-kind` or `enforced-by-mismatch`. The brief and both consultant positions must pin `blocks_at: development-render-verify` alongside the existing literals before synthesis closes Fork C.

### Refinement: verifier shape must satisfy `evidence-predicate-fail`, not just `evidence-not-on-disk`

Codex's risk #2 — that marker-only checks can pass while real nested labels and hrefs are missing — connects directly to my Phase Contracts position. The advisory row's evidence path `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md` must satisfy more than `evidence-not-on-disk`; it must satisfy `evidence-predicate-fail` (`.claude/workflow/scripts/contracts-verify.ts`), which means the verifier file's documented predicates must actually exercise the contract the row claims to enforce. A verifier that only checks `data-nav-panel-type` markers does not enforce typed rendering — it enforces marker presence. Synthesis should require the verifier to sample at least one label and one href per typed panel item against the source `_navigation-spec.json`, modeled on `verify/render-coverage.md`'s expected-content-string pattern but driven by the typed-nav data structure (`.claude/skills/test-verify/subroutines/verify/render-coverage.md`). Without this, the promoted blocking row would pass `contracts:verify` shape checks but enforce a weaker contract than the planning brief's acceptance criteria require.

### Refinement: meta-skill upkeep gate still fires under Codex's narrower path

Codex's narrower Fork C answer (append a subroutine, do not extend `render-coverage.md`, do not add a new phase) still triggers `meta-update-skill-subroutines` because adding `verify/nav-render-coverage` to `test-verify` is exactly the contract that meta-skill owns (`.claude/skills/meta-update-skill-subroutines/`). My brief's "meta-skill upkeep gate: meta-update-skill-subroutines" line must stay, and synthesis should explicitly route the implementation through that meta-skill rather than letting an implementer hand-edit `test-verify/SKILL.md`'s subroutines dispatch table. This is the upkeep gate Codex's checklist line "Add `verify/nav-render-coverage` to `test-verify/SKILL.md`" must be executed through, not around.

### Net effect on the Phase Contracts surface

Conceding the three big framing moves and applying the two refinements produces a Phase Contracts surface that is structurally cleaner than my pre-rebuttal position:

- Three blueprints (`local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`) carry the advisory row at the existing `development-render-verify` phase; the landing-page blueprint carries no row unless it actually emits typed navigation.
- Promotion replaces the advisory row at `PCC-LBW-903`'s sibling position with a blocking row using literals `enforced_by: test-verify`, `blocks_at_kind: verification-phase`, `blocks_at: development-render-verify`, and `evidence: .claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`.
- The evidence file's documented predicates must exercise typed-shape labels and hrefs, not only panel markers, so `evidence-predicate-fail` cannot fire post-promotion.
- The meta-skill upkeep gate `meta-update-skill-subroutines` remains the path through which `test-verify` gains the new subroutine.

These adjustments leave Codex's Fork A and Fork B positions intact while making the Phase Contracts row land cleanly against the live `contracts:verify` shape and the live blueprint phase model. No remaining fork between the two positions blocks synthesis.

## Addendum Log

- 2026-05-23: Claude planning rebuttal addendum written against Codex's independent planning position in `planning/codex.md`. Read `planning/plan.md`, `planning/claude.md`, and Codex's independent position. Did not read Codex's rebuttal addendum. Spot-verified live framework surfaces cited by Codex: `development-render-verify` phase 22 plus PCC-LBW-903 in `.claude/workspaces/website/blueprints/local-business-website.md`, and `validation/no-navigation` lane at line 124 of `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`. Conceded Forks A/C reuse path and landing-page conditional gate; refined Phase Contracts literals to pin `blocks_at: development-render-verify` and tied `evidence-predicate-fail` risk to the verifier's label/href sampling shape.
- 2026-05-22: Claude planning position refreshed by I-ready-refresh-sibling-plans; rebuttal addendum reset because the independent position now references the merged Phase Contracts surface.
- 2026-05-20 — Initial independent planning position written from `planning/plan.md` and live framework surfaces (`design-create-compositions/kit/contracts.md`, `design-create-components/{SKILL.md, kit/contracts.md, subroutines/analysis/gap-analysis.md, subroutines/build/component-construction.md}`, `dev-build-astro/{SKILL.md, kit/pattern-layout-template.astro, libraries/islands-patterns.md, subroutines/phases/{content-extraction.md, component-library-analysis.md, whole-skill-default.md}}`, `test-verify/{SKILL.md, subroutines/verify/{component-coverage.md, render-coverage.md}}`, all four website-development blueprints). Did not read `codex.md` per the standard review sequence.
