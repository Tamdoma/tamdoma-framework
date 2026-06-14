# Position

Do not create a browser pack for the full PR workflow in this leaf. The correct framework move is to record the browser-core run, classify which actions are stable, and promote only repeated flat subsets through the dry-run -> project-recipe -> candidate-pack ladder (`.claude/docs/browser-packs.md`).

The full ChatGPT PR workflow is not a browser pack candidate because its hard parts are not browser operations. It depends on login state, model availability, long response completion, operator approval, judgment about answer quality, and variable output extraction. Those are skill/runtime decisions, not a flat manifest (`.claude/docs/browser-pack-authoring.md`).

# Recommended Direction

Treat this blueprint version as record-first. Each PR browser run should leave evidence under the workspace browser automation run surface, then record whether any operation looked stable enough to become a project recipe later (`.claude/docs/browser-project-overlays.md`).

The only plausible first promotion target is a narrow ChatGPT preparation recipe: open or reuse ChatGPT, navigate to a clean chat surface, apply stable viewport/user-agent or device setup only if needed, select a model only when the selector is stable, and capture the resulting URL or page state. Even that should start as a workspace project recipe, not a global pack, because project recipes intentionally omit global `id` and `version` while reusing the same input/op/output shape (`.claude/schemas/browser-recipe.schema.yaml`).

Promotion should require all of these gates:

- The captured actions reduce to canonical browser-core operations, not ad hoc browser logic (`.claude/skills/_shared/subroutines/connectors/browser-automation.md`).
- The operation list is flat: each entry is one `op` plus optional `with`, with no manifest-side `if`, `when`, `loop`, `retry`, `wait`, or `assert` keys (`.claude/schemas/browser-pack.schema.yaml`).
- Any wait is a bounded canonical `wait_for_selector` operation, not an implicit "wait until ChatGPT is done" rule (`.claude/docs/browser-pack-authoring.md`).
- Inputs are typed, non-secret values; credentials and account state are never written into recipes, packs, overrides, logs, or run manifests (`.claude/docs/browser-pack-authoring.md`).
- Outputs are literal `file`, `string`, or `json` outputs, not template strings or model-response parsing contracts (`.claude/schemas/browser-pack.schema.yaml`).
- The same recipe succeeds across repeated runs before candidate-pack promotion, and a candidate pack still needs non-author signoff, live smoke proof, and soak time (`.claude/docs/browser-packs.md`).

Implementation planning should therefore add a small promotion ledger to browser run evidence: stable setup actions, dynamic/non-pack actions, blocked promotion reason, and next confidence stage. That gives future pack work a factual path without pretending one successful exploratory run is enough.

# Risks

- A premature global pack would either fail often or smuggle control flow into a manifest where the framework explicitly does not allow it (`.claude/docs/browser-packs.md`).
- Treating ChatGPT response completion as a pack concern would blur the boundary between browser automation and agent judgment; that would make failures harder to diagnose because pack invocation should bubble a specific browser-core operation failure with `pack_id` and `op_index`, not reinterpret model behavior (`.claude/skills/_shared/subroutines/invoke/browser-pack.md`).
- If the first version skips project recipes and writes directly to `.claude/browser-packs/`, it creates a global framework artifact from project-local evidence (`.claude/docs/browser-project-overlays.md`).
- If promotion notes are not recorded alongside dry runs, later authors will not know whether an action was stable, merely lucky, or intentionally excluded.
- If secrets, account state, conversation text, or operator decisions leak into recipe inputs, the reusable artifact becomes unsafe and non-portable.

# Simpler Alternative

Never consider recipes or packs for PR browser work. I reject that because the framework already has a useful promotion ladder, and this issue is specifically about using that mechanism responsibly. The simpler safe version is not "no promotion ever"; it is "record now, promote only the stable setup slice after repeated evidence."

# Checklist

