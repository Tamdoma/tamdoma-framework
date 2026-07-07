# Position

This leaf should wire Lens as mandatory buildout blueprint structure, not as an optional extension or a side-channel note. The live blueprints still move directly from `mockups-impeccable-audit` to `design-components`, and `development-page-assembly` still consumes `/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/final.html`; the planning target is therefore a chain repair, not a new downstream contract (`.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`).

The correct shape is two inserted phases in all four buildout blueprints, immediately after `mockups-impeccable-audit`: `lens-client-review` followed by `mockups-refine`. `lens-client-review` should be the Lens loop hub through `dev-lens-connector`; `mockups-refine` should be the design-side canon producer through `design-create-mockup` refine mode. This preserves the downstream promise that `design-components` and later phases see the same `chosen_variant_path`, only now that path is produced by an ordinary phase (`.claude/skills/dev-lens-connector/SKILL.md`; `.claude/skills/design-create-mockup/SKILL.md`; `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`).

The planning brief's fork about the loop should resolve toward existing checkpoint and same-phase follow-up mechanics, not new lifecycle states. The orchestrator already treats `checkpoint: true` as a hard user gate, and handoff `subroutines` arrays can target exact ordered connector operations while later same-phase dispatches may target pull or resolve as follow-up work (`.claude/workflow/orchestrator/interaction-checkpoints.md`; `.claude/workflow/skill-shape-contract.md`; `.claude/workflow/orchestrator/handoff-schema.md`).

The one serious implementation constraint is `mockups-refine`: `design-create-mockup` is a `parallelizable: true` skill with `unit_execution.batching`, while the refine route is a single `phases/whole-skill-mockup-refine` pass. The live validator blocks unit-execution skills unless they enter `batch/*`, `units/*`, allowed `prep/*`, or carry a valid `options.parallel_override`; the implementation plan must choose and test a hook-valid handoff shape for this phase before declaring the blueprint walk runnable (`.claude/hooks/validation/validate-parallel-execution.ts`; `.claude/skills/design-create-mockup/SKILL.md`).

# Recommended Direction

Implement this as a narrow blueprint rewrite with three hard invariants.

First, insert the same phase names in all four files:

- `lens-client-review`: `skill: dev-lens-connector`, `checkpoint: true`, with initial ordered targets `connectors/doctor`, `connectors/provision`, `connectors/publish`. This phase publishes the audited variants or refined canon and pauses for operator relay of client choice, edits-done, and final approval. Follow-up invocations inside the same active phase should use `connectors/pull` after client edits and `connectors/resolve` only after operator approval; do not make pull/resolve hidden behavior inside the refine skill (`.claude/skills/dev-lens-connector/SKILL.md`; `.claude/skills/dev-lens-connector/subroutines/connectors/pull.md`; `.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md`).
- `mockups-refine`: `skill: design-create-mockup`, producing `final.html` and `_applied-annotations.json` from the chosen variant plus the durable Lens annotation snapshot. The phase must preserve layout identity, use one shared replacement string for HTML and writer deliverable edits, and re-run content coverage as the refine subroutine requires (`.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`).

Second, keep the chain byte-stable after refine. Do not rename `design-components`, do not change its selected `prep/compute-batch-assignments` target, and do not change `development-page-assembly`'s `chosen_variant_path`. Instead, update predecessor wording and Phase Contracts so the final HTML source is now `mockups-refine`, not the audit phase or an out-of-band client pick (`.claude/workflow/skill-dependencies.yaml`; `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`).

Third, retire the stale preview story everywhere it appears. The current blueprint prose says variants deploy to Cloudflare Pages or equivalent preview hosting; the connector contract says Lens mockup hosts are served by the Lens lane, with no widget injection and no CSP meta added by the framework. The rewrite should say the review set is published through Lens and should not preserve the old Cloudflare Pages wording as an alternate lane (`.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`; `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`).

For Phase Contracts, replace each direct `mockups-impeccable-audit -> design-components` row with a three-row handoff chain, using each blueprint's existing prefix and failure-code namespace:

- `mockups-impeccable-audit -> lens-client-review`
- `lens-client-review -> mockups-refine`
- `mockups-refine -> design-components`

Also update long-range fidelity and parallel-spawn rows that currently name `mockups-impeccable-audit` as the immediate source for the canonical mockup path, because `mockups-refine` becomes the producer of `final.html` (`.claude/workflow/scripts/contracts-verify.ts`; `.claude/hooks/validation/validate-parallel-execution.ts`).

# Risks

