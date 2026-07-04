# Implementation Plan

Issue root: `issues/open/polish-framework-quality/03-prose-config-bridges/13p-polish-workflow-prose/`
Status: implemented with QA pass; leaf at C-ready awaiting check.

## Inherited Intent Snapshot

Requested change: Polish .claude/workflow prose (~6k lines; orchestrator, runbooks, templates, guides) to quality-standards Part II.
Execution outcome sought: identical orchestration contracts with clearer runbook prose — every hook-matched, test-matched, or verifier-parsed token byte-unchanged, all gates green.
Why this implementation matters now: the orchestrator reads these runbooks live; clarity here changes the quality of every orchestrated session, and the planning decision is fully settled with no open forks.
Constraints and exclusions: seed Operator-Locked Decisions 1, 2, 4, 5, 7, 8, 16, 20 bind; Phase Contract vocabulary, halt codes, operator control tokens, and forbidden-phrase-tested wording frozen; fixtures excluded with no authorization lane; `.spec-template/**` frozen; coordinated-triple legs frozen in all files.
Complexity posture: prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Here that means prose-only edits, no new tooling, and artifacts limited to two leaf files (`freeze-map.md`, `parity-notes.md`).
Execution trigger: issue reaches I-ready after operator approval of this plan.

## Implementation Scope

Prose edits to the 34 prose-editable files under `.claude/workflow/**/*.md`, discovered procedurally at execution start — never from a remembered count. The discovery invariant has three parts: include root-level workflow markdown, include hidden `.spec-template/**` paths, exclude nothing at discovery time (exclusions happen at partition time). The verified command is `git ls-files '.claude/workflow/*.md'` — git pathspec `*` crosses directory boundaries, so this single pathspec returns the full tracked set (46 today). The `**` glob form `git ls-files '.claude/workflow/**/*.md'` is banned from this leaf's execution: verified live, it returns 41 and silently drops the five root-level files (`orchestrator.md`, `patterns.md`, `phase-decomposition-rules.md`, `skill-shape-contract.md`, `spec.md`) — the most sensitive files in scope. Today's partition: 46 tracked = 9 fixtures under `fixtures/tamdoma-merge-issue/` (excluded outright) + 3 `.spec-template/**` scaffolds (frozen machine templates) + 34 editable.

Prose edits happen in the issue worktree (implementation root). Consult artifacts — this plan, `freeze-map.md`, `parity-notes.md`, lifecycle state — live in the leaf root under the control root (primary checkout), where the check and merge phases read them. Neither side writes into the other.

## Non-Goals

Inherited unchanged from the planning decision:

- No contract semantics changes; no trigger-map row additions (dispatch-surface changes route through escalation).
- No dedup that removes safety wording a hook test asserts; safety repetition (including "inline execution is never a permissible fallback" ×4) is kept.
- No edits to coordinated-triple legs in any file, not just `orchestrator.md`.
- No fixture edits under any authorization; fixture drift found during execution is an escalation or a separate issue.
- No silent correction of in-scope behavioral contradictions (batching 70K/30K, checkpoint mandatory/optional) — these escalate with evidence.
- No spawn-lane copy-count reduction — that belongs to leaf 18; this leaf only normalizes provably drifted shared-sentence cores.

## Deliverables

- Polished prose in the 34 editable files per Part II (shape decides the legal edit kind; density decides order).
- `implementation/freeze-map.md`: the frozen-token map extracted from live matching code, one section per source file, every token in a code span, full matched strings for multi-word phrases, all coordinated-triple legs marked.
- `implementation/parity-notes.md`: one section per changed file naming the preserved contract tokens, why the prose move cannot change orchestration behavior, and the verification command protecting that file class; plus the recorded inventory partition, every kept spawn-lane variant with its reason, every kept duplicate with its dedup-gate outcome, and index-row updates where file purposes changed.
- The escalate-with-evidence batch and the deferred-findings list, written into this plan's `## Review Addendum` during execution.

## Risks

