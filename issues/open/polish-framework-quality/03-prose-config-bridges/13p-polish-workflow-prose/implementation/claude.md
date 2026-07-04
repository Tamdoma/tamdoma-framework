# Position

Independent implementation position for `polish-workflow-prose`, written from `implementation/plan.md`, the inherited synthesized `planning/plan.md`, and a live grounding pass. The peer consultant file was not read.

The planning decision is settled and execution-shaped already: freeze-map-first, shape-classified, density-ordered Part II polish of 34 prose-editable files, procedural hidden-inclusive inventory, merged spawn-lane rule, standalone-load dedup gate, fixtures and `.spec-template` frozen, explicit escalation batch. My implementation position turns that into an ordered, batch-committed, gate-verified execution sequence with concrete commands.

Live verification performed this pass:

- `git ls-files` returns exactly 46 workflow markdown files today: 9 under `fixtures/tamdoma-merge-issue/`, 3 under `.spec-template/`, 34 editable — the planning partition holds. `.claude/workflow/`
- All freeze-map source files exist at their live paths, with one more correction to inherit: the enforcement engine is at `.claude/hooks/infrastructure/enforcement/engine.ts`, not `.claude/hooks/enforcement/engine.ts`. This is the third stale-path instance across the two phases (after `pretool/` → `userprompt/`), confirming the planning mandate: the freeze map is built by live `rg` discovery, never from remembered paths. `.claude/hooks/infrastructure/enforcement/engine.ts`
- Gate cost is asymmetric and the execution order must respect it: `contracts:verify` is one script (`bun .claude/workflow/scripts/contracts-verify.ts`); `hooks:selftest` chains ~70 test files; `framework:verify` chains `hooks:verify` plus ~35 further verifiers including docs audits and the lifecycle self-test. `package.json`

# Recommended Direction

Execute in five ordered stages inside the issue worktree (prose edits are implementation work), with consult artifacts and durable notes staying in the control root.

**Stage 0 — inventory and baseline (no edits).**
Run `git ls-files '.claude/workflow/*.md' '.claude/workflow/**/*.md'`, record the inventory and the 9/3/34 partition. Run the full gate ladder once for a green baseline: `bun run contracts:verify`, `bun run hooks:selftest`, `bun run framework:verify`. A red baseline halts the leaf before any edit — polish must never be blamed for pre-existing red.

**Stage 1 — freeze-map extraction (no edits).**
Live `rg` sweep over `.claude/hooks/validation/`, `.claude/hooks/userprompt/`, `.claude/hooks/infrastructure/` (gates and enforcement engine), `.claude/hooks/tests/test-workflow-forbidden-phrases.ts`, `.claude/hooks/tests/test-normalize-agent-canonicalization.ts`, and `.claude/workflow/scripts/contracts-verify.ts` for every string those surfaces match against workflow prose. Write the result to `implementation/freeze-map.md` in the leaf root (control root) — one section per source file, each frozen token quoted in a code span, all coordinated-triple legs marked. Then snapshot the pre-edit state: for every frozen token, record `rg -c` per workflow file. This snapshot is the "before" side of the frozen-token grep-diff acceptance check.

**Stage 2 — batched per-file polish, shape first, density order.**
Four batches, each ending with the cheap gate pair (`contracts:verify` + the two prose tests directly: `bun .claude/hooks/tests/test-workflow-forbidden-phrases.ts && bun .claude/hooks/tests/test-normalize-agent-canonicalization.ts`) and one commit, so any breakage bisects to a batch:

1. Guides, protocols, kit files, and template prose outside machine-read blocks.
2. Mid-size runbooks: `startup.md`, `input-manifest.md`, `extension-composition.md`, `delegation.md`, `domain-routing.md` (verify its 18 embedded skill names against the filesystem), `blueprint-call.md`, `compact-boundary-resume.md`, `state-and-modes.md`, `verification.md`, `batching.md` (prose only; thresholds untouched → escalation).
3. Heavy contract runbooks: `handoff-schema.md` (navigation block and example labeling only; JSON examples untouched), `parallel.md`, `interaction-checkpoints.md`, `input-resolution.md`, `invoke-contract.md`, `halt.md` (duplicate H1/H2 fix), `mini-blueprint-plan.md` (spawn-lane diff-review), `patterns.md`, `phase-decomposition-rules.md`.
4. `orchestrator.md` and `skill-shape-contract.md`, cosmetic-only, followed immediately by `bun run hooks:selftest`.