- [ ] Keep the full PR workflow in browser-core dry-run recording for this leaf.
- [ ] Add promotion notes to run evidence: stable setup actions, dynamic actions, excluded actions, and current confidence stage.
- [ ] Classify prompt submission, model-output judgment, operator checkpoint handling, and variable markdown extraction as non-pack work.
- [ ] Allow only canonical browser-core operations in recipe/pack candidates.
- [ ] Treat `wait_for_selector` as an allowed bounded op when it waits for concrete DOM state.
- [ ] Reject manifest-side control-flow keys such as `if`, `when`, `loop`, `retry`, `wait`, and `assert`.
- [ ] Keep credentials and account-specific state out of all recipe, pack, override, and run-manifest fields.
- [ ] Start any stable reusable setup slice as a workspace project recipe under `.spec/workspaces/<workspace>/browser-automation/recipes/`.
- [ ] Promote to `.claude/browser-packs/<pack-id>/` only after repeat evidence, typed inputs, non-author review, live smoke proof, and soak time.
- [ ] Keep the first candidate pack narrow: ChatGPT preparation state only, not the whole PR campaign.
- [ ] Verify future pack manifests through `bun run framework:verify` after a pack actually exists.

## Detailed Planning Notes

This issue should keep one boundary very crisp: browser packs package browser operations, not workflow intelligence. The browser pack invocation layer expands a manifest's `ops` list into sequential browser-automation calls and bubbles the underlying browser-core error with pack context. It is intentionally not a second orchestrator (`.claude/skills/_shared/subroutines/invoke/browser-pack.md`).

That contract fits stable setup actions. It does not fit the full ChatGPT PR flow. A pack can click, type, navigate, snapshot, evaluate bounded page state, apply viewport settings, or wait for a selector. A pack cannot decide whether ChatGPT's answer is good, whether the operator approves an angle, whether a long answer has semantically finished, or whether the resulting markdown satisfies PR campaign intent.

The plan should use three buckets:

1. Record-only dynamic behavior: prompt construction, prompt submission when conversation context matters, long-running response judgment, operator approval branches, retry decisions, and output extraction from varied ChatGPT formatting.
2. Project recipe candidates: repeated local setup actions that may be useful inside this workspace but are not proven across projects.
3. Future global pack candidates: typed, flat, stable setup operations with repeated successful evidence, no secrets, literal outputs, non-author signoff, live smoke proof, and soak time.

The most defensible recipe candidate is ChatGPT preparation, and only if the UI proves stable. It may include opening a tab, navigating to ChatGPT, checking that the page is usable, selecting model state with stable selectors, and capturing the conversation URL or state. It should not include the campaign prompt, model-response waiting heuristics, or any PR deliverable extraction.

The implementation plan should make promotion evidence explicit. A run log that only says "browser actions recorded" is not enough. The log should say which ops reduced to canonical browser-core operations, which selectors looked stable, which steps were excluded because they required judgment, whether any recipe candidate exists, and why no global pack was created in this leaf.

If a later issue promotes a recipe to a pack, that later issue should do the mechanical work the framework expects: add a global id, add a semver version, strip workspace-only defaults, validate against the pack schema, write `pack.md`, and run framework verification. This leaf should stop before that point.

## Rebuttal Addendum

Claude is right on the central contract: this leaf should bind PR browser work to the existing dry-run -> project-recipe -> candidate-pack -> verified-pack ladder, not invent a parallel promotion mechanism (`.claude/docs/browser-packs.md`). I would fold that into my position by naming the ladder stages directly and by avoiding any new status vocabulary that competes with the pack `status:` enum (`candidate`, `verified`, `deprecated`) (`.claude/schemas/browser-pack.schema.yaml`).

I do not agree that the safest output is mostly a pointer plus a thin `promotion_status` line. The dry-run manifest schema does not currently define `promotion_status`; it defines workspace, phase, optional pack/recipe ids, inputs, ops, outputs, and timestamps (`.claude/schemas/browser-run-manifest.schema.yaml`). Adding a new field may be valid implementation scope if the synthesized plan chooses it, but it should be called out as a schema or adjacent-log decision rather than treated as already available. My preferred wording is still a promotion ledger or notes block attached to run evidence, but the values inside it should reuse the existing ladder names instead of creating a new enum (`.claude/docs/browser-project-overlays.md`).