- **Hook-blocked refine phase:** A naive `subroutines: [phases/whole-skill-mockup-refine]` handoff can trigger `PARALLEL_EXECUTION_MANDATE_VIOLATION` because `design-create-mockup` has unit-execution batching. The implementation plan must either encode a valid `options.parallel_override` at handoff construction or first make the route validator-approved with explicit tests; simply writing the phase into blueprint frontmatter is not enough (`.claude/hooks/validation/validate-parallel-execution.ts`; `.claude/workflow/orchestrator/handoff-schema.md`).
- **Upload dependency honesty:** `connectors/publish` intentionally halts with `UPLOAD_COMMAND_UNAVAILABLE` until the later upload command lands. This leaf should still wire the phase structurally, but it must not invent an upload fallback or claim live publish acceptance before leaf 06 supplies the command (`.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`; `issues/open/wire-lens-review/SERIES.md`).
- **Silent auto-advance risk:** If `mockups-refine` is non-checkpointed and the review loop is not documented as an operator-gated same-phase follow-up, the blueprint can advance to `design-components` after one refine even when the client has more annotations. The phase prose and user checkpoint list must make the operator approval exit explicit (`.claude/workflow/orchestrator/interaction-checkpoints.md`).
- **Contract row drift:** The contracts verifier checks phase names, evidence paths, artifact pairing, and duplicate failure codes. Adding two phases in four large blueprints without rewriting the adjacent Phase Contracts rows will fail verification or leave stale evidence in place (`.claude/workflow/scripts/contracts-verify.ts`).
- **Landing-page divergence:** `advertising-landing-page` has no IA/wireframe phase, includes no-navigation validation, uses different phase numbering, and caps static variants differently. Copying website-family wording into it will create false contracts even if the phase names match (`.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`).
- **Documentation scope creep:** Updating framework-overview and reference-index rows is appropriate, but this leaf should not rewrite unrelated docs or normalize the whole blueprint prose while touching these files (`.claude/docs/framework-overview.md`; `.claude/docs/reference-index.md`).

# Simpler Alternative

The smallest viable alternative is to add only prose under the existing `mockups` and `design-components` sections saying that the operator may use Lens before selecting a variant. I do not recommend it. The frontmatter phase list is what the orchestrator walks, and Phase Contracts are what `contracts:verify` parses; prose-only Lens guidance would preserve the same broken runtime shape where no phase owns publish, pull, refine, or resolve (`.claude/workflow/scripts/contracts-verify.ts`; `.claude/workflow/orchestrator.md`).

The simpler acceptable implementation is a mechanical, pattern-matched blueprint rewrite:

1. Insert the two phases in frontmatter.
2. Add compact phase sections and phase-index rows.
3. Rewrite only the adjacent workflow diagram / handoff / checkpoint / stale preview text necessary to make the sequence truthful.
4. Rewrite only affected Phase Contracts rows.
5. Run the targeted and broad verification gates.

That keeps the leaf small without pretending the Lens loop can live outside the blueprint.

# Checklist

- [ ] Pre-implementation validation
  - [ ] Confirm all four target blueprints still contain `mockups-impeccable-audit` immediately followed by `design-components`.
  - [ ] Confirm `dev-lens-connector` exposes `connectors/doctor`, `connectors/provision`, `connectors/publish`, `connectors/pull`, and `connectors/resolve`.
  - [ ] Confirm `design-create-mockup` exposes `phases/whole-skill-mockup-refine`.
  - [ ] Prove the planned `mockups-refine` handoff is accepted by `validate-parallel-execution`; document the exact accepted shape in the implementation plan.
- [ ] Blueprint insertion, repeated in all four files
  - [ ] Add `lens-client-review` after `mockups-impeccable-audit`.
  - [ ] Add `mockups-refine` after `lens-client-review`.
  - [ ] Keep `design-components` and later phase names unchanged.
  - [ ] Preserve `development-page-assembly.inputs.chosen_variant_path` exactly.
  - [ ] Preserve non-buildout blueprints byte-identical.
- [ ] `lens-client-review` phase content
  - [ ] Initial ordered connector path: doctor, provision, publish.
  - [ ] Required operator relay: chosen variant plus edits-done before refine handoff.
  - [ ] Same-phase follow-up path: pull annotations into `_lens-review/round-NNN/annotations.json`.
  - [ ] Final approval path: resolve applied annotations from `_applied-annotations.json`.
  - [ ] Explicit `UPLOAD_COMMAND_UNAVAILABLE` dependency note, without any fallback transport.
