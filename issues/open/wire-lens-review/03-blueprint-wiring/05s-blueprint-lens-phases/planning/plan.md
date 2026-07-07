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
- Decision trigger: operator-locked in the series grill (rounds 2, 3, 5, 6 — including the final-round correction that advertising-landing-page IS in scope); all planning forks resolved in synthesis below.

## Observed Symptom

Blueprints jump from mockups-impeccable-audit straight to design-components with an out-of-band client pick and no feedback loop phase.

Concretely: `local-business-website.md` runs `mockups` (Phase 4b) → `mockups-content-verify` → `mockups-impeccable-audit` → `design-components` (Phase 4c) whose input is "Chosen variant HTML (client picks from Phase 4b)" at `chosen_variant_path: .../mockups/[project]/final.html`; the pick has no phase, no checkpoint contract, and no producer for `final.html`. `national-brand-website.md` and `ecommerce-website.md` share the structure; `advertising-landing-page.md` runs the same trio as phases 7-9 (`mockups`, `mockups-content-verify`, `mockups-impeccable-audit`) with its own `chosen_variant_path`. The mockups phase's own Deployment note ("Variants deployed to Cloudflare Pages for client preview") describes a mechanism the framework no longer owns and the Lens lane supersedes.

## Expected Behavior

Each blueprint carries the publish/review phase (operator checkpoint relaying the chosen variant and edits-done), the refine phase, the operator-gated re-review loop, and batch resolve at approval, with chosen_variant_path untouched downstream.

Fully expanded per blueprint:

1. `lens-client-review` phase (skill: `dev-lens-connector`, checkpoint: true) directly after `mockups-impeccable-audit`: ordered subroutines `connectors/doctor` → `connectors/provision` → `connectors/publish`; report the review link. Checkpoint: the operator relays (a) the client's chosen variant and (b) edits-done; the orchestrator then dispatches the current phase's skill with `subroutines: [connectors/pull]` (legal under the later-phase-only gate rule), and the checkpoint resolves.
2. `mockups-refine` phase (skill: `design-create-mockup`, checkpoint: true, subroutine `phases/whole-skill-mockup-refine`): refine the chosen variant into `final.html` + page-scoped content write-back + appended `_applied-annotations.json` round block; content coverage re-runs as the subroutine's internal BLOCKING step. The refine handoff carries `options.parallel_override` (non-empty `reason`, `authorized_by`, `applies_to_round`) because the skill is a batching parallelizable skill and the validator refuses non-batch partitions otherwise.
3. Loop: at the `mockups-refine` post-phase checkpoint the operator either sends the walk backward to `lens-client-review` (state-machine-sanctioned "return to previous phase"; the whole review phase re-runs — doctor/provision idempotent, publish takes the refined canon) or approves. On approval the orchestrator collects one batch confirmation and dispatches `dev-lens-connector` with `subroutines: [connectors/resolve]`, `applied_annotations_path`, `resolve_confirmed: true`, then advances. Every round exits at the refine checkpoint — including a client-confirmation republish round, whose refine pass simply records all-`already_applied` dispositions.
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
- No changes to skill internals (leaves 03/04 own them) — this leaf only wires phases. In particular, no edits to `design-create-mockup`'s manifest to accommodate the refine spawn; the handoff-level `options.parallel_override` is the accepted mechanism.
- No changes to design-components, compositions, development, or deployment phase contracts.
- No new state-machine states or workspace schema fields — planning proved the loop is expressible with the existing backward transition plus checkpoint gate semantics.
- No client notification mechanics.
- No third verification phase after refine — the refine subroutine's internal blocking `verify/mockup-content-coverage` re-run already satisfies the family's verification-insertion doctrine.

## Deliverables

- Two new phase entries (`lens-client-review`, `mockups-refine`) in each of the four blueprints with purpose, skill, inputs, outputs, checkpoint rules, loop semantics, and blocking Phase Contracts rows.
- Updated phase indexes, ASCII flows, and phase counts in each blueprint, with a stale-reference sweep for shifted labels.
- Retired "Variants deployed to Cloudflare Pages for client preview" story everywhere it appears (deployment notes, ASCII diagrams, key-rule prose), replaced by one shared Lens-lane sentence.
- Phase Contracts rows: stale rows edited in place (ids and evidence paths preserved where the row survives), new boundary rows with fresh sequential ids.
- Contracts-verify passing across all four blueprints.

## Inputs Reviewed

