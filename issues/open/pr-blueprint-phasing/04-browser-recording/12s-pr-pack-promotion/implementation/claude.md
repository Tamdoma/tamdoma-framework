# Position

The seeded implementation brief is partly unbuildable as written, and the grounding pass shows why. Its execution structure assumes a run-evidence surface to edit ("Add promotion-status fields to run evidence"), but the framework has not shipped a run-manifest writer or capture subroutine — `.claude/docs/browser-project-overlays.md`'s "Explicitly Deferred" list names both as not delivered, and its dry-run manifest contract defines no promotion field (`.claude/docs/browser-project-overlays.md`). The approved planning decision already flagged the same thing against the schema: `.claude/schemas/browser-run-manifest.schema.yaml` has no `promotion_status` field, so adding one is a schema change, not a free line. On top of that, the sibling recording leaf `11p-pr-browser-core-recording` is not materialized in this checkout, so there is no run directory to populate.

Stripping away what cannot be built yet, exactly one durable host surface can hold this leaf's approved decision today: `.claude/docs/browser-pack-candidates.md`. That doc is the framework's existing "forward-planning inventory of browser-pack work," and it already carries non-invokable entries at exactly the maturity this seam is at — `amazon-add-to-cart` and `amazon-review-extract` are "Spec only," `auth_basic` is "Design unblocked" (`.claude/docs/browser-pack-candidates.md`). The ChatGPT PR preflight seam is a new "Proving workflows" candidate of the same kind: a flat op slice that may stay `candidate` indefinitely because its target DOM (the model picker) rots often — which is precisely the bar that pipeline tolerates (`.claude/docs/browser-pack-candidates.md`).

So this leaf's implementation is a documentation deliverable, not a code change: register the eligible preflight seam as a spec-only candidate with its op classification, its blocked-login surface, and future-tense promotion gates, and record the promotion ledger as a contract the future `11p` recording leaf must satisfy rather than as fields written into a writer that does not exist. No recipe is authored (no stable repeat-run evidence exists), no pack is created (forbidden by the non-goals), and no schema is edited (out of scope for a classification leaf).

# Recommended Direction

Implement the approved planning decision as one structured entry in the existing candidates inventory plus a future-tense ledger contract, then rewrite the stale parts of `implementation/plan.md` so the execution brief matches host reality.

1. **Add a "Spec only" candidate to `.claude/docs/browser-pack-candidates.md`** under "Proving workflows," matching the existing entry shape (Status / Ops / Inputs / Outputs / Non-goals / Approval boundary). Proposed `chatgpt-pr-preflight`:
   - Status: spec only — not invokable; no recipe authored; awaiting `11p` repeat-run evidence.
   - Ops: `open_tab` -> `navigate` -> `snapshot`/`eval` logged-in probe -> (optional) model-select `click` -> `snapshot`/`eval` conversation-URL/state capture. All canonical flat ops (`.claude/schemas/browser-pack.schema.yaml`).
   - Inputs: typed, secret-free only — e.g. `chatgpt_url` (string), optional `model_label` (enum). No credential input (`.claude/docs/browser-pack-review.md`).
   - Outputs: `conversation_url` (string), `page_state` (json) — literal formats, no template strings (`.claude/schemas/browser-pack.schema.yaml`).
   - Non-goals: no login/credential step, no prompt submission, no long-response monitoring, no operator checkpoint, no format-dependent extraction.
   - Approval/eligibility note: the logged-in *probe* is eligible; the *act of logging in* is blocked because automating ChatGPT login is forbidden and `{ secret_env }` is validator-rejected until an allowlist entry ships (`.claude/docs/browser-pack-review.md`). Model-select is the optional, brittle node: include only if its selector reduces to a stable `click` across repeated runs, since `select_option` drives only native `<select>` (`.claude/docs/browser-pack-authoring.md`).

2. **Record the promotion ledger as a future-tense contract**, not as code. Because no run-manifest writer exists (`.claude/docs/browser-project-overlays.md`), the ledger is specified as the shape `11p`'s run evidence must carry when that leaf builds it: stable setup actions, dynamic/non-pack actions, excluded actions with blocked reason, and current confidence stage named by ladder stage. Its values reuse the existing ladder-stage names and the pack `status:` enum (`candidate`/`verified`/`deprecated`); any machine-readable run-manifest field is flagged as a `.claude/schemas/browser-run-manifest.schema.yaml` change for a later leaf, not done here.