- [ ] `mockups-refine` phase content
  - [ ] Inputs: chosen variant or prior `final.html`, durable `annotations_path`, content path, output path, design system path.
  - [ ] Output: `final.html` beside the variants and `_applied-annotations.json` beside it.
  - [ ] Checkpoint or handoff prose makes operator approval the only loop exit.
  - [ ] Content write-back and content coverage re-run are named.
  - [ ] Hook-valid parallel override or accepted dispatch shape is included where the runtime handoff will need it.
- [ ] Phase Contracts and verifier alignment
  - [ ] Replace each direct audit-to-components handoff row with audit-to-review, review-to-refine, and refine-to-components rows.
  - [ ] Update page-assembly fidelity source rows to name `mockups-refine` as the producer of canonical mockup fidelity.
  - [ ] Update parallel-spawn rows so their producer/consumer pair reflects the new immediate handoff to `design-components`.
  - [ ] Keep evidence paths on disk and failure codes unique across every blueprint.
- [ ] Prose and diagrams
  - [ ] Update phase counts and phase-index rows.
  - [ ] Update ASCII diagrams only around the design group path.
  - [ ] Replace "Cloudflare Pages preview" language with Lens review publishing language.
  - [ ] Preserve landing-page-specific constraints, especially no-navigation validation and variant scope.
- [ ] Verification
  - [ ] Run `bun run contracts:verify`.
  - [ ] Run `bun run framework:verify` unless the implementation plan narrows verification with an explicit reason.
  - [ ] Run a text check that `technical-seo-fix`, `satellite-network`, and unrelated blueprints are unchanged.
  - [ ] Run a targeted check that all four blueprints contain the expected phase order: `mockups`, `mockups-content-verify`, `mockups-impeccable-audit`, `lens-client-review`, `mockups-refine`, `design-components`.

## Rebuttal Addendum

Claude's position strengthens the plan on several fork details, and synthesis should adopt those details rather than preserve my looser wording.

First, I agree that the loop should be written as two normal checkpointed phases with an explicit backward return from `mockups-refine` to `lens-client-review`, not as a vague "same phase stays current" loop. The state machine already permits returning to a previous phase when issues are found, and the checkpoint gate blocks later-phase invocations until explicit approval, so the review/refine cycle can be described with existing phase vocabulary (`.claude/workflow/state-machine.json`; `.claude/workflow/orchestrator/interaction-checkpoints.md`).

Second, I agree that annotation pull belongs in the `lens-client-review` phase's checkpoint-resolution contract. Pre-phase validation is verification and input gathering, while `connectors/pull` is the connector-owned producer of `_lens-review/round-NNN/annotations.json`; refine should receive that file as an already-produced `annotations_path`, not spawn the connector as hidden prep (`.claude/workflow/orchestrator/interaction-checkpoints.md`; `.claude/skills/dev-lens-connector/SKILL.md`).

Third, I agree with rewriting, not merely deleting, stale preview prose. The four live blueprints contain Cloudflare preview language in diagrams, deployment notes, and key-rule prose, so the implementation checklist should replace those claims with Lens review publishing wherever the preview story appears (`.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`).

Fourth, I agree there should be no third explicit verify phase after `mockups-refine`. The refine subroutine already re-runs `test-verify/verify/mockup-content-coverage` as a blocking step, so the blueprint phase should name that internal blocking verification rather than add another phase beyond the two-phase deliverable this leaf is scoped to (`.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`).

My first material objection is that Claude's proposed frontmatter for `mockups-refine` is not sufficient as written. `design-create-mockup` is `parallelizable: true` with `unit_execution.batching`, and the skill-shape contract says non-batch partitions such as `phases/*` are refused before spawn unless the handoff carries a valid `options.parallel_override`; the live validator implements that rule. Synthesis must keep an explicit implementation-planning item to prove the exact hook-valid handoff shape for `phases/whole-skill-mockup-refine`, because simply adding `subroutines: [phases/whole-skill-mockup-refine]` to blueprint frontmatter can hit `PARALLEL_EXECUTION_MANDATE_VIOLATION` (`.claude/skills/design-create-mockup/SKILL.md`; `.claude/workflow/skill-shape-contract.md`; `.claude/hooks/validation/validate-parallel-execution.ts`; `.claude/workflow/orchestrator/handoff-schema.md`).

My second material objection is to leaving the old Phase Contracts rows byte-identical. Claude is right that the parser is coverage-oriented and does not enforce adjacency, but the framework docs define Phase Contracts as the place where cross-phase promises name the enforcement layer before downstream relies on them. The existing rows still say `mockups-impeccable-audit` hands directly to `design-components`, supplies page-assembly fidelity, and triggers the parallelizable design-components handoff; after this leaf, `mockups-refine` is the producer of the canonical `final.html`, so those rows would become verifier-legal but semantically false (`.claude/docs/framework-overview.md`; `.claude/hooks/infrastructure/phase-contracts-coverage.ts`; `.claude/workflow/scripts/contracts-verify.ts`).