- Parent seed `issues/open/wire-lens-review.md` with operator-locked decisions.
- Leaf 03 and leaf 04 briefs (the two skills' phase-facing contracts, including fork 2 of leaf 04 on blueprint-facing composition).
- Both consultant positions and both rebuttal addendums (`planning/claude.md`, `planning/codex.md`); Codex's additional rebuttal-of-rebuttal addendum, which concedes the override path, the id-stable row rewrite, and the refine-checkpoint exit.
- Grounded surfaces under `## Grounding Anchors`.

## Findings

- Both blueprint families already model post-mockup verification insertion ("Insert explicit verification phases after lossy or fidelity-sensitive outputs" — local-business-website.md), so two inserted phases extend an established insertion pattern.
- The state machine sanctions "Can return to previous phase if issues found" (`.claude/workflow/state-machine.json`) and the post-phase checkpoint gate blocks only Skill invocations targeting a *later* blueprint phase, clearing solely on explicit operator approval (`.claude/workflow/orchestrator/interaction-checkpoints.md`). Together these express the whole operator-gated loop with existing vocabulary; current-phase and earlier-phase skill dispatches (pull, resolve) are legal while a gate is pending.
- `design-create-mockup` is `parallelizable: true` with `unit_execution.batching` and `allowed_prep` limited to `prep/variant-planner` / `prep/page-planner` (`.claude/skills/design-create-mockup/SKILL.md`); `validate-parallel-execution.ts` blocks any spawn whose subroutines fall outside `batch/*`, `units/*`, or allowed prep with `PARALLEL_EXECUTION_MANDATE_VIOLATION` unless the handoff carries a valid `options.parallel_override` — and omitting the subroutines array does not escape, because the hook infers them back from the blueprint phase entry.
- The contracts coverage checker requires every frontmatter phase classified exactly once and known phase names, but does not verify boundary adjacency (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`) — so stale rows would stay verifier-legal while narrating a boundary that no longer exists. Three existing rows per the local-business pattern become false after insertion: the audit→components handoff row, the page-assembly fidelity-source row naming the audit phase as producer of `final.html`, and the parallel-spawn row asserting audit→components adjacency.
- `connectors/publish` halts typed with `UPLOAD_COMMAND_UNAVAILABLE` until leaf 06 ships the upload command (`.claude/skills/dev-lens-connector/SKILL.md`) — the phases can be wired structurally now; a live walk is gated on leaf 06.
- The `advertising-landing-page` blueprint enforces `validation/no-navigation`, has its own phase numbering (7-9 for the mockup trio), and uniquely produces `_preview-links.md` — insertion needs a per-file fit pass, not a four-way paste.
- The extension mechanism (`admin-select-extensions`) was weighed and rejected: the operator's language makes the phases mandatory, not extension-elective.

## Judge Synthesis

Both consultants converged on the skeleton independently: same two phase names at the same insertion point in all four files, connector trio for review, refine mode for the canon, existing checkpoint mechanics, `chosen_variant_path` byte-stable, Cloudflare story retired, no third verify phase. Four real forks were arbitrated on evidence:

1. **Loop expression** — Claude's explicit review→refine pair with the state-machine backward transition, both phases `checkpoint: true`. Codex's "same phase stays current" wording conceded in rebuttal; its exit-geometry gap (approval at the review checkpoint would queue a refine phase with nothing to refine) resolved by pinning exit at the refine checkpoint. A confirmation republish is an ordinary loop round whose refine pass records all-`already_applied` dispositions — no special approval-at-review branch exists.
2. **Refine spawn validity** — Codex's finding (validator block) adopted; Claude's resolution locked: handoff-level `options.parallel_override`, documented verbatim in the phase entry, no skill-internal edits. Implementation must prove the exact accepted handoff JSON against the live validator.
3. **Phase Contracts rows** — Codex's semantic-truth argument adopted over Claude's byte-identical stance, bounded by Claude's diff conditions: surviving rows edited in place preserving failure-code ids and evidence paths; only genuinely new boundary rows get fresh sequential ids. The prior checklist lock "keep every existing row untouched" is amended by this synthesis (it was leaf detail, not operator-locked).
4. **Pull placement** — Claude's checkpoint-resolution contract adopted (Codex conceded): pre-phase validation stays verification-only; pull is a current-phase connector dispatch after the operator relays edits-done, producing `annotations_path` before refine's pre-phase validation runs.

Residual verification obligation (not a fork): the pretool hook's actual phase-attribution behavior for the pull and resolve dispatches must be confirmed during implementation planning; documented fallback if resolve is misattributed at the refine gate — route close-out through a re-entry of `lens-client-review` with `subroutines: [connectors/resolve]`.

## Decision

Insert `lens-client-review` (dev-lens-connector; doctor→provision→publish; checkpoint resolves via operator relay + pull dispatch) and `mockups-refine` (design-create-mockup; `phases/whole-skill-mockup-refine` with `options.parallel_override`; checkpoint is the loop decision point) after `mockups-impeccable-audit` in all four buildout blueprints. Loop backward via the existing state-machine transition; exit only at the refine checkpoint via operator approval → one batch confirmation → `connectors/resolve` dispatch → advance to `design-components`. Edit the three stale Phase Contracts rows in place, add three new boundary rows per file with fresh ids, keep every downstream phase input byte-stable, and replace the Cloudflare preview story with one shared Lens-lane sentence. Acceptance is structural (contracts-verify green, dry walk-through reads correctly); live-publish acceptance is leaf 06's.

New frontmatter per file (canonical names identical across families; index labels follow each family's local scheme):

```yaml
  - name: lens-client-review
    skill: dev-lens-connector
    checkpoint: true
    subroutines:
      - connectors/doctor
      - connectors/provision
      - connectors/publish
  - name: mockups-refine
    skill: design-create-mockup
    checkpoint: true
    subroutines:
      - phases/whole-skill-mockup-refine
```

## Detailed Checklist

- [ ] Per blueprint (×4: local-business, national-brand, ecommerce, advertising-landing-page)
  - [ ] Insert the two frontmatter phase entries (block above) after `mockups-impeccable-audit`, preserving family-specific fields untouched.
  - [ ] Write the `lens-client-review` per-phase section: purpose, skill, checkpoint Yes, inputs (audited variants dir, partner YAML presence), outputs (review link report, `_lens-review/round-NNN/publish.json`), checkpoint contract (operator relays chosen variant + edits-done → orchestrator dispatches `connectors/pull` → gate resolves → refine spawns with `chosen_variant_path` [relayed variant round 1, `final.html` round N] and `annotations_path` [pull's reported path]), loop-round note (re-entry re-runs the whole phase; doctor/provision idempotent; publish takes the refined canon), and the explicit `UPLOAD_COMMAND_UNAVAILABLE` leaf-06 dependency note with no fallback transport.
  - [ ] Write the `mockups-refine` per-phase section: purpose, skill + `phases/whole-skill-mockup-refine`, checkpoint Yes, inputs (`chosen_variant_path` round-1/round-N rule, `annotations_path`, content/design-system/output paths), the documented `options.parallel_override` shape (reason, authorized_by, applies_to_round) the orchestrator constructs deterministically, outputs (`final.html`, content write-back, `_applied-annotations.json`), internal blocking content-coverage re-run noted, checkpoint contract (loop backward to `lens-client-review` vs approve → one batch confirmation → `connectors/resolve` dispatch with `applied_annotations_path` + `resolve_confirmed: true` → advance).
  - [ ] Phase Contracts: edit the stale audit→components handoff row in place to `mockups-impeccable-audit → lens-client-review` (id and evidence path preserved); retarget the page-assembly fidelity-source row and the parallel-spawn row to name `mockups-refine` as the `final.html` producer (ids preserved); add `lens-client-review → mockups-refine` and `mockups-refine → design-components` blocking rows with fresh sequential ids in the file's namespace.
  - [ ] Update `phases:` order, Phase Index rows + renumbering, ASCII flow (insert `lens-client-review ⇄ mockups-refine` between audit and design-components), phase-count lines.
  - [ ] Replace the Cloudflare-Pages preview claim in the Deployment note, ASCII diagram, and any key-rule prose with the shared sentence: client preview and annotation happen in the `lens-client-review` phase via the partner mockup host (Lens); variants are not deployed separately for preview.
  - [ ] Tighten "client picks from Phase 4b" wording where it can be done without touching the `design-components` input list itself; otherwise leave and record the tension.
  - [ ] Grep the file for every shifted phase number/label and stale "Cloudflare Pages" / "client picks" references.
- [ ] Cross-cutting
  - [ ] Confirm `chosen_variant_path` lines are byte-identical in all four files; diff `design-components` and later phase sections against HEAD to prove downstream is untouched.
  - [ ] Respect `validation/no-navigation` and `_preview-links.md` quirks in advertising-landing-page; per-file fit pass, not a blind paste.
  - [ ] Prove the `mockups-refine` handoff (with `options.parallel_override`) is accepted by `validate-parallel-execution` — document the exact accepted handoff JSON in the implementation plan with a validator test.
  - [ ] Verify the pretool hook's phase-attribution behavior for the pull dispatch (review gate pending) and resolve dispatch (refine gate pending); if resolve is misattributed, adopt the documented fallback (re-enter `lens-client-review` with `subroutines: [connectors/resolve]`).
  - [ ] Run the contracts verifier (`framework:verify` lane) — expect zero `unclassified-phase` / `unknown-phase` / duplicate-failure-code findings on all four files.
  - [ ] Byte-diff `technical-seo-fix`, `satellite-network`, and all non-buildout blueprints.
  - [ ] Docs: update `framework-overview.md` blueprint blurbs; decide the example-diagram question explicitly during implementation planning; stage reference-index rows for the four blueprint files' changed purposes.

## Acceptance Criteria

All four blueprints carry both phases with blocking Phase Contracts coverage, contracts-verify passes, and downstream phase inputs are unchanged. Acceptance is structural; a live Lens publish walk is out of scope until leaf 06 ships the upload command.

Individually checkable:

1. Each of the four blueprint files contains both phase entries at the locked insertion point with checkpoint semantics, the loop, the exit contract, and the parallel-override documentation.
2. Phase Contracts coverage exists for both new phases in each file: three boundary rows present, stale rows retargeted with ids/evidence preserved, and the contracts verifier passes with no duplicate failure codes.
3. `design-components` inputs and `chosen_variant_path` are textually unchanged in all four files.
4. Non-buildout blueprints are byte-identical.
5. A dry blueprint walk-through (phase list read) shows: mockups → content-verify → impeccable-audit → lens-client-review ⇄ mockups-refine → design-components, with exit only at the refine checkpoint.
6. No "Cloudflare Pages" preview claim remains in any of the four files.

## Constraints And Exclusions

technical-seo-fix and satellite-network untouched; no new schema fields (planning confirmed none are needed); the loop ends only on operator say-so.

Inherited bindings: mandatory phases (not extensions); all four blueprints in scope including advertising-landing-page (final grill-round correction); the two skills are consumed exactly as leaves 03/04 shipped them — no skill-internal edits, including no manifest change to accommodate the refine spawn.

## Done Means

An operator walking any of the four buildout blueprints is carried through publish → client annotation → refine → operator-approved canon as ordinary phases, and the rest of the blueprint runs exactly as it always did — now with a real `final.html`.

## Grounding Anchors

- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/workflow/state-machine.json`
- `.claude/workflow/orchestrator/interaction-checkpoints.md`
- `.claude/hooks/validation/validate-parallel-execution.ts`
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/skills/dev-lens-connector/SKILL.md`
- `.claude/skills/design-create-mockup/SKILL.md`
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`
- `.claude/workflow/orchestrator.md`
- `.claude/docs/reference-index.md`
- `issues/open/wire-lens-review.md` (parent seed)
- Sibling leaf briefs: `03p-mockup-refine-mode/planning/plan.md`, `04s-lens-connector-skill/planning/plan.md`

## Doc/Code Tensions

- The mockups phases' "Variants deployed to Cloudflare Pages for client preview" note (and its echoes in ASCII diagrams and key-rule prose) describes a preview lane the framework does not implement and the Lens lane supersedes — this leaf retires it everywhere with one shared replacement sentence.
- The blueprints' "client picks from Phase 4b" input description implies a pick mechanism that never existed as a phase; the inserted phases make the description true and the wording is tightened in the same pass where it does not touch the frozen input list.
- Three existing Phase Contracts rows per file assert an audit→components adjacency and audit-phase `final.html` production that become false after insertion; the coverage checker cannot catch this (no adjacency verification), so the synthesis mandates the in-place retarget rather than trusting verifier silence.
- `connectors/publish` halts `UPLOAD_COMMAND_UNAVAILABLE` until leaf 06 — blueprint prose must name the dependency rather than imply the walk is live-runnable today.

## Addendum Log

- 2026-07-02: Materialized from parent seed `issues/open/wire-lens-review.md`; the pre-seed planning grill (6 AskUserQuestion rounds) resolved all material fuzz and its answers are integrated above as operator-locked decisions.
- 2026-07-07: Planning synthesis: all four forks resolved (explicit checkpointed phase pair with backward-transition loop and refine-checkpoint exit; pull in the review checkpoint-resolution contract; parallel_override locked for the refine spawn; stale Phase Contracts rows retargeted in place with ids preserved — amending the prior "keep every existing row untouched" checklist line); acceptance split into structural (this leaf) vs live publish (leaf 06).