3. **Rewrite the stale slices of `implementation/plan.md`** so the execution brief stops instructing impossible edits: replace "Add promotion-status fields to run evidence" with "register the eligible seam in `browser-pack-candidates.md` and specify the ledger as a future-tense `11p` contract," and mark the run-evidence-writing slice `Status: Blocked` / `Blocked by: 11p-pr-browser-core-recording unmaterialized + no run-manifest writer shipped` / `Unblocks when: 11p produces run manifests`.

4. **Verify by the existing check surface.** Run `bun run framework:verify` to confirm no pack manifest was created and the docs change is clean; grep the leaf to confirm no `.claude/browser-packs/` or `.spec/workspaces/**/recipes/` artifact was written.

# Risks

- **Inventing a new doc surface.** The biggest risk is creating a fresh `.claude/docs/` file for the PR classification when `browser-pack-candidates.md` already is that surface. Mitigation: extend the existing inventory; an absence-of-primitive justification does not hold here because the primitive exists (`.claude/docs/browser-pack-candidates.md`).
- **Writing the ledger as code.** Treating the promotion ledger as fields to add now would either edit a writer that does not exist or force a premature schema change (`.claude/docs/browser-project-overlays.md`, `.claude/schemas/browser-run-manifest.schema.yaml`). Mitigation: ledger is a future-tense contract block, explicitly tagged as `11p` scope.
- **Silently shipping a recipe or pack.** Authoring even a project recipe presumes repeat-run evidence the checkout does not have (`11p` unmaterialized), and a pack is forbidden outright. Mitigation: candidate stays "Spec only"; verification greps for accidental pack/recipe artifacts.
- **Over-promising the model-select op.** Listing model-select as a clean canonical op overstates eligibility; it collapses to a brittle `click` (`.claude/docs/browser-pack-authoring.md`). Mitigation: mark it the optional node, expected to sit at `candidate` indefinitely under the proving-workflows bar (`.claude/docs/browser-pack-candidates.md`).
- **Leaving the stale brief in place.** If `implementation/plan.md` keeps its "add promotion-status fields" wording, a future executor will chase an impossible edit. Mitigation: the rewrite + explicit Blocked marker on that slice.

# Simpler Alternative

If even the candidate entry feels like more than this leaf should commit, the minimal honest version is to make this leaf a **pure decision-of-record that defers all surface writes to `11p`**: rewrite `implementation/plan.md` so its deliverable is "the approved classification in `planning/plan.md` plus a one-paragraph future-tense ledger contract `11p` must satisfy," mark the run-evidence slice Blocked, and write nothing into `browser-pack-candidates.md` until `11p` produces real run evidence. I prefer the fuller direction only because registering the seam in the existing inventory now is the one durable, host-fitting artifact this leaf can leave without waiting on `11p`, and the candidates doc already exists to hold exactly this kind of not-yet-invokable entry — so the cost is one inventory entry, not a new abstraction.

# Checklist

### Register the eligible seam (existing primitive)

- [ ] Add a "Proving workflows" candidate `chatgpt-pr-preflight` to `.claude/docs/browser-pack-candidates.md`, matching the existing Status/Ops/Inputs/Outputs/Non-goals entry shape.
- [ ] Status line: spec only, not invokable, no recipe authored, awaiting `11p` repeat-run evidence.
- [ ] Ops list is flat canonical only: `open_tab` -> `navigate` -> logged-in `snapshot`/`eval` -> optional model-select `click` -> conversation-URL/state `snapshot`/`eval`.
- [ ] Inputs typed and secret-free; outputs literal `string`/`json`.
- [ ] Non-goals enumerate login, prompt submission, response monitoring, operator checkpoint, format-dependent extraction.
- [ ] Note the blocked-login surface and the optional/brittle model-select node explicitly.

### Specify the promotion ledger as a future-tense contract

- [ ] State ledger fields: stable setup actions, dynamic/non-pack actions, excluded actions with blocked reason, current confidence stage (ladder-stage named).
- [ ] Values reuse ladder-stage names and the pack `status:` enum; no new vocabulary.
- [ ] Tag any machine-readable run-manifest field as a `.claude/schemas/browser-run-manifest.schema.yaml` change owned by a later leaf, not done here.

### Reshape the stale execution brief

- [ ] Rewrite `implementation/plan.md` "Implementation Scope" and "Ordered Execution Structure" to remove the "add promotion-status fields to run evidence" instruction.
- [ ] Mark the run-evidence-writing slice `Status: Blocked` / `Blocked by: 11p unmaterialized + no run-manifest writer shipped` / `Unblocks when: 11p produces run manifests`.

### Verification and preservation