- **Contract drift hidden inside readability edits.** The canonical spawn-lane sentence appears ~21 times across 13 files and is coupled to `normalize.ts`, `engine.ts`, and the canonicalization test; the forbidden-phrases test matches phrasing, not just tokens. Mitigation: the freeze map records full matched strings before any edit; every quoted token is copy-pasted from the map, never retyped; Stage 1 blocks Stage 2 unconditionally.
- **Multi-word matcher breakage the grep-diff cannot see.** A token moved into a rewritten sentence can break a multi-word matcher while its `rg -c` count stays constant. Mitigation: the snapshot records the full matched string per site for multi-word phrases, and the closure diff compares those strings, not bare counts.
- **Stale remembered paths.** Three stale-path instances accumulated across the two phases (`pretool/` → `userprompt/`, and `.claude/hooks/enforcement/engine.ts` → `.claude/hooks/infrastructure/enforcement/engine.ts` twice-cited). Mitigation: the freeze map is built only from live `rg` discovery; no path in this plan is trusted at execution time without an existence check.
- **Gate cost distorting the loop.** `framework:verify` chains ~35 verifiers on top of the ~70-file hook selftest; running it per batch would dominate execution. Mitigation: full ladder at baseline and closure only; deterministic cheap pair per batch.
- **Pre-existing red blamed on polish.** Mitigation: Stage 0 green baseline is a hard precondition; a red baseline halts the leaf before any edit.
- **Windows encoding and line endings.** Large prose rewrites on Windows risk mojibake and CRLF drift; `hooks:verify-mojibake` (inside `hooks:verify`/`framework:verify`) is the closure guard, and edits must preserve LF.
- **Stranded artifacts.** Freeze map and parity notes written in the worktree would vanish from review at merge. Mitigation: both are control-root leaf artifacts from the moment they are created.

## Ordered Execution Structure

**Stage 0 — inventory and baseline (no edits).**
Run `git ls-files '.claude/workflow/*.md'`; record the inventory and the fixtures/`.spec-template`/editable partition in `parity-notes.md`. Run the full gate ladder once: `bun run contracts:verify`, `bun run hooks:selftest`, `bun run framework:verify`. Red baseline → halt the leaf, report, fix nothing.

**Stage 1 — freeze-map extraction (no edits).**
Live `rg` sweep over the eleven matching surfaces: `.claude/hooks/userprompt/userprompt-controls.ts`, `.claude/hooks/infrastructure/gates.ts`, `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/validation/validate-parallel-execution.ts`, `.claude/hooks/infrastructure/enforcement/engine.ts`, `.claude/hooks/infrastructure/enforcement/normalize.ts`, `.claude/hooks/tests/test-workflow-forbidden-phrases.ts`, `.claude/hooks/tests/test-normalize-agent-canonicalization.ts`, `.claude/hooks/tests/test-parallel-execution-mandate.ts`, `.claude/workflow/scripts/contracts-verify.ts`, and `package.json` (gate script names). Existence-check every path before trusting it; discover replacements by `rg`/Glob when a path is stale. Write `implementation/freeze-map.md`, then capture the pre-edit snapshot: per frozen token, `rg -c` per workflow file, with full matched strings recorded for multi-word phrases. This snapshot is the "before" side of the closure grep-diff.

**Stage 2 — batched per-file polish (shape first, density order).**
Classify each of the 34 files (reference / how-to runbook / template / guide) before editing; shape decides what kind of edit is legal. Four batches; after each batch, run the cheap pair (`bun run contracts:verify` + `bun .claude/hooks/tests/test-workflow-forbidden-phrases.ts && bun .claude/hooks/tests/test-normalize-agent-canonicalization.ts`), record parity-note sections for the batch, and commit — one commit per batch is the default bisectable-evidence form; the binding invariant is that each batch closes with a bounded diff, green cheap gates, and recorded parity before the next batch opens.

