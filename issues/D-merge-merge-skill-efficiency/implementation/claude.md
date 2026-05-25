# Position

This is Claude's initial independent implementation position. `implementation/codex.md` has not been read for this pass. Inputs: the synthesized `planning/plan.md` (post-operator-override), the placeholder `implementation/plan.md`, the framework's reference index, and live host-codebase evidence under `.claude/workflow/scripts/` and `package.json`.

The synthesized planning brief is execution-shaped on the surviving decisions (determinism contract, D6 stderr-filter, D5 deferral, surviving-scripts three-condition test, line/byte budget, remediation-first coordination). It explicitly leaves two open implementation sub-decisions: helper-script placement and fixture placement (`Decisions` #9 and #10). The implementation plan must close both before the work begins, and several other execution-grade specifics need to be pinned that planning correctly stopped short of: the per-file application order across the four runtime SKILL.md files, the per-C-step verification cadence, the literal text shape for the eight D1–D8 recipes (especially D6), the replay-tool design for the spawn-lane-mandate transcript, and the order in which the surviving workstreams land relative to each other.

The operator override's removal of the canonical-source / install / parity stack changes the execution shape in two non-obvious ways planning already captured at the decision level but the implementation plan must absorb structurally: (a) every C-step must be applied four times with a manual verification gate after each file, because there is no parity tool to catch drift between the four runtime mirrors after a future edit; and (b) the implementation plan's checklist structure should mirror the per-file cadence (one sub-bullet per file per C-step) rather than the more natural "one bullet per C-step" structure, because the override makes 4-way replication the dominant cost and the checklist is where that cost gets either tracked or lost.

# Recommended Direction

I recommend a **single-PR-per-phase implementation in eight ordered phases**, with both open sub-decisions resolved toward framework-repo placement, and a specific per-file cadence for the text-reshape workstream.

## Resolving the two open sub-decisions

**Helper-script placement (Decisions #9): framework-repo `.claude/workflow/scripts/`.** Three reasons:

1. **Host-codebase precedent is unambiguous.** The framework already places workflow-level deterministic helpers at `.claude/workflow/scripts/contracts-verify.ts`, `.claude/workflow/scripts/generate-skill-deps.ts`, `.claude/workflow/scripts/git-executor.ts`, and `.claude/workflow/scripts/test-satellite-network-blueprint.ts`. The Standard Review Sequence's host-codebase-fit rule says reuse the existing primitive over introducing a parallel one. Per-skill `scripts/` 4-way duplication would introduce a new primitive (`.claude/workflow/scripts/` exists, per-skill `scripts/` for framework-helper logic does not) and violate the rule.
2. **The script semantics are framework-repo-specific.** `audit-reference-index-drift.ts` reads `.claude/docs/reference-index.md`. `classify-merge-for-docs-review.ts` triggers on framework-doc paths and commit-message patterns drawn from the framework's commit style. These scripts only have meaning when merging a framework worktree. Co-locating them with the framework's reference index is correct (`.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`).
3. **`framework:verify` wiring is free.** Adding new lanes to `package.json` is a one-line operation; chaining them into the `framework:verify` aggregate is one append. With per-skill placement, the scripts sit outside the verify gate entirely and can rot silently.

The invocation path from the skill body becomes a literal framework-repo-relative path (`bun .claude/workflow/scripts/audit-reference-index-drift.ts $BASE_REF $HEAD_REF`). When `merge-issue` is invoked from a non-framework consumer project, the path does not resolve and the skill body's clause must guard with a pre-check (`test -f .claude/workflow/scripts/audit-reference-index-drift.ts`) before invocation. The clause runs as a no-op outside the framework repo, which is the correct behavior — there is no reference index to audit.

The operator override forbids canonical author-time source and parity machinery for the SKILL.md text. It does NOT forbid framework-repo placement for helper scripts. The override's spirit is "don't generate or materialize the four runtime SKILL.md files from a single source"; it does not extend to "every artifact the skill touches must live inside the skill's install folder." Reading the override's scope narrowly is the right call here.

**Fixture placement (Decisions #10): framework-repo `.claude/workflow/fixtures/merge-issue/`.** This is a new placement location (the framework has no existing `.claude/workflow/fixtures/` directory), so the host-codebase-fit rule is in tension. But the alternative — per-skill `kits/` duplicated 4-way for a 38 KB transcript — has even less precedent (the existing framework skills use `.claude/skills/<skill>/test/` for fixtures, not `kits/`, and the `kits/` convention belongs to the user-skill that does not have a framework registry seat). Given the choice between "new framework-repo placement that matches the existing workflow-scripts neighborhood" and "4-way duplication of test data in a per-skill convention that the framework registry does not use for fixtures," the framework-repo single-source path is the lesser evil. The 38 KB transcript is read once during replay verification and is not loaded by the LLM at skill-invocation time; the runtime invocation cost of single-source placement is zero.

If synthesis pushes back, my fallback ordering is: per-skill `kits/` duplicated 4-way, accepting the 4× duplication cost. The override accepts manual sync for skill text; extending the same manual-sync posture to fixtures is internally consistent. But I would only adopt this fallback if Codex's rebuttal surfaces a host-codebase-fit argument I have missed.

## Phased execution structure

Eight phases. Each phase is one PR. The eight-PR cadence is heavier than a "one big PR" approach but pays for itself in reviewability and revert-ability — every phase is a checkpoint the operator can ship or roll back independently.

**Phase 1 — Gate on `merge-audit-remediation`.** No code change. Confirm the remediation issue has landed (or has an operator-signed deferral note in this issue's addendum log) before any other phase opens. Read `issues/<state>-merge-audit-remediation/planning/plan.md` and `implementation/plan.md` to identify (a) overlapping clauses in the SKILL.md surface, (b) any preservation constraints the remediation lays down that this issue must respect, and (c) the rebase base for Workstream C. Output: a one-page coordination note in this issue's `## Addendum Log` (`.claude/workflow/orchestrator.md`).

**Phase 2 — Author and test the two new helper scripts in isolation.** Write `audit-reference-index-drift.ts` and `classify-merge-for-docs-review.ts` under `.claude/workflow/scripts/`. Each script accepts two git refs (base and head) plus optional path/scope flags. Output schema is locked: per-row JSON `{change_kind, path, sibling_precedent_row, scriptable_verdict}` where `scriptable_verdict ∈ {inline-repair-eligible, route-back-required, ambiguous}` plus a top-level `unscriptable_reasons` summary for the `ambiguous` rows (`.claude/docs/reference-index.md`). Add `package.json` lanes (`docs:audit-drift`, `docs:classify-merge`) and append both to `framework:verify`. Author fixture-input tests under `.claude/hooks/tests/` matching the existing convention (`test-contracts-verify.ts` is the precedent). At this phase the skill body does not yet invoke the scripts; they exist standalone with passing tests.

**Phase 3 — Surgical hygiene.** Three small workstreams in one PR, applied to all four runtime SKILL.md files:

- E.1, E.2 — Remove `clean-temp-done.ts` and `rename-temp-done.ts` from every `~/.claude/skills/{merge-issue,tamdoma-merge-issue}/scripts/` and `~/.codex/skills/{merge-issue,tamdoma-merge-issue}/scripts/` tree.
- F.1, F.2, F.3, F.4 — Cross-reference fixes. F.1 default: remove the broken `## Locked Text Fragments` pointer in both Tamdoma variants. F.2: local-mirror the grill-with-docs methodology in a one-line citation with `last_verified_at: 2026-05-25` rather than a live URL. F.3: define the safe-delete branch workflow inline in step 6 (the planning brief named the gap but did not propose a closing edit; my proposed phrasing is "run `git branch -d <branch>` when the branch's tip commit is reachable from the merge target; on failure exit with the branch retained and report"). F.4: rewrite the base SKILL.md's reference to the variant's `## Anchor Capture Format` so the base does not assume runtime overlay merging (the literal SKILL.md loading surface is one file at a time per `.claude/docs/llm-context.md` and `.claude/docs/framework-overview.md`).
- E.3 — Apply the three-condition test to the five surviving scripts (`resolve-worktree.ts`, `auto-commit-if-dirty.ts`, `merge-branch.ts`, `list-stale-worktrees.ts`, `delete-branch.ts`). My pre-implementation read: none of the five currently has a named workflow step in the SKILL.md body that invokes it. Default outcome: delete all five from all four install trees. If the implementation engineer can show that the deterministic-output condition (c) is met for any specific helper, force-justify keep with an inline invocation site added to the SKILL.md body — but the default expectation after the override is that the five surviving scripts are dead.

Phase 3 is a small PR. It has the highest signal-to-effort ratio and the lowest regression risk.

**Phase 4 — Apply the C-workstream internal DRY + reshape to all four files.** Per-file cadence: apply C.1 to file 1 (`.claude/skills/merge-issue/SKILL.md`), verify, apply C.1 to file 2 (`.codex/skills/merge-issue/SKILL.md`), verify, apply C.1 to file 3 (`.claude/skills/tamdoma-merge-issue/SKILL.md`), verify, apply C.1 to file 4 (`.codex/skills/tamdoma-merge-issue/SKILL.md`), verify. Then C.2 across all four. Then C.3, etc. The per-file verification step is a manual operator read confirming the file still parses as a SKILL.md, the frontmatter is intact, and the post-edit body is shorter than the pre-edit body (the C-steps are all reductions or moves, not additions). This cadence makes future drift easier to spot because each phase moves all four files in lockstep; it costs more wall-clock than "do file 1 fully then file 2 fully" but the override makes drift the dominant maintenance risk and the lockstep cadence directly addresses it.

C.1 through C.9 are applied to base files and Tamdoma overlays per their respective scope. C.10 (rebase onto remediated base) is a sanity step that runs once before the reshape — confirming that the remediation issue's edits are present in the file being reshaped.

**Phase 5 — Add the eight D1–D8 named recipes to the "Edge cases" tail section of each base SKILL.md.** D8 is the only purely-additive step in the D-workstream; the rest of D (D.1, D.2, D.3, D.4, D.5, D.6, D.7) is pins, not new recipes. Recipe texts I propose:

- D1 (worktree-branch-behind-main) — Detect via `git rev-list --count main..HEAD == 0 && git rev-list --count HEAD..main > 0`. Resolve by rebasing the worktree branch on main; if rebase fails, escalate to the operator with the failing files listed.
- D2 (worktree-branch-dirty-on-entry) — Detect via `git status --porcelain` returning non-empty. Resolve by invoking `auto-commit-if-dirty.ts` ONLY IF that script survives the three-condition test in phase 3; otherwise instruct the operator to commit or stash before re-invoking.
- D3 (three-way-prefix-drift) — Detect when the main checkout, the worktree, and the staged rename all carry different prefixes for the same slug. Resolve by reconciling to the staged rename target (the next-state prefix); the spawn-lane-mandate session is the canonical example.
- D4 (main-moved-mid-session) — Detect by re-reading `git rev-parse main` at the start of the merge and comparing to the value read at session entry. If different, abort the merge and instruct the operator to re-enter from a fresh state read.
- D5 (two-commit-cleanup) — Name the pattern (one commit on the worktree branch, then a second commit after the merge to finalize the broadcast and worktree cleanup). DEFER the semantic specifics to `merge-audit-remediation` per the planning decision. The recipe text reads: "See `merge-audit-remediation` for the cleanup-commit ordering contract; do not author cleanup-commit semantics here."
- D6 (Windows CRLF stderr noise) — Filter the literal string `LF will be replaced by CRLF` from piped stderr+stdout in skill clauses that read git output. NOT `core.safecrlf=false`. NOT a `.gitattributes` change. Concrete recipe: `git ... 2>&1 | grep -v 'LF will be replaced by CRLF' || true`.
- D7 (patch-capture-and-replay-across-hard-reset) — When a hard reset is needed mid-merge, capture the working tree's uncommitted changes with `git diff > /tmp/<slug>.patch` before reset, then `git apply /tmp/<slug>.patch` after. The spawn-lane-mandate session invented this step inline; the recipe pre-names it.
- D8 (broadcast-bullet-overflow) — The broadcast script enforces a bullet ceiling. When the natural broadcast body exceeds the ceiling, the recipe instructs the operator to split into two broadcasts rather than truncating mid-bullet.

These recipe texts are my proposals; the implementation engineer should treat them as starting drafts subject to acceptance-criteria review.

**Phase 6 — Wire the deterministic scripts into the skill body.** D.1 and D.2 from the planning brief: the base SKILL.md body now invokes `audit-reference-index-drift.ts` and `classify-merge-for-docs-review.ts` at the appropriate clauses. The clauses are: pre-merge audit (`## Documentation and Index Maintenance` or its post-reshape equivalent in the tail section) for `audit-reference-index-drift.ts`; post-merge documentation-review trigger for `classify-merge-for-docs-review.ts`. Each invocation is guarded by a `test -f .claude/workflow/scripts/<name>.ts` check so the skill runs as a no-op outside the framework repo. The LLM-judgement clause is inlined immediately after each script invocation, with the prompt narrowed to "rows the script flagged as `ambiguous`."

**Phase 7 — Capture the spawn-lane-mandate transcript fixture and the three synthetic fixtures; author the replay tool.** Fixture path: `.claude/workflow/fixtures/merge-issue/spawn-lane-mandate.transcript.md` (single source per the framework-repo placement decision). Synthetic fixtures: `.claude/workflow/fixtures/merge-issue/clean-ff.transcript.md`, `drift-ambiguity.transcript.md`, `conflict-stop.transcript.md`. Replay tool: `.claude/workflow/scripts/replay-merge-fixtures.ts` — reads each fixture, walks operator tool calls, asserts each is covered by either a named recipe in the current SKILL.md body or by the prescribed happy/conflict sequence. Output: per-fixture pass/fail with the list of unmatched operator actions. Wire into `package.json` (`docs:replay-merge-fixtures`) and append to `framework:verify`. The replay tool is operator-invokable for ad-hoc verification but also runs in CI.

**Phase 8 — Operator-verified acceptance criteria sweep.** No code change. The operator reads each of the four runtime SKILL.md files and confirms each acceptance criterion #1 through #13. The line/byte budget (≤ 200 lines or ≤ 14 KB happy-path body) is measured directly. One-pin-per-rule (push, broadcast, no-prompt, finalize-message each appear exactly once) is verified by `grep` count. The transcript fixture replay (acceptance criterion #9) is verified by running `bun run docs:replay-merge-fixtures`. The cross-reference repairs (acceptance criterion #12) are verified by `grep` for the broken pointers. The Tamdoma frontmatter (acceptance criterion #13) is verified by inspection. If any of the four files fails any acceptance criterion, the implementation engineer applies a sharpening edit and the operator re-verifies that file.

## Coordination order

- `merge-audit-remediation` lands first (Decisions #5 / Phase 1).
- Phase 2 (helper scripts in isolation) can land in parallel with the remediation issue because it touches `.claude/workflow/scripts/` and not the SKILL.md surface.
- Phases 3–8 are strictly sequential and gated on the remediation issue's merge.
- Within Phase 4, the per-file lockstep cadence is sequential per-C-step but parallel within a C-step across files would be unsafe given the operator's manual-sync posture; lockstep across files within each C-step is correct.

## Material additions beyond the planning brief

These are execution-grade specifics the planning brief left implicit:

1. **Per-C-step lockstep cadence across four files.** The planning brief enumerates C.1 through C.11 but does not specify the per-file cadence within each C-step. My recommendation above (apply C.X to all four files before moving to C.X+1) is the cadence that minimizes drift accumulation.
2. **Concrete D6 recipe text.** The planning brief locks the stderr-filter form but does not provide a runnable invocation. My proposed `git ... 2>&1 | grep -v 'LF will be replaced by CRLF' || true` is a one-liner the skill body can use directly.
3. **Concrete D7 recipe text.** The planning brief lists D7 (patch-capture-and-replay across hard reset) in the deliverable list but does not name the steps. My proposed `git diff > /tmp/<slug>.patch` / `git apply` recipe is grounded in the spawn-lane-mandate session.
4. **Replay tool design.** The planning brief locks the replay contract (every operator tool call from the fixture is either covered by a named recipe or by the prescribed happy/conflict sequence) but does not name a tool. My proposed `.claude/workflow/scripts/replay-merge-fixtures.ts` closes this gap.
5. **Skill-body guard pattern for framework-repo-only scripts.** The planning brief assumes the scripts are invoked; my proposed `test -f .claude/workflow/scripts/<name>.ts` guard pattern makes the skill body safe to invoke from non-framework consumer projects.
6. **Inline phrasing for the safe-delete branch workflow (F.3).** The planning brief flagged F.3 as a gap; my proposed phrasing closes it.

## What I deliberately do NOT add

- I do NOT propose a parity-check tool or a skill-shape verifier. The operator override forbids parity machinery. The skill-shape invariants (line/byte budget, one-pin-per-rule) remain operator-verified acceptance criteria per Decisions #7. Implementation can add operator-runnable diff helpers (just `diff -q`) but no automated gate.
- I do NOT propose any change to the `cast-broadcast-framework-update` skill body, even though broadcast guidance is referenced from the merge-issue body. Per Non-Goals (`planning/plan.md`).
- I do NOT propose changes to `consult-issue`, `check-issue`, `implement-issue`, or `merge-audit-remediation`'s body. Per Non-Goals.
- I do NOT propose promoting any of the five surviving helper scripts to primary execution paths. Decisions #6 plus the three-condition test default to remove. Promotion would be a scope expansion.

# Risks

1. **Per-C-step lockstep cadence is harder to actually do than to plan.** The implementation engineer may be tempted to finish file 1 fully before starting file 2 (the more natural cognitive flow). If they do, drift between files accumulates across C-steps and the post-Phase-4 acceptance sweep finds a constellation of small inconsistencies. *Mitigation:* the implementation plan's checklist mirrors the cadence (one sub-bullet per file per C-step); the operator verifies after each C-step rather than after each file.

2. **Framework-repo placement of helper scripts assumes the skill body can detect its working directory.** If the operator invokes `merge-issue` while `cd`'d into a worktree but not the framework repo (e.g., a consumer project), the `test -f .claude/workflow/scripts/audit-reference-index-drift.ts` guard correctly fails and the skill no-ops. If the operator invokes from the framework repo's worktree root, the guard correctly passes. The risk is the in-between: an operator who somehow has a partial `.claude/workflow/scripts/` tree (e.g., a stale or partial checkout). *Mitigation:* the script's first line checks for `.claude/docs/reference-index.md` and exits 0 (no-op) if absent; the script's output schema includes an explicit `framework_repo_detected: boolean` field the LLM-judgement step can branch on.

3. **D7 (patch-capture-and-replay) recipe is grounded in one transcript.** The spawn-lane-mandate session is the only known operator instance of patch-capture-across-hard-reset. The recipe may not generalize to other hard-reset scenarios. *Mitigation:* the recipe is named in the tail section with a "if this exact recipe does not apply to your case, escalate to the operator" escape clause; the synthetic conflict-stop fixture in Phase 7 does not exercise D7, so the test surface is narrow.

4. **D8 (broadcast-bullet-overflow) recipe assumes the broadcast script's bullet ceiling is already known.** Decisions #5 in the planning brief mentions the broadcast script enforcing both bounds. If the actual broadcast script's ceiling is not pinned in this issue's scope (it touches the merge skill's body, not the cast skill's body), the recipe references a magic number that may not match the script's behavior. *Mitigation:* read `~/.claude/skills/cast-broadcast-framework-update/SKILL.md` once during Phase 5 to confirm the ceiling; if the ceiling is not explicit in the cast skill, raise it to the operator before writing D8.

5. **Manual sync drift between the four files post-merge.** The operator override accepts ongoing 4-way manual sync as the maintenance posture. Future skill-text edits (post this issue's merge) can silently drift between `.claude` and `.codex` or between base and Tamdoma. The acceptance criteria do not enforce ongoing parity. *Mitigation:* the issue does not propose to solve this; it is the cost the operator has accepted. The implementation engineer should leave a comment in the addendum log noting that post-merge drift detection is an operator's manual responsibility, NOT a missing acceptance criterion.

6. **Coordination drift with `merge-audit-remediation` between Phase 1 and Phase 4.** If the remediation issue lands in main between Phase 1 and Phase 4 with a different surface than expected, Phase 4's reshape may overwrite a remediation edit. *Mitigation:* Phase 4's first action is `git log .claude/skills/merge-issue/SKILL.md` (and the `.codex` mirror) to confirm the remediation commit is present in the file being reshaped, before the reshape begins. C.10 in the planning brief makes this an explicit step.

7. **Fixture placement at `.claude/workflow/fixtures/merge-issue/` is a new placement location.** No other directory under `.claude/workflow/` carries that name today. A reviewer may correctly object that this introduces a new placement primitive when per-skill `kits/` exists. *Mitigation:* the recommended-direction text above lays out the trade-off explicitly; synthesis can override toward per-skill `kits/` duplicated 4-way if the host-codebase-fit objection lands.

8. **`framework:verify` lane growth.** Phases 2 and 7 each add new `package.json` lanes plus chain entries. `framework:verify` is already long. Verify-time may grow noticeably if the new scripts do heavy git operations. *Mitigation:* the helper scripts operate on `git diff --name-status` output across a single commit range; the replay tool reads four fixture files. Both should be sub-second.

9. **Phase ordering assumes the operator wants the eight-PR cadence.** If the operator prefers a smaller PR count, Phases 3 and 4 could be combined (small hygiene plus large reshape in one PR), and Phases 5 and 6 could be combined (recipes plus script wiring in one PR). *Mitigation:* the simpler-alternative section below names the collapse paths explicitly.

10. **The spawn-lane-mandate transcript may not be cleanly extractable from the prior session log.** The planning brief commits to capturing the transcript but the actual transcript may be incomplete or contain operator-private material. *Mitigation:* if extraction fails, the fixture is replaced by a hand-curated synthetic that covers the same friction points (three-way drift, main-moved-mid-session, two-commit cleanup, patch-capture-replay) — the planning brief's replay contract is the operator actions, not the literal transcript bytes.

# Simpler Alternative

**Collapse Phases 3 and 4 into one PR, collapse Phases 5 and 6 into one PR, drop Phase 7 in favor of operator-spot-checked acceptance.** Total: four PRs instead of eight.

Why this is worth considering:

- The eight-PR cadence is optimal for review granularity but the operator override has already accepted ongoing 4-way manual sync as the dominant maintenance cost. Adding eight PRs of review overhead on top of the manual-sync posture is heavy.
- Phases 3 and 4 both touch the four runtime SKILL.md files. Combining them into one PR loses revert-granularity but the combined PR is still smaller than a typical refactor PR.
- Phases 5 (D-recipes added to tail section) and 6 (script wiring at named clauses) are both additions in the same files. Combining them is natural.
- Phase 7's full replay-tool infrastructure may be overkill. An operator-spot-checked acceptance — the operator manually reads the transcript and confirms each operator action is covered — captures 80% of the replay contract's value at 10% of the implementation cost.

What you give up:

- Revert-granularity on the hygiene work (Phases 3 + 4 collapsed means a Phase 3 regression cannot be reverted without losing Phase 4).
- CI-enforced fixture replay (Phase 7 dropped means future regressions don't surface in `framework:verify`).
- The replay-tool's structural value as living documentation of the merge contract.

When this alternative wins:

- If the operator wants the refactor to land in days, not weeks, the four-PR cadence finishes faster.
- If `merge-audit-remediation` is being prepared for landing concurrently and a coordination window matters, the smaller PR count reduces conflict surface.
- If the implementation engineer has lower confidence in writing the replay tool cleanly, dropping Phase 7 reduces blast radius.

When the full plan wins:

- If the goal is durable acceptance enforcement (the line/byte budget, one-pin-per-rule, and replay contract are all enforceable indefinitely), Phase 7's replay tool plus the per-PR cadence is the correct posture.
- If the operator override's manual-sync cost is high enough that even small drift between the four files is unacceptable, the per-C-step lockstep cadence in Phase 4 needs the operator-verification gate after each C-step, which is easier to enforce in eight PRs than four.

I recommend the **full eight-phase plan** as primary, with the four-PR collapse explicitly named as fallback if synthesis surfaces a coordination-window constraint with `merge-audit-remediation`.

# Checklist

This is the consultant-side checklist; the brief's `## Detailed Checklist` is the canonical execution contract and `implementation/plan.md` will absorb these closures into its `## Ordered Execution Structure` after synthesis.

- [ ] Synthesis closes Decision #9 (helper-script placement). Recommended: framework-repo `.claude/workflow/scripts/`. Fallback: per-skill `scripts/` duplicated 4-way.
- [ ] Synthesis closes Decision #10 (fixture placement). Recommended: framework-repo `.claude/workflow/fixtures/merge-issue/`. Fallback: per-skill `kits/` duplicated 4-way.
- [ ] Synthesis confirms the per-C-step lockstep cadence across the four runtime SKILL.md files (apply C.X to all four, verify, then C.X+1).
- [ ] Synthesis confirms the eight-phase execution structure OR adopts the four-PR collapse from the simpler-alternative section.
- [ ] Synthesis confirms my proposed D6 recipe text (`grep -v 'LF will be replaced by CRLF'`) and the D7 patch-capture-replay recipe.
- [ ] Synthesis pins the replay tool's interface (input: fixture path; output: per-fixture pass/fail with unmatched operator-action list).
- [ ] Synthesis confirms the skill-body guard pattern (`test -f .claude/workflow/scripts/<name>.ts` before invocation) for framework-repo-only scripts.
- [ ] Synthesis confirms Phase 1's gate-on-remediation contract: read `issues/<state>-merge-audit-remediation/`, identify overlap surfaces, record a coordination note in this issue's addendum log before any other phase opens.
- [ ] Synthesis confirms Phase 8's operator-verified acceptance sweep is the canonical enforcement of acceptance criteria #1 through #13.
- [ ] Synthesis confirms no parity tool, no skill-shape verifier, and no install/materialization script is added (per operator override).
- [ ] Synthesis confirms no change to `cast-broadcast-framework-update`, `consult-issue`, `check-issue`, `implement-issue`, or the seed-issue series flow.

## Rebuttal Addendum

This addendum responds to `implementation/codex.md`'s independent implementation position (lines 1–108 of that file). It does not read or answer Codex's pending rebuttal addendum.

### Convergence on the two open implementation sub-decisions

Both consultants independently resolved Decisions #9 and #10 to framework-repo placement: `.claude/workflow/scripts/` for helpers, `.claude/workflow/fixtures/merge-issue/` for fixtures. Codex's reasoning on Decision #9 (host-codebase precedent, framework-repo-specific semantics, `framework:verify` wiring) is identical to mine. On Decision #10 Codex also lands on `.claude/workflow/fixtures/merge-issue/` despite that being a new directory under `.claude/workflow/`; the independent convergence on a placement-with-no-existing-precedent is the strongest possible signal that synthesis should adopt it without the per-skill `kits/` fallback. Both sub-decisions can be treated as closed.

### Convergence on the stale-brief rewrite as a pre-Phase-1 step

Codex frames implementation synthesis as needing to rewrite `implementation/plan.md` before any execution begins — removing the inherited canonical-source / install / parity / generated-header language and restating the actual implementation scope from `planning/plan.md`. I treated this as implicit (my eight-phase plan presupposes the rewrite) but did not make it a separate phase. Codex is right to make it explicit. The implementation brief should add a pre-Phase-1 step: rewrite the brief to match the operator-overridden planning synthesis before any other phase opens. Otherwise an implementation engineer reading the placeholder verbatim will reintroduce rejected scope.

### Adoption: Tamdoma variant frontmatter naming inherited base behaviors

Codex's checklist item "Update the Tamdoma variant frontmatter so inherited push, broadcast, and cleanup behavior is visible to a reader of that file alone" is a real gap I missed. SKILL.md is loaded one file at a time at runtime; the variant is not merged with the base at load time. A reader of the variant who does not also have the base open has no way to know what push, broadcast, and cleanup behaviors the variant inherits. Codex's addition is correct. I adopt it for inclusion in the implementation brief, and pair it with my F.4 (the base SKILL.md must not reference the variant's `## Anchor Capture Format` as if the two were merged at load time) — these are two sides of the same load-surface contract.

### Adoption: nuanced surviving-script disposition

Codex keeps `resolve-worktree.ts`, `auto-commit-if-dirty.ts`, and `merge-branch.ts` after each receives an explicit invocation clause, explicit inputs, and deterministic-output expectation — with concrete tightening notes (`resolve-worktree.ts` should not rely on no-argument listing; `auto-commit-if-dirty.ts` must use the pinned finalize message; `merge-branch.ts` must use pre-merge ancestry probing). My position defaulted to delete-all-five.

Codex's posture is the more defensible one. The planning brief's three-condition test (Decisions #6) explicitly allows keeping when all three conditions are met; my default-to-delete-all over-applied the operator override's spirit beyond the override's literal scope. The override forbids canonical source / install / parity machinery; it does not forbid kept-with-tightening helper scripts. I retract my default-to-delete-all-five posture and adopt Codex's per-script disposition. The implementation brief should record per-script outcomes:

- `resolve-worktree.ts` — keep with no-argument-listing tightening
- `auto-commit-if-dirty.ts` — keep with pinned-finalize-message tightening (aligns with planning D.3)
- `merge-branch.ts` — keep with pre-merge ancestry probing (aligns with planning D.6)
- `list-stale-worktrees.ts` — evaluate against the three-condition test during implementation; default delete
- `delete-branch.ts` — evaluate against the three-condition test during implementation; default delete (its invocation surface is F.3, which becomes inline phrasing rather than a script call)

### Sharpening: per-C-step lockstep cadence across four files

Codex does not address the per-C-step cadence explicitly. The checklist says "Apply the same accepted rule set to all four files by hand" — implying per-rule application but not specifying whether the cadence is per-file-finish-then-next-file or per-C-step-across-all-files-then-next-C-step.

This is not a small detail under the operator override. With 4-way manual sync as the accepted maintenance posture, drift accumulation is the dominant maintenance risk. A per-file cadence (finish file 1, then file 2, then file 3, then file 4) lets drift compound across C-steps: a later C-step on file 4 may not have the same starting state as the corresponding C-step on file 1. A per-C-step lockstep cadence (apply C.1 to all four, verify, then C.2 to all four, verify, etc.) keeps the four files in lockstep through each transformation and makes drift visible immediately rather than at the end.

I do not believe Codex disagrees with the lockstep cadence on the merits; the silence is a gap, not a contradiction. The synthesis should make the cadence explicit, including a per-file sub-bullet structure in the implementation brief's `## Detailed Checklist` so the cadence is enforced by the checklist itself.

### Sharpening: replay-tool design

Codex's checklist includes "fixture coverage" for the two new helper scripts but does not name a separate replay tool for the merge-skill transcript fixtures. Acceptance criterion #9 in the planning brief ("Every operator action from that session is either covered by a named recipe or by the prescribed happy/conflict sequence") is a contract that needs a checker, not just a fixture sitting on disk.

The synthesis should adopt a `.claude/workflow/scripts/replay-merge-fixtures.ts` that walks each fixture, asserts every operator tool call is covered by either a named recipe in the current SKILL.md body or by the prescribed happy/conflict sequence, and reports per-fixture pass/fail with the list of unmatched operator actions. Wire into `package.json` (`docs:replay-merge-fixtures`) and append to `framework:verify`. Without this tool, the replay contract is only operator-spot-checked — strictly weaker than what the planning brief committed to.

### Sharpening: literal recipe texts and skill-body guard pattern

These are additive contributions where my position fills gaps Codex's position left open. None contradict Codex; the synthesis should adopt them:

- **D6 literal recipe**: `git ... 2>&1 | grep -v 'LF will be replaced by CRLF' || true`. Codex says "stderr filtering"; planning Decision #3 says "stderr-filter form." Neither names the runnable one-liner the skill body needs.
- **D7 literal recipe**: `git diff > /tmp/<slug>.patch` before reset, `git apply /tmp/<slug>.patch` after. Grounded in the spawn-lane-mandate session.
- **D5 deferral phrasing**: "See `merge-audit-remediation` for the cleanup-commit ordering contract; do not author cleanup-commit semantics here." Codex's checklist mentions D5 deferral but does not pin the recipe-tail text.
- **Skill-body guard pattern**: `test -f .claude/workflow/scripts/<name>.ts` before invocation, so the skill body runs as a no-op outside the framework repo. Codex correctly identifies the issue in Risk #3 ("name their repo-root precondition") but does not specify the guard pattern; the literal `test -f` form makes the mitigation concrete.
- **F.3 inline phrasing**: "run `git branch -d <branch>` when the branch's tip commit is reachable from the merge target; on failure exit with the branch retained and report." Codex's checklist includes F.3 but does not propose phrasing.

### Defense: eight-phase PR cadence vs flatter structure

Codex's checklist is organized by topic (synthesis first, dependency, helpers, cleanup, reshape, verification) but does not specify PR boundaries. My eight-phase proposal is one PR per phase.

The operator override makes per-PR revert-granularity more valuable, not less. With 4-way manual sync as the accepted maintenance posture, future skill-text edits can silently drift between runtimes; the eight-PR cadence creates explicit verification gates after each meaningful unit of work — gates that are easier to enforce in a small PR than in a large one. Codex's flatter structure is compatible with the eight-PR cadence (nothing in Codex's checklist forbids breaking the work into eight PRs), so this is not a real fork. The synthesis should adopt the eight-phase cadence as the default, with the four-PR collapse from my `# Simpler Alternative` as the explicit fallback if synthesis surfaces a coordination-window constraint with `merge-audit-remediation`.

### No new disagreements

Beyond the points above, Codex's position and mine converge. I find no point in Codex's recommendation I want to argue against on the merits; the differences are gaps (one consultant left implicit what the other made explicit), not contradictions.

### Summary

- Both consultants converge on framework-repo placement for helpers and fixtures (Decisions #9 and #10 closed).
- Codex's pre-Phase-1 implementation-brief rewrite, Tamdoma variant frontmatter requirement, and nuanced per-script surviving-script disposition are stronger than my original position; I adopt them.
- My per-C-step lockstep cadence, replay-tool design, literal D6/D7/D5 recipe texts, skill-body guard pattern, F.3 phrasing, and eight-phase PR cadence fill gaps in Codex's position; the synthesis should adopt them.
- No substantive disagreement remains. Synthesis should be able to produce one coherent execution brief that integrates both positions cleanly.

## Addendum Log

- 2026-05-25 — Initial independent implementation position written by Claude. Based on the synthesized `planning/plan.md` (post-operator-override), the placeholder `implementation/plan.md`, the prior `planning/claude.md`, live host-codebase evidence under `.claude/workflow/scripts/` (`contracts-verify.ts`, `generate-skill-deps.ts`, `git-executor.ts`, `test-satellite-network-blueprint.ts`), `package.json` (`framework:verify` lane composition), and `.claude/docs/validation.md` (`.claude/docs/validation.md`). Codex's implementation position has not been read. Position closes both open implementation sub-decisions toward framework-repo placement, proposes an eight-phase execution structure with per-C-step lockstep cadence across the four runtime SKILL.md files, and adds six execution-grade specifics beyond what the planning brief made explicit.
- 2026-05-25 — Claude rebuttal addendum written. Responds to `implementation/codex.md`'s independent implementation position only (lines 1–108 of that file); Codex's pending rebuttal addendum was not read. Converges with Codex on framework-repo placement for both helpers and fixtures (Decisions #9 and #10 closed). Adopts Codex's pre-Phase-1 implementation-brief rewrite, Tamdoma variant frontmatter requirement, and nuanced per-script surviving-script disposition (retracting my default-to-delete-all-five posture). Sharpens per-C-step lockstep cadence, replay-tool design (`.claude/workflow/scripts/replay-merge-fixtures.ts`), literal D6/D7/D5 recipe texts, skill-body guard pattern (`test -f`), F.3 inline phrasing for safe-delete, and eight-phase PR cadence. No substantive disagreement remains.
