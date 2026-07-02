# Planning Brief

Parent seed: `issues/open/wire-lens-review.md`
Series: `issues/open/wire-lens-review/`
Phase: `03-blueprint-wiring`
Issue root: `issues/open/wire-lens-review/03-blueprint-wiring/05s-blueprint-lens-phases/`

## User Intent Snapshot

Insert the lens-client-review and mockups-refine phases after mockups-impeccable-audit in all four buildout blueprints and wire the final.html canon into design-components unchanged.

- Requested change: every website buildout and landing-page buildout blueprint gains the client feedback loop "exactly after the homepage mockup has been built" (operator's words), with the chosen, edited variant becoming "the de facto canon for the rest of the blueprint."
- Outcome sought: walking any of the four blueprints naturally produces the client-reviewed canonical homepage before component extraction begins.
- Why this matters now: this is the integration leaf that makes leaves 01-04 reachable from real projects; until it lands the whole series is dormant capability.
- Constraints and exclusions: technical-seo-fix and satellite-network untouched; no new schema fields unless planning proves the need; the loop ends only on operator say-so.
- Decision trigger: operator-locked in the series grill (rounds 2, 3, 5, 6 — including the final-round correction that advertising-landing-page IS in scope); remaining forks below.

## Observed Symptom

Blueprints jump from mockups-impeccable-audit straight to design-components with an out-of-band client pick and no feedback loop phase.

Concretely: `local-business-website.md` runs `mockups` (Phase 4b) → `mockups-content-verify` → `mockups-impeccable-audit` → `design-components` (Phase 4c) whose input is "Chosen variant HTML (client picks from Phase 4b)" at `chosen_variant_path: .../mockups/[project]/final.html`; the pick has no phase, no checkpoint contract, and no producer for `final.html`. `national-brand-website.md` and `ecommerce-website.md` share the structure; `advertising-landing-page.md` runs the same trio as phases 7-9 (`mockups`, `mockups-content-verify`, `mockups-impeccable-audit`) with its own `chosen_variant_path`. The mockups phase's own Deployment note ("Variants deployed to Cloudflare Pages for client preview") describes a mechanism the framework no longer owns and the Lens lane supersedes.

## Expected Behavior

Each blueprint carries the publish/review phase (operator checkpoint relaying the chosen variant and edits-done), the refine phase, the operator-gated re-review loop, and batch resolve at approval, with chosen_variant_path untouched downstream.

Fully expanded per blueprint:

1. `lens-client-review` phase (skill: `dev-lens-connector`) directly after `mockups-impeccable-audit`: doctor (partner YAML + mockup_host liveness with DNS prompt), provision, publish gallery + audited variants, report the review link. Checkpoint: the operator relays (a) the client's chosen variant and (b) edits-done, when the client has finished annotating.
2. `mockups-refine` phase (skill: `design-create-mockup`, refine subroutine): pull annotations (via the connector's pull step or as phase input — fork 2), refine the chosen variant into `final.html` + homepage-scoped content write-back + applied-annotations manifest; `verify/mockup-content-coverage` re-runs.
3. Loop: the canon is re-published to the client folder; if the client re-annotates, the operator sends the walk back through refine; only the operator's approval exits. On approval the connector batch-resolves the applied ids with one confirmation.
4. `design-components` (and every later phase) runs on today's contracts with `final.html` present at the already-referenced `chosen_variant_path`.

## Scope Of The Leaf

The four buildout blueprint files with their Phase Contracts rows, phase indexes, and ASCII flows, plus the framework docs rows this insertion requires.

Named surfaces:

- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- Each file's `phases:` frontmatter list, Phase Index table, ASCII flow diagram, per-phase sections, and blocking Phase Contracts coverage (verified by `.claude/workflow/scripts/contracts-verify.ts`).
- Docs: `framework-overview.md` blueprint descriptions and merge-time reference-index rows.

## Non-Goals

- No changes to `technical-seo-fix`, `satellite-network`, or any non-buildout blueprint.
- No changes to skill internals (leaves 03/04 own them) — this leaf only wires phases.
- No changes to design-components, compositions, development, or deployment phase contracts.
- No new state-machine states or workspace schema fields unless the loop provably cannot be expressed with existing checkpoint semantics.
- No client notification mechanics.

## Deliverables

- Two new phase entries (`lens-client-review`, `mockups-refine`) in each of the four blueprints with purpose, skill, inputs, outputs, checkpoint rules, and blocking Phase Contracts rows.
- Updated phase indexes, ASCII flows, and phase counts in each blueprint.
- Corrected/retired "Variants deployed to Cloudflare Pages for client preview" deployment note in the mockups phases.
- Loop semantics documented in the phase entries (checkpoint re-entry per fork 1).
- Contracts-verify passing across all four blueprints.

## Inputs Reviewed

- Parent seed `issues/open/wire-lens-review.md` with operator-locked decisions.
- Leaf 03 and leaf 04 briefs (the two skills' phase-facing contracts, including fork 2 of leaf 04 on blueprint-facing composition).
- Grounded surfaces under `## Grounding Anchors`.

## Findings

- Both blueprint families already model post-mockup verification insertion ("Insert explicit verification phases after lossy or fidelity-sensitive outputs" — local-business-website.md), so two inserted phases extend an established insertion pattern.
- Blueprint phase entries carry `Checkpoint: Yes/No`, and the orchestrator's checkpoint runbook (`interaction-checkpoints.md`) owns pre/mid/post-phase operator interaction — the operator-gated loop should be expressed with these existing semantics before any schema addition is considered (constraints lock this bias).
- `contracts-verify.ts` enforces blueprint phase-boundary contract coverage; every inserted phase needs verifier-compatible Phase Contracts rows or the framework verify gate fails.
- The `advertising-landing-page` blueprint enforces `validation/no-navigation` and has its own phase numbering (7-9 for the mockup trio) — insertion must respect per-blueprint numbering and validation quirks rather than assuming the website family's 4b/4c labels.
- The extension mechanism (`admin-select-extensions`, attach points) exists as an alternative vehicle for optional phases; the operator's language ("every website buildout ... needs the following phase") makes the phases mandatory, not extension-elective. Recorded as a rejected alternative for the consults to weigh only if they find hard evidence the operator wants optionality.

## Recommended Direction

Model the new entries on the existing checkpoint phases and keep every downstream phase input byte-stable.

Expanded: express the loop as checkpoint re-entry between the two phases (review checkpoint → refine → re-publish → same checkpoint) rather than new state-machine vocabulary; pin the two phase entries to the skill contracts leaves 03/04 shipped; and treat `chosen_variant_path` as a frozen contract — the leaf's whole downstream promise is that Phase 4c and later notice nothing except that `final.html` now exists.

## Decision Framing

Inherited settled decisions: insertion point after `mockups-impeccable-audit`; all four blueprints in one leaf; operator-gated loop; batch resolve at approval; canon at `chosen_variant_path`.

Open forks for the consults:

1. Loop expression: one `lens-client-review` phase whose checkpoint re-enters (phase stays current across rounds) vs an explicit review→refine→review phase pair with backward transition — must stay inside existing state-machine transitions (`state-machine.json`) if at all possible.
2. Annotation pull placement: inside the refine phase's inputs (connector pull invoked as phase prep) vs a distinct thin pull step in the review phase — follow leaf 04's fork-2 outcome.
3. Mockups-phase Deployment note: delete the Cloudflare Pages preview note vs rewrite it to point at the Lens lane — coordinate wording across all four files.
4. Phase naming per blueprint family: website family letters (4b2/4b3 vs new letters) and landing family numbering — keep names consistent cross-family (`lens-client-review`, `mockups-refine`) even if index labels differ.

## Detailed Checklist

- [ ] Per blueprint (repeat for all four files)
  - [ ] Add `lens-client-review` phase entry after `mockups-impeccable-audit`: skill `dev-lens-connector`, checkpoint Yes, inputs (audited variants, partner YAML presence), outputs (review-link report, published set), operator relay contract (chosen variant + edits-done).
  - [ ] Add `mockups-refine` phase entry: skill `design-create-mockup` refine subroutine, inputs (chosen variant, annotations snapshot), outputs (`final.html`, content write-back, applied-annotations manifest), followed by content-coverage re-verification per the family's verification insertion doctrine.
  - [ ] Encode the operator-gated loop per fork 1; document the exit condition (operator approval → batch resolve step).
  - [ ] Update `phases:` frontmatter, Phase Index table, ASCII flow, phase-count line.
  - [ ] Add blocking Phase Contracts rows for both phases; keep every existing row untouched.
  - [ ] Fix the mockups Deployment note per fork 3.
- [ ] Cross-cutting
  - [ ] Verify `chosen_variant_path` references are unchanged in all four files and downstream phases are byte-identical.
  - [ ] Respect advertising-landing-page's `validation/no-navigation` and numbering quirks.
  - [ ] `bun run` contracts-verify (via `framework:verify`) passes on all four blueprints.
  - [ ] `technical-seo-fix`, `satellite-network`, and all other blueprints byte-identical.
  - [ ] Docs: framework-overview blueprint blurbs updated; reference-index rows staged for merge-time maintenance.

## Acceptance Criteria

All four blueprints carry both phases with blocking Phase Contracts coverage, contracts-verify passes, and downstream phase inputs are unchanged.

Individually checkable:

1. Each of the four blueprint files contains both phase entries at the locked insertion point with checkpoint semantics and the loop documented.
2. Phase Contracts coverage exists for both new phases in each file and the contracts verifier passes.
3. `design-components` inputs and `chosen_variant_path` are textually unchanged in all four files.
4. Non-buildout blueprints are byte-identical.
5. A dry blueprint walk-through (phase list read) shows: mockups → content-verify → impeccable-audit → lens-client-review ⇄ mockups-refine → design-components.

## Constraints And Exclusions

technical-seo-fix and satellite-network untouched; no new schema fields unless planning proves the need; the loop ends only on operator say-so.

Inherited bindings: mandatory phases (not extensions); all four blueprints in scope including advertising-landing-page (final grill-round correction); the two skills are consumed exactly as leaves 03/04 shipped them.

## Done Means

An operator walking any of the four buildout blueprints is carried through publish → client annotation → refine → operator-approved canon as ordinary phases, and the rest of the blueprint runs exactly as it always did — now with a real `final.html`.

## Grounding Anchors

- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/workflow/orchestrator.md`
- `.claude/docs/reference-index.md`
- `issues/open/wire-lens-review.md` (parent seed)
- Sibling leaf briefs: `03p-mockup-refine-mode/planning/plan.md`, `04s-lens-connector-skill/planning/plan.md`

## Doc/Code Tensions

- The mockups phases' "Variants deployed to Cloudflare Pages for client preview" note describes a preview lane the framework does not implement and the Lens lane supersedes — this leaf must resolve the stale note (fork 3), not leave two contradictory preview stories in one file.
- The blueprints' "client picks from Phase 4b" input description implies a pick mechanism that never existed as a phase; the inserted phases make the description true and the wording should be tightened in the same pass.

## Addendum Log

- 2026-07-02: Materialized from parent seed `issues/open/wire-lens-review.md`; the pre-seed planning grill (6 AskUserQuestion rounds) resolved all material fuzz and its answers are integrated above as operator-locked decisions.