1. Guides, protocols, kit files, and template prose outside machine-read blocks.
2. Mid-size runbooks: `startup.md`, `input-manifest.md`, `extension-composition.md`, `delegation.md`, `domain-routing.md` (verify its 18 embedded skill names against the filesystem), `blueprint-call.md`, `compact-boundary-resume.md`, `state-and-modes.md`, `verification.md`, `batching.md` (prose only; thresholds untouched → escalation).
3. Heavy contract runbooks: `handoff-schema.md` (top navigation block and consistent example labeling only; the 13 JSON examples untouched), `parallel.md`, `interaction-checkpoints.md`, `input-resolution.md`, `invoke-contract.md`, `halt.md` (duplicate H1/H2 fix), `mini-blueprint-plan.md` (spawn-lane diff-review), `patterns.md`, `phase-decomposition-rules.md`.
4. `orchestrator.md` and `skill-shape-contract.md`, cosmetic-only, followed immediately by `bun run hooks:selftest`.

Within every file: quoted control tokens and halt codes are copy-pasted from `freeze-map.md`; the spawn-lane rule applies (diff-review all ~21 occurrences, normalize only provably drifted shared cores, preserve deliberate local clauses, record every kept variant); the standalone-load dedup gate governs the four dedup clusters with the machine-adjacent copy as canonical home; terminology one-term pass aligned to llm-context vocabulary; expiring-words treatment where meaning survives, contract-frozen instances left and logged.

**Stage 3 — escalations and deferred findings (no prose fixes).**
Write into this plan's `## Review Addendum`: the escalate-with-evidence batch (batching 70K/30K contradiction, checkpoint mandatory/optional tension, partitioning-guide trigger-map pointer, orphaned severity table verdict) and the deferred-findings list (spawn-lane count reduction → leaf 18, contract-frozen expiring phrases, 400-line threshold tension).

**Stage 4 — verification and parity closure.**
Re-run the frozen-token sweep and diff against the Stage 1 snapshot — the diff must be empty, including full-string comparison for multi-word phrases. Re-run the full ladder green. Confirm `git status`/`git --no-pager diff --name-only` show no change under `fixtures/**` or `.spec-template/**`. Complete `implementation/parity-notes.md`.

## Review Addendum

Stage 3 record (2026-07-04). Prose polish resolved none of these; each needs an operator or follow-up-issue decision.

### Escalate-with-evidence batch

- [ ] **Batching threshold contradiction (`batching.md`).** Line 22 triggers batched delivery for deliverables ">70K tokens"; the Batch Thresholds table blocks anything ">30K tokens"; the stated output limit is "~32K"; the spawn template says "Max batch size: 30K tokens". All constants left byte-identical. Deciding which threshold governs is a behavior change.
- [ ] **Checkpoint mandatory/optional tension (`interaction-checkpoints.md`).** Line 44: "**UNIVERSAL RULE:** The orchestrator MUST pause for user input at defined interaction points. This applies to ALL projects, ALL modes, ALL times." versus line 307 (Direct mode post-phase checkpoint "**Optional** for single deliverable"), line 308 (Quick Task pre-phase "**Optional** (trivial changes)"), and line 60 (ADVISORY severity "Acknowledge (or auto-continue after 30s)" — an auto-continue path under a MUST-pause rule). Lines 15/32 tie the post-phase mandate to `checkpoint: true`. The plausible reconciliation — scoping the universal rule to `checkpoint: true` phases — is a semantic decision, not polish.
- [ ] **Partitioning-guide trigger-map gap.** `orchestrator.md`'s Runbook Trigger Map has no row reaching `guides/skill-partitioning-migration.md`; the guide is unreachable from the orchestrator's dispatch surface. Adding a trigger-map row is a dispatch-surface change excluded by Non-Goals. Related: the file is named `skill-partitioning-migration.md` but titled "Unit Execution Migration Guide" and covers only unit-execution migration — a rename is also a dispatch/index decision.
- [ ] **Orphaned severity table verdict (`interaction-checkpoints.md` lines 54–60).** The CRITICAL/STANDARD/ADVISORY table's "Required Action" column is consumed by nothing: no enforcement, no other prose routes on it. Only the lowercase enum `critical | standard | advisory` recurs (interaction-checkpoints.md line 441 schema block, `templates/state-template.md` line 66). Verdict needed: live contract (then something should consume it) or dead prose (then removal is a behavior-adjacent deletion, not polish). Its ADVISORY row is also one leg of the mandatory/optional tension above.

### Deferred findings