Within every file: every quoted control token and halt code is copy-pasted from `freeze-map.md`, never retyped; the spawn-lane rule and the standalone-load dedup gate apply as synthesized in planning; each kept duplicate or unnormalized variant gets its recorded reason in the parity notes.

**Stage 3 — escalations and deferred findings (no prose fixes).**
Write the escalate-with-evidence batch (batching 70K/30K contradiction, checkpoint mandatory/optional tension, partitioning-guide trigger-map pointer, orphaned severity table) and the deferred-findings list (spawn-lane count reduction → leaf 18, contract-frozen expiring phrases, 400-line threshold tension) into `implementation/plan.md`'s `## Review Addendum` at execution time.

**Stage 4 — verification and parity closure.**
Re-run the frozen-token `rg -c` sweep and diff against the Stage 1 snapshot — the diff must be empty. Re-run the full ladder: `contracts:verify`, `hooks:selftest`, `framework:verify`. Confirm `git status` shows no modification under `fixtures/**` or `.spec-template/**`. Complete `implementation/parity-notes.md` — one section per changed file naming the preserved tokens, why behavior cannot change, and the protecting verification command — plus the recorded inventory partition and index-row updates where file purposes changed.

Parity notes live in one file (`implementation/parity-notes.md` in the leaf root), not scattered per-file — a single reviewable artifact is the pattern the acceptance criteria can actually check.

# Risks

- **Gate cost shapes the loop.** `framework:verify` chains ~35 verifiers; running it per batch would dominate execution time. The two full-ladder runs (baseline, closure) plus the cheap pair per batch is the right cost/coverage trade; a mid-execution full run is warranted only after batch 4's orchestrator edits. `package.json`
- **The prose tests are the tripwire, not the halt codes.** `test-workflow-forbidden-phrases.ts` matches phrasing, not just tokens; the freeze map must capture its full matched-string set before batch 1, or a Part II rewording breaks a test the token list never covered. Stage 1 blocks Stage 2 unconditionally. `.claude/hooks/tests/test-workflow-forbidden-phrases.ts`
- **Frozen tokens inside rewritten sentences.** The grep-diff catches deletions and count changes but not a token moved into a sentence whose new surrounding words break a multi-word matcher; for multi-word frozen phrases the snapshot must record the full matched string, not the token alone.
- **Worktree/control-root split.** Prose edits happen in the issue worktree; `freeze-map.md` and `parity-notes.md` are leaf artifacts in the control root. Mixing these up either loses the notes at merge or leaks implementation edits into the control root mid-flight.
- **Windows encoding.** The polish pass rewrites large prose files on Windows; `hooks:verify-mojibake` (inside `hooks:verify`/`framework:verify`) is the closure-time guard, and editors must preserve LF endings.

# Simpler Alternative

Polish only the trigger-map high-traffic runbooks and skip batch 1 and the long tail. Rejected for the same reason planning rejected it: the leaf's stated goal is all workflow prose under Part II, and the long tail (guides, protocols, kit) is where the cheapest clarity wins live with the least contract density. The staged batching already contains the risk the full pass carries.

# Checklist

- [ ] Stage 0: inventory recorded (46 = 9 + 3 + 34 or current live values); full gate ladder green baseline (`contracts:verify`, `hooks:selftest`, `framework:verify`); halt on red baseline.
- [ ] Stage 1: `implementation/freeze-map.md` written from live `rg` discovery over validation/, userprompt/, infrastructure/ (gates + enforcement engine), the two prose tests, and `contracts-verify.ts`; coordinated-triple legs marked; pre-edit frozen-token `rg -c` snapshot captured with full matched strings for multi-word phrases.
- [ ] Stage 2 batch 1 (guides/protocols/kit/templates-prose) edited; cheap gate pair green; committed.
- [ ] Stage 2 batch 2 (mid-size runbooks; domain-routing skill names filesystem-verified) edited; cheap gate pair green; committed.
- [ ] Stage 2 batch 3 (heavy contract runbooks; handoff-schema nav only; spawn-lane diff-review with recorded variants) edited; cheap gate pair green; committed.
- [ ] Stage 2 batch 4 (orchestrator.md, skill-shape-contract.md cosmetic-only) edited; cheap gate pair plus `hooks:selftest` green; committed.
- [ ] Stage 3: escalation batch and deferred findings written into `implementation/plan.md` `## Review Addendum`.
- [ ] Stage 4: frozen-token grep-diff empty; full ladder green; `git status` clean under `fixtures/**` and `.spec-template/**`; `implementation/parity-notes.md` complete with per-file sections, kept-variant reasons, inventory partition, index-row updates.