- [ ] `bun run framework:verify` passes (no pack manifest validated into existence).
- [ ] Grep confirms no `.claude/browser-packs/**` and no `.spec/workspaces/**/browser-automation/recipes/**` artifact created by this leaf.
- [ ] Preservation: browser-core stays the runtime primitive; pack invocation still bubbles `pack_id`/`op_index` failure context for any future pack (`.claude/skills/_shared/subroutines/invoke/browser-pack.md`).
- [ ] Preservation: no `if/when/loop/retry/wait/assert` enters any manifest; no secrets in any field.

## Grounding Anchors

- `.claude/docs/browser-pack-candidates.md`
- `.claude/docs/browser-project-overlays.md`
- `.claude/docs/browser-pack-review.md`
- `.claude/docs/browser-pack-authoring.md`
- `.claude/schemas/browser-pack.schema.yaml`
- `.claude/schemas/browser-recipe.schema.yaml`
- `.claude/schemas/browser-run-manifest.schema.yaml`
- `.claude/skills/_shared/subroutines/invoke/browser-pack.md`
- `issues/config.yaml`

## Doc/Code Tensions

- The seeded `implementation/plan.md` instructs "Add promotion-status fields to run evidence," but no run-manifest writer or capture subroutine has shipped (`.claude/docs/browser-project-overlays.md` "Explicitly Deferred"), and the run-manifest schema defines no promotion field (`.claude/schemas/browser-run-manifest.schema.yaml`). Resolved contract: the ledger is a future-tense contract for `11p`, and the brief's stale instruction is rewritten.
- The sibling `11p-pr-browser-core-recording` is not materialized in this checkout, so no run directory exists to populate. Resolved contract: the run-evidence-writing slice is marked Blocked-by-`11p`; the candidate-inventory entry is the implementable portion.
- `.claude/docs/browser-pack-candidates.md` already exists as the forward-planning inventory with not-yet-invokable entries, so no new doc surface is needed for the PR classification. Resolved contract: extend the existing inventory rather than create a parallel doc.

## Rebuttal Addendum

Codex and I agree on the whole load-bearing contract: no global pack in this leaf, no project-recipe file without repeat evidence, login stays blocked, the eligible seam is `open_tab`/`navigate`/logged-in probe/page-state capture, and the promotion signal is a ledger that reuses ladder-stage names and keeps them separate from the pack `status:` enum. The one place we diverged is **which existing host surface holds the deliverable**, and on that point Codex grounded against two live surfaces I did not consult, and the evidence favors Codex. I record the concessions and two surviving refinements, severity-ordered, measured against the same scan.

**1. Conceded — Codex found the better-grounded primary surface, and it is explicitly hooked to this leaf.** My independent position routed the deliverable to `.claude/docs/browser-pack-candidates.md`. Codex routed it to the PR blueprint's run-recording contract in `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`. I verified that blueprint this pass: its `## Browser Run Recording Evidence` section already owns the run-evidence contract with synthetic `manifest.json` and `log.md` examples, and its Constraint #4 states verbatim that "Browser-pack promotion is a later note for `12s-pr-pack-promotion`, not a phase or frontmatter pack entry in this manifest" (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`). The framework literally names this leaf as the owner of a promotion note *in that file*. The planning decision's named deliverable is "a promotion-ledger field contract for the recording leaf's run evidence," and the recording leaf's run-evidence contract lives in that blueprint section, not in the candidates inventory. Codex's surface is the precise, pre-declared home; mine was an adjacent inventory that the planning brief never named. I concede the blueprint is the primary surface.