- [ ] Spawn-lane copy-count reduction (23 parenthetical occurrences, 20 full + 3 short, all byte-consistent) → leaf 18 per Non-Goals.
- [ ] Contract-frozen expiring phrases that polish could not touch: `halt.md` line 207 "normal on Claude Code v2.1.63+" (version-pinned but load-bearing); `parallel.md` line 246 `# NEW mode for batched execution` (inside a frozen YAML fence); `v1` contract vocabulary in `handoff-drafting.md` / `extension-composition.md`; `spec.md` version/date metadata lines.
- [ ] 400-line threshold tension (planning finding) — unchanged; no file crossed a shape boundary this pass.
- [ ] **`patterns.md` line 65 factual contradiction:** "Identify skill via semantic search" contradicts `llm-context.md` line 156, `framework-overview.md` line 425, and `semantic-routing.md` (catalog-only routing, no semantic search layer). Fixing is a one-line factual correction but changes a documented routing claim — held for check-phase confirmation.
- [ ] **`delta-handoff-checklist.md` mandates `delta.revision_id`**, which appears nowhere else in the repo and is not enforced by `validate-handoff-schema.ts` — the checklist requires filling a field the schema does not define.
- [ ] **Routing-coverage gap:** many on-disk skills (`admin-pbn-*`, `arch-define-entity`, `dev-cf-*`, `write-pbn-*`, …) are absent from `llm-context.md`'s inventory and `domain-routing.md`'s tables, so their domains fall to the No-Owner Fallback despite owners existing. Also `domain-routing.md` embeds 17 skill names (planning wording said 18); all 17 resolve on disk.
- [ ] **Move-vs-copy contradiction** in `skill-partitioning-migration.md` Step 4: heading says "Move References to libraries/", body says "Copy reference files".
- [ ] **`handoff-schema.md`** — line 282's log-path sentence sits at the end of the Operator Invariant section but describes Outputs (a meaning-affecting move outside this leaf's nav-only lane); example headings are inconsistently phrased and a uniform relabel requires heading renames.
- [ ] **`input-resolution.md` line 230** error-message table row duplicates its own key ("Skill not found - check skill name spelling"); table frozen this pass.
- [ ] **Dedup clusters kept by the standalone-load gate** (Blueprint/Direct mode definitions ×3 files; phase-completion criteria and "Explicit Verification Phases" in both `state-and-modes.md` and `verification.md`) — consolidation needs a canonical-home decision.
- [ ] **Change-relative framing** in `orchestrator.md` §Mandatory Skill Delegation ("Blueprint mode is unchanged", "This boundary change does not remove…") documents a delta rather than current state; timeless rewrite would alter the framing the section deliberately carries.

### Review - Claude

- Last review date: 2026-07-04
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Diff verified hunk-by-hunk (13 lines, 11 files, all behavior-preserving); frozen-token snapshot regenerated independently in the worktree and diffed empty against the Stage 1 pre-edit snapshot; cheap gate pair plus canonicalization and parallel-mandate tests re-run green; `halt.md` H2 rename checked for inbound references (H1 unchanged, `#spawn-lane-unavailable` anchors intact, `principles-meta.md` prose mention resolves to H1); reference-index rows verified current (guides indexed at directory level, `halt.md` row description still accurate). No findings. The unchecked Escalate-with-evidence and Deferred-findings items above are contract-mandated operator/follow-up decisions recorded by design, not implementation defects, and do not block merge readiness.

#### Fix Checklist

- No findings; no required fixes.

## Regression Checklist