The smallest safe synthesis on Phase Contracts is therefore not "leave old rows untouched." It is: reuse or replace the stale audit-to-components handoff row as the audit-to-review row, add review-to-refine and refine-to-components rows, and retarget the long-range fidelity and parallel-spawn rows to `mockups-refine` wherever they describe the canonical mockup producer. That may change more row text than Claude prefers, but it prevents the blueprint from carrying a durable contradiction while still keeping the edit local to the affected contract rows (`.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`).

Finally, Claude's resolve-dispatch idea is good but needs the same hook proof as pull. If implementation planning confirms that a `dev-lens-connector` resolve invocation during the `mockups-refine` checkpoint is not blocked or misattributed, use it; otherwise, route final approval back through `lens-client-review` for the `connectors/resolve` close-out before advancing to `design-components`. The plan should record that as a verification obligation, not leave the orchestrator to improvise at runtime (`.claude/workflow/orchestrator/interaction-checkpoints.md`; `.claude/skills/dev-lens-connector/SKILL.md`).

## Rebuttal-of-Rebuttal Addendum

Claude's rebuttal usefully collapses two disputes, and synthesis should take the collapsed version.

First, I agree the `mockups-refine` dispatch should now be planned as a handoff-level `options.parallel_override`, not left as an open "override or manifest change" fork. The live validator accepts a non-empty `reason`, `authorized_by`, and `applies_to_round` override by emitting an auditable notice, while changing `design-create-mockup` internals would violate this leaf's non-goal because the skill already declares only `prep/variant-planner` and `prep/page-planner` as allowed prep for its batching lane (`.claude/hooks/validation/validate-parallel-execution.ts`; `.claude/workflow/orchestrator/handoff-schema.md`; `.claude/skills/design-create-mockup/SKILL.md`). The synthesized plan should therefore lock the override path and require a validator proof of the exact handoff JSON, with no skill-internal edit in this leaf.

Second, I agree with Claude's diff-bounding condition on Phase Contracts. My prior objection was about semantic truth, not id churn: the old direct audit-to-components rows should be edited in place where they survive, existing failure-code ids and evidence paths should be preserved when their enforcement owner remains the same, and only genuinely new review/refine boundary rows should get fresh sequential ids (`.claude/workflow/scripts/contracts-verify.ts`; `.claude/hooks/infrastructure/phase-contracts-coverage.ts`). The planning checklist line that currently says "keep every existing row untouched" is too strong and should be amended during synthesis, because the live blueprint rows still assert direct audit-to-components, audit-to-page-assembly fidelity source, and audit-to-components parallel-spawn contracts that become false after `mockups-refine` produces `final.html` (`.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`).

Third, Claude is right that my earlier loop wording underspecified the exit geometry. The default exit should be final approval at the `mockups-refine` checkpoint: after refine writes `final.html` and `_applied-annotations.json`, the operator either sends the walk backward to `lens-client-review` for another published review round or approves, at which point `connectors/resolve` closes the applied ids before `design-components` advances (`.claude/workflow/state-machine.json`; `.claude/workflow/orchestrator/interaction-checkpoints.md`; `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`; `.claude/skills/dev-lens-connector/SKILL.md`). Synthesis should not add a normal approval-at-`lens-client-review` branch for "client approves with no edits" unless it also proves how the walk avoids spawning a no-change refine phase; the smaller safe plan is to treat client approval as operator-relayed evidence at the refine checkpoint, and use another review round only when there are more annotations to pull.

Fourth, I agree the upload dependency belongs in the phase prose and acceptance framing. `connectors/publish` can be wired structurally now, but it halts with `UPLOAD_COMMAND_UNAVAILABLE` until the later upload command exists, so this leaf's acceptance is structural wiring plus verifier success rather than a live Lens publish walk (`.claude/skills/dev-lens-connector/SKILL.md`; `package.json`).

## Addendum Log

- 2026-07-02: Scaffold created during wire-lens-review series materialization.
- 2026-07-07: Codex independent planning position written from the phase brief and grounded live blueprint, connector, refine, checkpoint, handoff, and verifier surfaces.
- 2026-07-07: Codex rebuttal addendum written against Claude's independent planning position.
- 2026-07-07: Codex rebuttal-of-rebuttal addendum written against Claude's planning rebuttal.