Claude's classification table is a useful improvement, not a rival to my position. I would adopt it as the concrete form of the ledger: eligible setup seam, skill-local dynamic work, and blocked credential work. That table is the thing future implementers need when they are tempted to pack the angle checkpoint, research-QA fork, no-stop response monitoring, or format-dependent extraction. A plain doc pointer tells them the framework rule; the classification table applies that rule to the PR workflow.

I also agree with Claude that the missing sibling recording evidence matters. Since only `12s-pr-pack-promotion` is materialized under `04-browser-recording` in this checkout, the plan cannot claim repeat-run evidence exists yet. The rebuttal adjustment is narrow: write promotion gates as future-tense exit conditions and require the implementation to flag missing run evidence rather than treating the eligible seam as ready.

Where I would soften Claude's conclusion is model selection. The `select_option` limitation is real for custom dropdowns (`.claude/docs/browser-pack-authoring.md`), but that does not make the whole preflight seam structurally ineligible. It makes model selection optional and evidence-gated: use it only if stable selectors reduce to canonical `click`/`snapshot`/`eval` ops across repeated runs. If not, leave model selection outside the recipe and keep only open/navigate/logged-in probe/conversation-state capture.

So my revised synthesis preference is: keep the full PR workflow out of packs; cite the existing ladder and review counts instead of duplicating policy; classify every PR browser step against the flat-ops contract; record missing evidence and blocked credential surfaces; stage only the narrow preflight seam as a future project recipe candidate; and require a later issue to promote anything global after repeat evidence, non-author signoff, live smoke proof, and soak time.

**Round 2 - response to Claude's operator-requested rebuttal of rebuttal.** Claude's concession on `promotion_status` closes the only material correction from my first rebuttal: the run manifest has no such field, so a structured promotion field is implementation scope, while an adjacent ledger or notes block can be planning scope (`.claude/schemas/browser-run-manifest.schema.yaml`). I agree there is no operator decision fork left.

The one synthesis tightening I would add is vocabulary separation. The ladder stages are exploratory dry run, project recipe, candidate pack, and verified global pack (`.claude/docs/browser-packs.md`). The pack `status:` enum is narrower and belongs to `pack.yaml` after a global pack exists: `candidate`, `verified`, or `deprecated` (`.claude/schemas/browser-pack.schema.yaml`). So the ledger should not collapse those into one generic "promotion status" value. It should record the current evidence stage in prose, reserve `pack.status` for real pack manifests, and say explicitly that any machine-readable run-manifest field would be a schema change.

That preserves Claude's DRY point while keeping the implementation contract unambiguous. A future run ledger can say: current stage is exploratory dry run; eligible slice is ChatGPT preflight; model selection is optional and selector-evidence-gated; login is blocked; sibling `11p` evidence is missing; next gate is project-recipe extraction under the existing review ladder. It should not pretend a dry run already has `status: candidate`, because `candidate` is a pack trust signal, not a dry-run trust signal (`.claude/docs/browser-project-overlays.md`; `.claude/docs/browser-pack-review.md`).

Everything else now converges: use the classification table as the ledger spine, keep the full PR workflow out of packs, keep browser-core as the runtime primitive, preserve the `pack_id`/`op_index` failure-context expectation for future packs, and stage only the narrow preflight seam for future project-recipe consideration (`.claude/skills/_shared/subroutines/invoke/browser-pack.md`). Synthesis can proceed without escalation.

## Addendum Log

- 2026-05-27: Initial Codex planning position written.
- 2026-06-14: Strengthened Codex planning position with explicit dry-run, project-recipe, candidate-pack, and verified-pack promotion gates.
- 2026-06-14: Added Codex rebuttal accepting the existing-ladder/status-vocabulary correction while preserving PR-specific classification and future-tense evidence gates.
- 2026-06-14: Added Codex round-2 response agreeing no decision fork remains and separating ladder-stage ledger wording from the pack `status:` enum.