- [x] Stage 0: inventory recorded via `git ls-files '.claude/workflow/*.md'`; partition recorded; full gate ladder green baseline; halt on red.
- [x] Stage 1: `freeze-map.md` written from live `rg` discovery over the eleven sources; every source path existence-checked; coordinated-triple legs marked; pre-edit snapshot captured with full matched strings for multi-word phrases.
- [x] Stage 2 batch 1 (guides/protocols/kit/template prose) edited; cheap pair green; parity sections recorded; batch closed with bisectable evidence.
- [x] Stage 2 batch 2 (mid-size runbooks; domain-routing skill names filesystem-verified; batching prose-only) edited; cheap pair green; batch closed.
- [x] Stage 2 batch 3 (heavy contract runbooks; handoff-schema nav-only; halt.md H1/H2; spawn-lane diff-review with recorded variants) edited; cheap pair green; batch closed.
- [x] Stage 2 batch 4 (`orchestrator.md`, `skill-shape-contract.md` cosmetic-only) edited; cheap pair plus `hooks:selftest` green; batch closed.
- [x] Dedup clusters resolved only through the standalone-load gate; machine-adjacent canonical homes; safety repetition kept; every kept duplicate has a recorded reason.
- [x] Stage 3: escalation batch and deferred findings written into `## Review Addendum`.
- [x] Stage 4: frozen-token grep-diff empty (counts and full strings); `contracts:verify`, `hooks:selftest`, `framework:verify` green; no change under `fixtures/**` or `.spec-template/**`; `parity-notes.md` complete (per-file sections, kept-variant reasons, inventory partition, index-row updates).

## Rollout Notes

No runtime rollout — prose-only changes to files the orchestrator reads at session start. The blast-radius control is ordering (highest-sensitivity files last, cosmetic-only) and the closure ladder. If the merge phase later finds a broken matcher, the batch commits bound the bisect surface.

## Done Means

All 34 prose-editable workflow files conform to Part II or carry justifications, every prose-matching test and gate is green, orchestration contracts are byte-unchanged against the freeze-map snapshot, fixtures and `.spec-template` files untouched, and every contradiction polish could not resolve sits in the Review Addendum as an escalation or deferred finding.

## Grounding Anchors

- `.claude/docs/quality-standards.md`
- `.claude/docs/llm-context.md`
- `.claude/workflow/orchestrator.md`
- `.claude/hooks/userprompt/userprompt-controls.ts`
- `.claude/hooks/infrastructure/gates.ts`
- `.claude/hooks/infrastructure/enforcement/engine.ts`
- `.claude/hooks/infrastructure/enforcement/normalize.ts`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/hooks/validation/validate-parallel-execution.ts`
- `.claude/hooks/tests/test-workflow-forbidden-phrases.ts`
- `.claude/hooks/tests/test-normalize-agent-canonicalization.ts`
- `.claude/hooks/tests/test-parallel-execution-mandate.ts`
- `.claude/workflow/scripts/contracts-verify.ts`
- `package.json`

## Doc/Code Tensions

- The planning brief's named discovery command `git ls-files '.claude/workflow/**/*.md'` under-counts live: it returns 41, dropping the five root-level workflow files, because git's `**` pathspec does not match the zero-directory case here while plain `*` crosses directory boundaries and returns all 46 (verified this synthesis round). This plan supersedes the planning command with `git ls-files '.claude/workflow/*.md'` and records the discovery invariant alongside it.
- The enforcement engine lives at `.claude/hooks/infrastructure/enforcement/engine.ts`; the planning-round citation `.claude/hooks/enforcement/engine.ts` is stale (verified this phase). Third stale-path instance across the two phases; the live-discovery mandate for the freeze map stands on this evidence.
- Codex's inventory fallback `git ls-files .claude/workflow | findstr /R "\.md$"` is cmd.exe-specific; this session's shells are Git Bash and PowerShell, so the plan names the portable single-pathspec form instead.
- The batching 70K/30K contradiction, checkpoint mandatory/optional tension, partitioning-guide trigger-map gap, and orphaned severity table remain live in workflow prose and are execution-time escalations, not tensions this plan resolves.

## Addendum Log

- Scaffold created at series materialization.
- Implementation synthesis written from both independent implementation positions plus both rebuttal addendums; five-stage execution adopted, Codex's eleven-source freeze-map list adopted, `**` pathspec banned after live verification (41 vs 46), batch-commit default kept with Codex's bisectable-evidence invariant as the binding form; no user choice required (2026-07-04).
- Check-issue review by Claude (Checker LLM: Claude Fable 5, claude-fable-5): clean, no findings; snapshot parity, gates, heading references, and index rows independently re-verified; verdict merge-ready, awaiting operator approval; phase held at C-ready with no transition (2026-07-04).
