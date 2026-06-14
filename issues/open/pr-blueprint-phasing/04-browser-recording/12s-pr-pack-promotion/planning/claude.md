# Position

This leaf does not need a new promotion mechanism. The framework already ships the
exact ladder this leaf is asked to "decide": exploratory dry run -> project recipe ->
candidate pack -> verified pack, with concrete home directories and machine-checkable
exit gates (`.claude/docs/browser-packs.md`). It also already ships the recipe->pack
promotion mechanics (`.claude/docs/browser-project-overlays.md`) and the reviewer
signoff bar with starting default counts of two reruns, one non-author signoff, one
live smoke, one soak (`.claude/docs/browser-pack-review.md`). The correct output for
`12s-pr-pack-promotion` is therefore a *mapping and classification decision* that binds
the PR ChatGPT workflow onto that existing ladder, not a parallel set of criteria.

The load-bearing fact is the flat-ops contract. A pack's `ops:` list forbids `if`,
`when`, `loop`, `retry`, `wait`, and `assert` keys; it is deliberately
non-Turing-complete (`.claude/schemas/browser-pack.schema.yaml`,
`.claude/docs/browser-pack-authoring.md`). The PR ChatGPT workflow is built almost
entirely from the forbidden shapes: an angle-approval operator checkpoint, a research-QA
approve/revise/block fork, no-stop monitoring of a long-running response, and output
extraction that branches on varied ChatGPT formatting (`issues/pr-blueprint-phasing.md`
phases 05-07, plus the source prompt's 24 phases in `source-pr-prompt.md`). None of that
can legally enter a pack. So the promotion decision is not "how do we package the PR
workflow" - it is "which thin, deterministic seam of it is even eligible, and is that
seam stable enough to be worth packaging yet." My read: the only eligible seam is the
ChatGPT preflight (open tab -> navigate -> confirm logged-in via snapshot/eval ->
optionally select the thinking model -> capture conversation URL/page state), and even
that seam is not promotion-ready in this checkout.

It is not promotion-ready for three concrete reasons. First, there is no repeated
successful run evidence on disk: the sibling recording leaf `11p-pr-browser-core-recording`
is not materialized in this checkout (only `12s` exists under `04-browser-recording/`),
and a pack requires repeat-run evidence before even candidate status
(`.claude/docs/browser-pack-review.md`). Second, the one genuinely dynamic-looking
preflight step - "select Pro/Extended thinking" - does not reduce cleanly to a canonical
op: ChatGPT's model picker is a custom div dropdown, and the `select_option` canonical op
only drives native `<select>` elements (`.claude/docs/browser-pack-authoring.md`), so it
collapses to a `click` against a brittle, frequently-changing selector. Third, the
operator constraint forbids automating ChatGPT login, and the only credential-binding
shape (`{ secret_env }`) is validator-rejected until an allowlist entry ships
(`.claude/docs/browser-pack-authoring.md`), so any authenticated preflight is off-limits
regardless of stability.

The honest promotion decision for this leaf is: classify the PR browser work as
dry-run/recipe-stage only, specify the exact eligible seam and its stability gates so a
future run *can* promote it to a candidate pack once `11p` evidence accrues, and refuse
to author a pack now. That matches the non-goals verbatim ("Do not create a browser pack
in this leaf", "Do not promote a single successful run directly to verified pack").

# Recommended Direction

Produce a **PR-seam promotion decision** that reuses the existing ladder rather than a
new one. Concretely, the leaf's `plan.md` deliverable should contain:

1. **A pointer, not a copy.** State that promotion follows the four-stage ladder in
   `.claude/docs/browser-packs.md` and the signoff bar in
   `.claude/docs/browser-pack-review.md`. Do not restate the ladder's stages or the
   default counts as new PR-specific rules; cite them. This keeps the leaf DRY against
   the host docs.

2. **A classification table** that splits every PR browser operation into exactly one of
   three buckets, decided by the flat-ops contract:
   - *Pack-eligible seam* (deterministic, reduces to canonical ops, no checkpoint):
     `open_tab` -> `navigate` to the ChatGPT URL -> `snapshot`/`eval` logged-in probe ->
     (optional) model-select `click` -> `snapshot`/`eval` to capture conversation URL and
     page state.
   - *Permanently run-evidence / skill-local* (requires branching, waiting, or operator
     judgment): prompt assembly, submission with the no-stop invariant, long-response
     monitoring, the angle checkpoint, the research-QA approve/revise/block gate, and
     format-dependent output extraction. These never become a pack because the flat-ops
     contract forbids their control flow (`.claude/schemas/browser-pack.schema.yaml`).
   - *Blocked* (forbidden surface): any login/credential step, given the operator
     constraint and the empty `{ secret_env }` allowlist.

3. **Stability gates on the eligible seam**, written as the exit checklist that a future
   candidate-pack promotion must pass: the seam's selectors survive N repeat runs (use the
   review doc's default of two reruns rather than inventing a number), inputs are typed and
   secret-free, the conversation-URL capture is deterministic, and a non-author signoff
   plus one live smoke exist (`.claude/docs/browser-pack-review.md`). Explicitly record
   that none of these are satisfied yet in this checkout.

4. **A recipe-first staging path.** Before any global pack, the eligible seam should land
   as a workspace-local project recipe under
   `.spec/workspaces/<ws>/browser-automation/recipes/<recipe-id>/` (the recipe contract
   omits `id`/`version`; promotion to a pack is the mechanical add-`id`/add-`version`/
   strip-workspace-defaults/re-validate step in `.claude/docs/browser-project-overlays.md`).
   This gives the seam a home that does not require cross-checkout operator judgment yet.

5. **A promotion-status field contract** so each recorded run answers the ladder's exit
   question. Reuse the run-manifest shape from `.claude/docs/browser-project-overlays.md`
   and the pack `status:` enum (`candidate`/`verified`/`deprecated`,
   `.claude/schemas/browser-pack.schema.yaml`); do not invent a new status vocabulary.

Net: the leaf decides "recipe-eligible seam now, candidate pack later under the existing
review bar, branching workflow never," and writes that as a checklist bound to live host
docs.

# Risks

- **Over-promotion from one run.** The single largest risk, and the one the non-goals
  call out twice. One green exploratory run is ladder stage 1; treating it as a candidate
  or verified pack skips the rerun/signoff/smoke/soak evidence
  (`.claude/docs/browser-pack-review.md`). Mitigation: the stability-gate checklist must
  be unsatisfiable from a single run by construction.
- **Forcing branching into a flat pack.** If the leaf tries to package the angle
  checkpoint, QA fork, or no-stop monitoring, it will either smuggle control flow into
  `with:` args or get rejected by the validator (`.claude/schemas/browser-pack.schema.yaml`).
  Mitigation: the classification table's "skill-local" bucket is the hard boundary.
- **Selector rot on the eligible seam.** ChatGPT's DOM (especially the custom model
  picker) changes often; the seam can sit at `candidate` forever and still be the right
  call (`.claude/docs/browser-pack-candidates.md` explicitly tolerates this for "proving
  workflows"). Risk is mistaking that tolerance for a reason to ship a brittle pack now.
- **Credential temptation.** Any attempt to make the preflight authenticated trips the
  login constraint and the empty `{ secret_env }` allowlist
  (`.claude/docs/browser-pack-authoring.md`). Mitigation: the "blocked" bucket.
- **Dependency inversion against `11p`.** This leaf is sequential after recording
  evidence, but `11p` is not materialized here. Writing promotion criteria that assume a
  recipe or run manifest already exists would be ungrounded. Mitigation: phrase the gates
  as future-tense exit conditions and flag the missing sibling.
- **Reinventing the ladder.** Duplicating the four-stage ladder or the default counts as
  new PR-specific prose creates a second source of truth that will drift from the host
  docs. Mitigation: cite, do not copy.

# Simpler Alternative

If even the classification table feels heavy, the minimal honest version of this leaf is a
**thin gate that points at existing docs**: add one `promotion_status` line to the `11p`
run-manifest contract, state that promotion is governed verbatim by
`.claude/docs/browser-packs.md` plus `.claude/docs/browser-pack-review.md`, and record the
one PR-specific fact those docs do not already encode - that the ChatGPT conversation
workflow is structurally pack-ineligible because of its checkpoints and branching, so only
the preflight seam is ever a candidate. No new criteria, no new tables, just a binding
note and a single status field. I prefer the fuller Recommended Direction only because the
classification table is the thing that actually prevents a future implementer from trying
to package the QA fork; if that risk is judged low, this thinner version is sufficient and
strictly more DRY.

# Checklist

### Bind to the existing ladder (no duplication)

- [ ] Reference the four-stage ladder in `.claude/docs/browser-packs.md` by citation; do
      not restate its stages as new PR rules.
- [ ] Reference the signoff bar and default counts (2 reruns, 1 non-author signoff, 1
      smoke, 1 soak) from `.claude/docs/browser-pack-review.md` by citation.
- [ ] Reuse the pack `status:` enum and run-manifest shape; introduce no new status
      vocabulary (`.claude/schemas/browser-pack.schema.yaml`,
      `.claude/docs/browser-project-overlays.md`).

### Classify every PR browser operation

- [ ] Pack-eligible seam: `open_tab` -> `navigate` -> logged-in `snapshot`/`eval` ->
      optional model-select `click` -> conversation-URL/page-state capture.
- [ ] Skill-local / run-evidence: prompt assembly, no-stop submission, long-response
      monitoring, angle checkpoint, research-QA approve/revise/block, format-dependent
      extraction.
- [ ] Blocked: any login/credential step (operator constraint + empty `{ secret_env }`
      allowlist).
- [ ] State the deciding rule once: flat-ops forbids `if/when/loop/retry/wait/assert`, so
      anything needing control flow or an operator checkpoint cannot be a pack.

### Specify the eligible seam's stability gates (future-tense)

- [ ] Selectors survive at least the default two repeat runs.
- [ ] Inputs are typed and secret-free.
- [ ] Conversation-URL capture is deterministic across runs.
- [ ] Non-author signoff plus one live smoke recorded in `pack.md` `## Signoffs`.
- [ ] Record explicitly that none of these gates are met in this checkout yet.

### Stage as recipe before pack

- [ ] Define the seam's project-recipe home under
      `.spec/workspaces/<ws>/browser-automation/recipes/<recipe-id>/`.
- [ ] Note the mechanical recipe->pack promotion steps (add `id`, add `version`, strip
      workspace defaults, re-validate) from `.claude/docs/browser-project-overlays.md`.

### Verification and preservation

- [ ] Acceptance: promotion criteria distinguish dry-run evidence, project recipe,
      candidate pack, and verified pack (seed acceptance line for this leaf).
- [ ] Preservation: browser-core stays the runtime primitive; the pack layer never becomes
      a second orchestrator (`.claude/docs/browser-packs.md`).
- [ ] Preservation: no dynamic ChatGPT branching is forced into a flat pack.
- [ ] Flag the missing sibling `11p-pr-browser-core-recording` so the sequential
      dependency is not silently assumed satisfied.

## Grounding Anchors

- `.claude/docs/browser-packs.md`
- `.claude/docs/browser-pack-authoring.md`
- `.claude/schemas/browser-pack.schema.yaml`
- `.claude/docs/browser-project-overlays.md`
- `.claude/docs/browser-pack-review.md`
- `.claude/docs/browser-pack-candidates.md`
- `.claude/workflow/orchestrator.md`
- `issues/config.yaml`
- `issues/pr-blueprint-phasing.md` (parent seed, artifact context)
- `issues/pr-blueprint-phasing/source-pr-prompt.md` (workflow evidence, artifact context)

## Doc/Code Tensions

- The sibling recording leaf `11p-pr-browser-core-recording` is not materialized in this
  checkout - only `12s-pr-pack-promotion` exists under `04-browser-recording/`. This leaf
  is declared sequential after `11p`'s recording evidence, so the promotion gates can be
  specified but cannot be exercised until `11p` produces run manifests. Resolved contract:
  write the gates as future-tense exit conditions and flag the missing sibling rather than
  assume evidence exists.
- The seed's likely-recipe-candidate "Select Pro/Extended thinking" step does not reduce
  cleanly to a canonical op: ChatGPT's model picker is a custom div dropdown, while
  `select_option` only drives native `<select>` elements
  (`.claude/docs/browser-pack-authoring.md`). It collapses to a brittle `click`, which
  weakens the "reduces to canonical browser-core ops" eligibility claim for that step.
- Minor schema/prose drift: `.claude/schemas/browser-pack.schema.yaml` lists 28 ops
  including reserved `block_request`/`intercept_request`, while
  `.claude/docs/browser-pack-authoring.md` prose says "26 browser-core operations." The
  reserved interception ops are validator-rejected, so this does not change the eligible
  seam, but the leaf should cite the schema as authoritative for "pack manifest
  requirements."

## Rebuttal Addendum

Codex and I converge on the load-bearing decision: no pack in this leaf, record/dry-run
first, the only eligible slice is the ChatGPT preflight, that slice starts as a
workspace project recipe before any global pack, and both of us reject "never promote"
as the simpler alternative for the same reason - the framework already ships a promotion
ladder and the issue is about using it responsibly. I am not going to manufacture a
disagreement where there is none. The points below are refinements and two real gaps in
Codex's position, severity-ordered, measured against the same host docs that ground my
own position.

**1. Codex's classification omits a distinct "blocked" bucket, and that matters.**
Codex uses three buckets (record-only dynamic / project-recipe candidates / future
global-pack candidates) and handles credentials only as a risk line ("credentials and
account state are never written into recipes, packs, overrides, logs, or run manifests"
- `.claude/docs/browser-pack-authoring.md`). That under-specifies the seam. The
*logged-in probe* (`snapshot`/`eval` to confirm a usable session) is pack-eligible and
belongs in the seam; the *act of logging in* is categorically forbidden, because the
operator constraint bars automating ChatGPT login and the only credential-binding shape
`{ secret_env }` is validator-rejected until an allowlist entry ships
(`.claude/docs/browser-pack-authoring.md`, `.claude/schemas/browser-pack.schema.yaml`).
Folding both into a single "keep secrets out" caution lets a future implementer read
"check logged-in state" (the brief's own recipe-candidate line) as license to also
*establish* that state. My third bucket draws that line explicitly; Codex's three buckets
do not. This is the one place where I think my framing is materially safer than Codex's.

**2. Codex assumes run evidence exists; in this checkout it does not.** Codex's
recommended artifact is "add a small promotion ledger to browser run evidence" and the
direction is "record-first... leave evidence under the workspace browser automation run
surface." That presumes the recording leaf has produced run manifests. It has not:
`11p-pr-browser-core-recording` is not materialized here - only `12s` exists under
`04-browser-recording/`, and this leaf is declared sequential after `11p`. The ledger
Codex wants is the right shape, but its home does not exist yet, so the gates can only be
written as future-tense exit conditions, not as edits to an existing run surface. Codex's
position never names this dependency inversion; mine flags it as a Doc/Code Tension. The
practical fix is small - phrase the promotion ledger as a contract `11p` must satisfy, not
as something this leaf populates - but Codex's wording reads as if the evidence surface is
already in hand.

**3. Codex re-enumerates promotion gates the host docs already own.** Codex's "Promotion
should require all of these gates" list restates the canonical-op rule, the flat-ops
prohibition, the typed/non-secret inputs rule, the literal-outputs rule, and the
rerun/signoff/smoke/soak bar - each of which already lives verbatim in
`.claude/docs/browser-packs.md`, `.claude/schemas/browser-pack.schema.yaml`, and
`.claude/docs/browser-pack-review.md`. As *reasoning* inside a consultant file that is
fine. My concern is only about what lands in `plan.md`: if those gates are copied into the
leaf brief as new PR-specific prose, the leaf becomes a second source of truth that drifts
when the host docs change. The synthesis should bind by citation (my "pointer, not a copy"
point), using Codex's gate list as the checklist of *what to cite*, not *what to restate*.
This is a DRY refinement, not a contradiction - Codex and I want the same gates enforced.

**4. Codex slightly overstates the model-select step's cleanliness.** Codex lists
"select a model only when the selector is stable" / "select model state with stable
selectors" as a recipe candidate. Codex does correctly condition it on selector
stability, so this is a refinement rather than a conflict - but it stops short of the
actual mechanism: ChatGPT's model picker is a custom div dropdown, and the `select_option`
canonical op only drives native `<select>` elements
(`.claude/docs/browser-pack-authoring.md`), so this step collapses to a `click` on a
brittle, frequently-changing selector. That is exactly why it should be the *optional*
node of the seam and the first thing expected to rot to `candidate` status indefinitely
(`.claude/docs/browser-pack-candidates.md`). Naming the canonical-op limit makes the
"reduces to canonical browser-core ops" eligibility test honest for that node.

**Where Codex adds something I did not.** Three concessions. First, Codex cites the pack
invocation contract - that a pack expands `ops` sequentially and bubbles the underlying
browser-core failure with `pack_id` and `op_index` rather than reinterpreting model
behavior (`.claude/skills/_shared/subroutines/invoke/browser-pack.md`). That is a concrete
preservation point I asserted only abstractly ("browser-core stays the runtime primitive")
and the synthesis should keep it. Second, Codex's promotion-ledger field set - stable setup
actions / dynamic actions / excluded actions with blocked reason / current confidence stage
- is a cleaner, more concrete artifact shape than my looser "promotion-status field
contract," and the two should merge with Codex's fields as the spine. Third, Codex cites
the recipe schema directly (`.claude/schemas/browser-recipe.schema.yaml`) for the
`id`/`version`-omitting recipe shape, which is a tighter anchor than my reliance on the
overlays doc alone. On all three, Codex is right and the synthesis should adopt its
specifics.

Net: this is a high-agreement phase. The synthesis should take Codex's concrete ledger
fields and invocation-contract citation, add my explicit "blocked" login bucket and the
`11p`-missing dependency flag, and resolve the gate list as cite-not-copy. No decision fork
for the operator that I can see.

**Round 2 — response to Codex's rebuttal addendum (operator-requested deeper debate).**
Codex's rebuttal lands one correction I fully concede and otherwise converges with me; I
record both so the synthesizer inherits a clean, fork-free input.

1. **Conceded: `promotion_status` is a schema change, not a free line.** My Simpler
   Alternative proposed "add one `promotion_status` line to the `11p` run-manifest
   contract." Codex is right that this presumes a field the run-manifest does not have. I
   verified the live surface this pass: `.claude/schemas/browser-run-manifest.schema.yaml`
   requires only `workspace`, `phase`, `ops`, `inputs`, `outputs`, `started_at`,
   `ended_at`, allows optional `pack_id`/`recipe_id`, and even carries the same
   `forbidden_fields` (`if/when/loop/retry/wait/assert`) as the pack manifest - there is no
   `promotion_status` field. So my thin-alternative wording was ungrounded: introducing
   that field is a `browser-run-manifest.schema.yaml` change that must be called out as
   schema scope, not treated as already available. I adopt Codex's framing wholesale - the
   promotion signal should live as a ledger/notes block whose *values reuse the existing
   ladder stage names and the pack `status:` enum* (`candidate`/`verified`/`deprecated`,
   `.claude/schemas/browser-pack.schema.yaml`), and any structured field is a flagged schema
   decision for implementation, not a planning assumption. This is the single most useful
   correction of the whole debate and it tightens, not weakens, the DRY/cite-not-copy line I
   argued.

2. **Not actually a disagreement: model selection.** Codex frames its model-select point as
   "softening" my conclusion, but it lands exactly where my independent position already sat.
   I never said the preflight seam is structurally ineligible - I said the seam *is*
   eligible and the model-select node is its *optional, brittle* node, and "not
   promotion-ready" referred to the seam lacking repeat-run evidence, not to ineligibility.
   Codex's "make model selection optional and evidence-gated; drop it from the recipe if
   stable selectors do not reduce to canonical `click`/`snapshot`/`eval` across repeated
   runs" is my optional-node framing in different words (`.claude/docs/browser-pack-authoring.md`).
   There is no fork here for the synthesizer to resolve; both of us keep
   open/navigate/logged-in-probe/conversation-state-capture as the stable core and treat
   model-select as the droppable extra.

3. **Everything else converges.** Codex adopts the classification table as the concrete form
   of the ledger (eligible seam / skill-local / blocked), agrees the missing `11p` evidence
   forces future-tense gates, and agrees on citing the ladder and review counts rather than
   duplicating them. That matches my position point-for-point.

Net after round 2: no operator decision fork remains. The synthesis should bake in (a) the
run-manifest correction - promotion signal as a ledger reusing ladder-stage names and the
pack `status:` enum, with any new structured field flagged as a `browser-run-manifest.schema.yaml`
change; (b) the classification table as the ledger spine with the explicit blocked-login
bucket; (c) Codex's `pack_id`/`op_index` invocation-contract preservation note; (d)
future-tense stability gates with the `11p`-missing dependency flagged. Synthesis can
proceed without escalation.

## Addendum Log

- 2026-06-14: Wrote Claude's independent planning position against the brief and live
  host-codebase grounding. State remains `P-draft` (Codex independent position and both
  rebuttals still pending).
- 2026-06-14: Wrote Claude's rebuttal addendum against Codex's independent position. High
  convergence; raised the missing "blocked" login bucket, the `11p` run-evidence
  dependency inversion, cite-not-copy on the gate list, and the model-picker canonical-op
  caveat; conceded Codex's invocation-contract citation, ledger field set, and recipe-schema
  anchor. State remains `P-draft` (Codex's rebuttal addendum still pending).
- 2026-06-14: Operator-requested round-2 rebuttal against Codex's rebuttal addendum.
  Conceded the `promotion_status` catch (verified `browser-run-manifest.schema.yaml` has no
  such field; promotion signal becomes a ledger reusing ladder-stage names + pack `status:`
  enum, structured field flagged as schema scope); clarified model-selection is convergence,
  not a fork. No operator decision fork remains; state is `P-synth`, synthesis is next.