## Rebuttal Addendum

Response to Codex's independent implementation position. The two positions agree on the load-bearing shape — freeze-map before any edit, shape-classified density-ordered polish, fixtures excluded, `.spec-template` frozen, escalation batch instead of silent contradiction fixes, parity notes as the review ledger. The disagreements are about mechanical completeness, and both concessions below were verified live this pass.

**Concede and adopt: the inventory-command caution is real, and live verification makes it sharper than Codex stated.** Ran this pass: `git ls-files '.claude/workflow/**/*.md'` returns 41 files — it silently drops the 5 root-level files (`orchestrator.md`, `patterns.md`, `phase-decomposition-rules.md`, `skill-shape-contract.md`, `spec.md`), the highest-sensitivity files in the whole leaf. But the fix is simpler than Codex's `findstr`/`rg --hidden` pair: the plain pathspec `git ls-files '.claude/workflow/*.md'` alone returns all 46, because git pathspec `*` crosses directory boundaries (unlike shell glob). Stage 0 should use that single pathspec (my position's two-glob form also yields 46 but carries the misleading `**` form; drop it). Codex's `findstr` variant is cmd.exe-specific and should not appear in the execution plan for a Git Bash/PowerShell shell mix. `.claude/workflow/`

**Concede and adopt: Codex's freeze-map source list is more complete than mine.** `normalize.ts` and `test-parallel-execution-mandate.ts` both exist at Codex's cited paths and both match against workflow-prose surfaces; my Stage 1 sweep named the enforcement engine but not its sibling normalizer, and named two prose tests but not the parallel-mandate test. Synthesis should take Codex's eleven-source list as the Stage 1 sweep set, keeping my additions (full matched strings for multi-word phrases, coordinated-triple leg marking, the pre-edit snapshot). `.claude/hooks/infrastructure/enforcement/normalize.ts`

**Push back: Codex's verification story has no mechanical baseline.** Codex's step 7 says "inspect diffs for frozen-token drift," but inspection without a before-side is judgment, not verification. My Stage 1 `rg -c` per-token pre-edit snapshot plus the Stage 4 empty grep-diff is the checkable form of the same intent, and it is what the acceptance criteria can actually test. Same gap on the entry side: Codex runs gates only at the end ("before marking the implementation ready"), with no green-baseline run before edits — a pre-existing red gate would then be indistinguishable from polish breakage. Stage 0's full-ladder baseline must survive synthesis.

**Push back: "targeted hook tests for the touched contract surfaces" is under-specified as a mid-run cadence.** Choosing test targets per file re-introduces per-file judgment exactly where drift risk lives. The fixed cheap pair (`contracts:verify` + the two prose tests) after every batch, one commit per batch for bisectability, and full ladder only at baseline and closure is deterministic and respects the measured gate-cost asymmetry (`framework:verify` chains ~35 verifiers). `package.json`

**Push back: parity notes need one home, not a per-file scatter.** Codex's "parity note per changed file" matches planning, but leaves the artifact location undefined. A single `implementation/parity-notes.md` in the leaf root with one section per file is the reviewable form; thirty-odd scattered notes are not checkable at closure.

**Reject: the two-pass Simpler Alternative.** Codex's reduced slice (freeze map + low-risk guides only, dense runbooks deferred) is safer per pass but leaves the leaf half-done by its own admission, and the second pass would re-pay the freeze-map validity window: tokens frozen today must be re-verified when the deferred pass finally runs. Batching inside one pass (my Stage 2) delivers the same risk isolation without splitting the leaf.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Claude independent implementation position written from implementation/plan.md, inherited planning/plan.md, and live grounding (inventory re-verified at 46 = 9 + 3 + 34; enforcement engine path corrected to `.claude/hooks/infrastructure/enforcement/engine.ts`; gate-cost asymmetry measured from package.json) (2026-07-04).
- Claude rebuttal addendum written against Codex's independent implementation position; live-verified the `**` pathspec gap (41 vs 46) and the existence of Codex's two additional freeze-map sources (2026-07-04).