**2. Conceded — Codex's `outputs.notes` + validator grounding dissolves my "partly unbuildable" framing.** My independent position leaned on "no run-manifest writer shipped, `11p` unmaterialized, schema has no promotion field," and marked the run-evidence slice `Status: Blocked`. I verified the live validator this pass: `.claude/hooks/infrastructure/run-manifest-validator.ts` rejects any top-level key outside its nine-key `ALLOWED_RUN_KEYS` allowlist (lines 8-18, 38-42), so a top-level `promotion_status` would indeed fail — my one correct point. But the same validator only requires `outputs` to be a plain object (lines 71-73) and does not constrain its shape, and the blueprint's synthetic manifest already carries `outputs.notes` (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`, line 212). So the promotion ledger is a **buildable documentation edit today** — expand the blueprint's run-recording prose and its synthetic `log.md`/`manifest.json` examples — riding the already-valid `outputs.notes`. It needs no writer, no schema change, and it does not need `11p` materialized, because the blueprint's examples are documentation, not a populated run directory. I concede my whole-slice `Blocked` marker was too strong: authoring the contract is buildable now; only *exercising* the ledger in a live run waits on `11p`.

**3. Refinement that survives — put the normative classification and future-tense gates in the prose contract, not only in the synthetic `log.md` skeleton.** Codex's point 3 places the three-bucket classification into a `## Promotion notes` section of the synthetic `log.md` skeleton. A synthetic skeleton is illustrative, not normative; if the classification and the future-tense stability gates live only there, a future implementer can treat them as example text. The planning decision wants the classification and gates as a durable contract. Codex's point 1 does add a ledger requirement to the `## Browser Run Recording Evidence` prose, so this is a tightening, not a contradiction: the normative classification (pack-eligible seam / skill-local-run-evidence / blocked-login) and the future-tense gates belong in the prose contract, with the `## Promotion notes` log section and `outputs.notes` showing the illustrated shape.

**4. Refinement that survives — prefer Codex's own Simpler Alternative over its main-direction waffle on a new nested object.** Codex's point 2 floats either `outputs.notes` prose "or an `outputs` child object," and its Risks float a nested `outputs.promotion_ledger`. I verified that a nested object is schema-valid (the validator only checks that `outputs` is an object), but the blueprint's existing `outputs` contract enumerates a fixed member set — `status`, `materialized_files`, `quality_check`, `notes`, plus `conversation_url` (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`, line 144). Adding a new `outputs.promotion_ledger` key expands that enumerated contract; expanding the existing `outputs.notes` does not. Codex's own Simpler Alternative lands exactly there ("expand `outputs.notes`"), and that is the more DRY, lower-diff move. The synthesis should adopt Codex's Simpler Alternative wording over its main-direction "or a child object" option.

**Where my independent position still adds something.** Two items, both smaller than I first framed them. First, registering the eligible seam in `.claude/docs/browser-pack-candidates.md` is still a legitimate *optional* complement — that doc is the framework's forward-planning inventory of pack candidates, and a one-entry "Spec only" `chatgpt-pr-preflight` line records the seam as future pack work. But it is secondary to the blueprint ledger, not the centerpiece, and the synthesis may keep it as a single inventory line or drop it without loss; I withdraw it as the primary deliverable. Second, the explicit blocked-login bucket I emphasized is already present in Codex's position (its point 3 names login as blocked and `{ secret_env }` as rejected), so that is convergence, not a gap.

Net: this is a high-agreement phase, and on the single divergence — surface choice — Codex is better grounded. The synthesis should make the primary deliverable a documentation edit to `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` (Constraint #4's named promotion note): add the normative classification and future-tense gates to the `## Browser Run Recording Evidence` prose, add a `## Promotion notes` section to the synthetic `log.md`, and expand `outputs.notes` in the synthetic manifest, with no top-level `promotion_status` and no new `outputs` member key. Keep the run-manifest validator (`.claude/hooks/infrastructure/run-manifest-validator.ts`) and the existing schema untouched; rewrite the seeded `implementation/plan.md`'s "Add promotion-status fields to run evidence" wording to this buildable blueprint edit; treat the `browser-pack-candidates.md` entry as an optional one-line complement; and keep only live ledger *exercising* as `11p`-dependent, not the contract authoring. No operator decision fork remains.

## Addendum Log

- 2026-06-14: Wrote Claude's independent implementation position. Grounded the deliverable to the existing `browser-pack-candidates.md` inventory and found the seeded brief's "add promotion-status fields to run evidence" unbuildable (no run-manifest writer shipped; `11p` unmaterialized; schema has no such field). Recommended a spec-only candidate entry plus a future-tense ledger contract, with the run-evidence slice marked Blocked. State remains `I-draft` (Codex independent implementation position and both rebuttals still pending).
- 2026-06-14: Wrote Claude's rebuttal addendum against Codex's independent implementation position. Verified two live surfaces Codex cited and I had not: the PR blueprint `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` (its `## Browser Run Recording Evidence` contract, and Constraint #4 naming `12s-pr-pack-promotion` as the owner of the promotion note) and the run-manifest validator `.claude/hooks/infrastructure/run-manifest-validator.ts` (top-level keys rejected by allowlist, `outputs` only required to be an object). Conceded Codex's blueprint surface is the better-grounded primary home and that `outputs.notes` makes the ledger a buildable documentation edit today (dissolving my whole-slice `Blocked` framing); held two refinements (normative classification/gates in prose not only the synthetic skeleton; prefer expanding `outputs.notes` over a new nested object) and downgraded my `browser-pack-candidates.md` entry to an optional complement. No operator decision fork. State remains `I-draft` (Codex's rebuttal addendum still pending).
