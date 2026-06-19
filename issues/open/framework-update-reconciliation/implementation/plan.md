# Implementation Brief — framework-update-reconciliation

## Inherited Intent Snapshot

**Requested change:** Make "pull upstream framework changes" one gated operation that leaves workspace runtime state consistent with the merged framework contract, never a code sync that silently leaves orchestrator state pointing at an obsolete blueprint.

**Execution outcome sought:** Build the locked architecture from `planning/plan.md` — a composing `admin-factory-update` entrypoint that runs guard → fetch/merge → deterministic delta scan (capturing the exact merge range) → conditional schema-sync → conditional reconciliation under the three-tier candidate rule → one consolidated report — with the reconciliation owner re-targeted off the root sentinel onto workspace runtime `state.md` and its mechanical work moved into a Bun-run TS core.

**Why this implementation matters now:** A real contract-bearing merge renumbered a blueprint's phases while a workspace was mid-blueprint; the reconciliation owner never ran, and a later reader trusted stale runtime state and reported an obsolete next step. The failure reproduces for any project that merges a contract-changing revision.

**Constraints and exclusions:** Do not fuse the deterministic merge step and the reasoning reconciliation step — compose the existing units behind the entrypoint, keeping each independently invocable. Reconciliation rewrites renamed-contract references only; it never changes `phase`, `current_phase_index`, deliverables, resume continuity, or checkpoint state. Do not regress the existing `MANUAL ATTENTION` escape hatches. Exclude the one-off repair of the project state that exposed this and the net-new activation-time freshness check (follow-up recommendation only).

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. New surfaces only where no existing primitive covers the need.

**Execution trigger:** Execution begins when the operator approves this synthesized implementation brief. State is `I-synth` pending that approval.

## Implementation Scope

- A new composing entrypoint skill `admin-factory-update` that orchestrates the existing admin units in order and gates reconciliation.
- A deterministic post-merge delta-scan TS connector that captures the exact merge range and classifies whether changed paths contain structural deltas.
- A re-target of `admin-apply-framework-update` from the root sentinel (`state_path: /.spec/orchestrator/state.md`) onto the workspace runtime state set, expressed through a verified workspaces-root directory input plus enumeration inside the core.
- A deterministic reconciliation TS connector under the owner skill implementing the three-tier candidate rule (read every workspace state, write deterministic repairs under the field allowlist, severity by liveness markers).
- The documentation contract fix in `commands.md` and `reference-index.md`.

## Non-Goals

- Do not physically fuse `admin-fetchmerge` and `admin-apply-framework-update`.
- Do not change `phase` or `current_phase_index` during reconciliation.
- Do not modify completed deliverables, resume continuity, or checkpoint state during reconciliation.
- Do not regress the existing `MANUAL ATTENTION` escape hatches for ambiguous renames or post-reconcile invariant violations.
- Do not build the activation-time freshness check in `workspace-activation.md` (follow-up recommendation only).
- Do not invent `archived`-state behavior — the schema exposes `workflow_state: completed` and no `archived` enum (`.claude/schemas/state-workspace.schema.yaml`).

## Deliverables

1. `.claude/skills/admin-factory-update/SKILL.md` — thin orchestrator, `disable-model-invocation: true` + `user-invocable: true`.
2. `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts` — Bun-run pure front-gate connector.
3. `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts` — Bun-run deterministic reconciliation core.
4. Rewritten `admin-apply-framework-update` SKILL.md Input Validation block + Steps 3–6 (re-target, required merge range, set-aware single invocation).
5. Updated `.claude/docs/commands.md` and `.claude/docs/reference-index.md`.
6. One additive, explicitly non-binding "next step: reconcile" reminder line in `admin-fetchmerge` Step 3 Summary.
7. Fixtures/self-tests covering the acceptance matrix below.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Judge Synthesis (Both Implementation Positions + Both Rebuttals)

Both consultants converged on the full inherited architecture. The genuine implementation forks, each resolved on evidence:

- **Merge-range capture — wrap-and-capture, not a shared fetch/merge core (Claude's path; Codex concedes the diff shape in rebuttal).** The entrypoint records `pre_merge_sha = git rev-parse HEAD` before invoking the **unmodified** `admin-fetchmerge`, then computes the change set with `git diff <pre_merge_sha> <HEAD> --name-only` after it returns. This delivers all four artifacts Codex's checklist asked for (pre ref, post ref, range, changed files) without extracting a shared merge procedure — and so avoids the regression Codex itself flagged ("extracting merge mechanics can accidentally change `/admin-fetchmerge` behavior"). A two-tree `diff` is also strictly more correct than a commit-range log here because `admin-fetchmerge` merges with `--allow-unrelated-histories -X theirs`, whose unrelated-history seam gives a log range ambiguous parents (`.claude/skills/admin-fetchmerge/SKILL.md` line 25). Codex's rebuttal explicitly accepts the two-tree diff; the residual "shared core" idea is dropped because wrap-and-capture introduces no second merge procedure.

- **Re-target shape — verified workspaces-root directory input + enumeration inside the core, not a glob in `state_path` (Claude's grounding; Codex's "tighten skill inputs, don't redesign the schema" stands).** Both agree no global `handoff-v1` schema redesign is needed: `state_path`/`blueprint_path` are free entries in the per-skill `inputs` object, not schema-level fields (`.claude/workflow/orchestrator/handoff-schema.md`). But Codex's "point `state_path` at a `/.spec/workspaces/*/...` read set" cannot be expressed as a single `type: path` input, because every `type: path` input is Glob-verified against a real existing path and the contract HALTs on a miss — a glob string is not a real path. The merged shape: the handoff carries a **verified workspaces-root directory** input (the `format: directory` contract the schema already supports) plus `pre_merge_sha`, `post_merge_sha`, and `log_path`; the TS core enumerates `*/orchestrator/state.md` under that root and resolves each workspace's own blueprint from its own state. Per Codex, grep all existing `admin-apply-framework-update` handoff producers before changing the contract, and add a shared schema field only if a validator proves one is enforced.

- **One set-aware single forked invocation (Claude pins; Codex accepts in rebuttal).** The owner runs **once**; its core walks the entire candidate set in one pass. The entrypoint does not loop the owner per workspace — `admin-apply-framework-update` runs `context: fork, model: sonnet`, so per-workspace looping would pay fork + reasoning cost N times, the exact cost the deterministic-core split exists to remove (`.claude/skills/admin-apply-framework-update/SKILL.md` frontmatter). Human-facing narration is report formatting, not a second reasoning pass over workspace state.

- **Liveness classification — typed classification with explicit diagnostic-on-failure, not a catch-all "unknown means live" bucket (Codex's mechanism corrects Claude's phrasing; the conservative-safety intent is preserved).** Claude's independent position said "when liveness is uncertain, treat as live." Codex rightly challenged the catch-all: boundary parsing must produce one of the known classifications or **fail with a specific diagnostic**, never grow an "unknown = live" bucket that hides parser defects. Merged rule: the core classifies each workspace from typed markers — root-selected `workspace:`, `active_agent`, pending handoffs, and `workflow_state ∈ {phase_active, phase_review, blocked, awaiting_operator_resume}` → **live** (hard-block on a stale reference); recognized non-live + deterministic stale reference → **auto-repair under the allowlist**; recognized non-live + ambiguous → **`MANUAL ATTENTION`**; **unparseable** state → **HALT with a specific diagnostic**, not a silent classification. This keeps Claude's safety bias (an unparseable state never gets silently treated as dormant-repairable) while honoring the project's no-success-shaped-error-handling rule (`.claude/schemas/state-workspace.schema.yaml`; `.claude/workflow/orchestrator/startup.md`).

- **`archived` removed from the overreach test (both concede).** The overreach fixture keys only off the real `workflow_state: completed` enum; no `archived` behavior is invented unless a live surface is found during implementation (`.claude/schemas/state-workspace.schema.yaml`).

- **`admin-fetchmerge` reminder line is additive and explicitly non-binding (both concede).** The binding mechanism is the gate; the reminder is a secondary safety surface on the standalone-invocation path only, so a directly-run merge no longer terminates silently at "code merged." It is the weakest deliverable and may be dropped without touching the gate.

- **Fallback shape, if scope must shrink (Claude's preserves more of the acceptance surface).** The primary path builds the full deterministic core. If execution time is constrained, prefer the model-only fallback (re-target + required merge range + in-prompt iteration with the existing `MANUAL ATTENTION` escapes, dropping only the `run-reconcile.ts` extraction) over a hard-block-only fallback, because the issue's "done means" wants dormant-resumable deterministic repair to *happen*, not to hard-block forever. The front-gate + re-target (Workstreams 1–3, 5) is the load-bearing 80%; the `run-reconcile.ts` extraction (Workstream 4) can land as a fast-follow without changing any external contract.

No fork requires an operator decision; the only operator-level choice (entrypoint name) was already resolved to `admin-factory-update` in planning.

## Ordered Execution Structure

Each workstream builds on a verifiable predecessor.

### Workstream 1 — Entrypoint skill `admin-factory-update`
- [x] Create `.claude/skills/admin-factory-update/SKILL.md`, frontmatter `disable-model-invocation: true` + `user-invocable: true`, matching every other `admin-*` command skill (`.claude/docs/commands.md`; `.claude/skills/admin-fetchmerge/SKILL.md` lines 4–5). Absence-of-primitive reason: no existing admin skill chains update units, and admin skills do not call each other today.
- [x] Orchestration order: capture `pre_merge_sha = git rev-parse HEAD` → `admin-pre-update-check` (advisory) → `admin-fetchmerge` (unmodified) → `run-delta-scan.ts` over `pre_merge_sha..HEAD` → if structural delta **and** schema paths changed, `admin-schema-sync` (before reconciliation) → if structural delta, invoke `admin-apply-framework-update` once with the merge range and the verified workspaces-root input → assemble one consolidated report.
- [x] No structural delta → report "no-op," zero reasoning-model reconciliation.
- [x] Construct the `handoff-v1` JSON for the reconciliation owner with `pre_merge_sha`, `post_merge_sha`, a Glob-verified workspaces-root directory input (`format: directory`), and `log_path` (`.claude/workflow/orchestrator/handoff-schema.md`).
- [x] Keep all four existing units independently invocable (compose, not fuse).

### Workstream 2 — Deterministic front-gate `run-delta-scan.ts`
- [x] Create `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts`, Bun-run, pure `{pre, post} → {structural, changed_paths, classified, merge_range}` (CLAUDE.md; the pervasive `scripts/run-*.ts` connector pattern, `.claude/docs/reference-index.md`).
- [x] Compute the change set with `git diff <pre> <post> --name-only` (two-tree diff, robust to `--allow-unrelated-histories -X theirs`).
- [x] Conservative, explicit structural path set: `.claude/skills/`, blueprint files (`.claude/workspaces/*/blueprints/*.md`), `.claude/schemas/`, `.claude/workflow/orchestrator*`, `.claude/workflow/skill-dependencies.yaml`, mirroring the owner's own detection table (`.claude/skills/admin-apply-framework-update/SKILL.md` lines 67–77).
- [x] Log the classification into the report so a missed delta is visible. No structural delta → reconciliation skipped, zero reasoning-model invocation. Structural delta → reconciliation runs or the flow hard-blocks with an explicit instruction.
- [x] Windows: use `node:path` / forward-slash-normalized globs like the existing connectors, or workspace-glob enumeration silently returns empty on win32. (delta-scan `normalize()` handles backslashes; fixture covers it. The reconcile core's frontmatter split now tolerates CRLF — F1 fixed, regression fixture added.)

### Workstream 3 — Re-target the reconciliation owner + three-tier candidate rule
- [x] `grep -rn "state_path"` and locate every `admin-apply-framework-update` handoff producer before changing the contract. (VERIFIED: no producer exists except the new entrypoint; the only other matches are docs/coverage tables. Contract change has no orphaned producer.)
- [x] Rewrite the Input Validation block + Steps 3–6 of `.claude/skills/admin-apply-framework-update/SKILL.md`: replace the single `state_path: /.spec/orchestrator/state.md` with a verified workspaces-root directory input; `commit_range` becomes **required** (the passed merge range), the `HEAD~10..HEAD` default removed (`.claude/skills/admin-apply-framework-update/SKILL.md` line 52). (Re-targeted onto `workspaces_root` + required `pre_merge_sha`/`post_merge_sha`; old default gone.)
- [ ] Resolve each workspace's own `blueprint_path` from its own runtime state inside the core (a single handoff `blueprint_path` cannot drive N workspaces — Step 4). **NOT EXECUTED in the core** — `run-reconcile.ts` never reads any blueprint; the executed pass does skill-rename body substitution only. SKILL Step 4 prose claims the core resolves blueprints, but it does not. See Review Addendum finding F2.
- [x] **Tier 1 (read):** enumerate every `*/orchestrator/state.md` under the workspaces root; classify each file's references against the exact merge delta.
- [x] **Tier 2 (write):** repair deterministic stale framework-contract references in non-`completed` workspaces under the field allowlist preserving `phase`, `current_phase_index`, deliverables, resume continuity, checkpoint state.
- [x] **Tier 3 (severity):** live (root-selected `workspace:` + in-flight markers `active_agent`, pending handoffs, `workflow_state ∈ {phase_active, phase_review, blocked, awaiting_operator_resume}`) → hard-block; dormant-resumable deterministic → auto-repair; dormant ambiguous → `MANUAL ATTENTION`; unparseable state → HALT with a specific diagnostic (no "unknown = live" catch-all).
- [x] Preserve "never change `phase`/`current_phase_index`," "never modify deliverables/resume/checkpoint," and the existing `MANUAL ATTENTION` escape hatches. (Repair is body-only via frontmatter split/re-emit; frontmatter preserved verbatim.)

### Workstream 4 — Deterministic reconciliation core `run-reconcile.ts`
- [ ] Create `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`, Bun-run: skill-rename mapping (Step 2), phase re-indexing anchored on `current_phase_index` (Step 5), phantom-phase detection (Step 5.5), post-reconcile invariant guards (Step 5.1), over one set-aware pass returning `{repaired, hard_block, manual_attention}` buckets. **PARTIAL** — file exists and is real (not a stub). Skill-rename mapping + set-aware buckets are executed. `reindexPhase`/`phantomPhases` exist and are unit-tested but are **never called** by `reconcileWorkspace`/`reconcileSet`/the CLI (dead in the executed path). Post-reconcile invariant guards (Step 5.1) are **not implemented** in the core at all. The plan sanctions the model-only fallback for phase work (Judge Synthesis line 64), but the SKILL/header comments assert the core does phase re-indexing, which it does not deterministically. See Review Addendum F2.
- [x] The model wrapper retains only `MANUAL ATTENTION` escalation and report assembly; narration is formatting, not a second reasoning pass.
- [x] Treat `current_phase_index` as a real-but-schema-unvalidated workspace field: anchor re-indexing on it (the SKILL already does, line 130) and preserve it, but do not assume `state-workspace.schema.yaml` guards it (`.claude/workflow/templates/state-template.md` line 33). (Preserved verbatim in frontmatter; `reindexPhase` anchors on phase name when called.)
- [x] Strict typed boundaries; no `any`/`unknown`; validate parsed workspace state once at the boundary; a parse failure raises a specific diagnostic rather than early-returning or bucketing as live. (Verified: typecheck clean under strict; `UnparseableStateError` thrown, never swallowed. Minor: the handoff JSON itself is `JSON.parse`+cast with only a `$schema` check.)

### Workstream 5 — Documentation contract
- [x] `.claude/docs/commands.md`: add `admin-factory-update` to the Command Overview table and rewrite "Update Commands" so reconciliation is a required step of the flow, not absent.
- [x] `.claude/docs/reference-index.md`: add the new entrypoint row and fix the `admin-apply-framework-update` Related Docs cell from `---` to `commands.md` (line 12). (Rows added for entrypoint, both connectors, owner, fetchmerge; `docs:audit-drift` self-test passes.)
- [x] `admin-fetchmerge` Step 3 Summary: add one additive, explicitly non-binding "next step: run reconciliation / admin-factory-update" reminder line (`.claude/skills/admin-fetchmerge/SKILL.md` lines 36–40), without fusing the units. (Merge logic unchanged; one reminder line added.)

## Review Addendum

### 2026-06-19 — QA review findings (check pass)

Verified by Read/Grep/Bash against the plan Deliverables, Ordered Execution Structure, and Done Means. All five regression commands pass (`hooks:typecheck` EXIT 0; `test:factory-update-delta-scan` 17 asserts; `test:apply-framework-update-reconcile` 32 asserts; `docs:audit-drift` ok; `skills:scan` compliant=64 failures=0). Change set matches declared deliverables exactly — no overscope; `package.json` test wiring is justified by host convention. The two cores are real (not stubs), typed strictly, and the unparseable→throw path is genuine (errors translated, never swallowed). Docs contract complete and drift-clean.

Open findings:

- **F1 (MAJOR, latent/host-specific): CRLF frontmatter breaks reconciliation on Windows.** `splitFrontmatter` (`run-reconcile.ts:87`) uses `/^---\n([\s\S]*?)\n---\n?/` — hardcoded `\n`. A CRLF-terminated `state.md` (the default on this win32 host; `state-template.md` itself is CRLF and `.gitattributes` does not force LF for `.spec` state) fails the match and throws `UnparseableStateError`, HALTing the entire run on a *valid* state file. Verified by direct repro. No live `.spec/workspaces/*/state.md` exists today, so not currently triggered, but any runtime-created CRLF state file will break it. Fix: tolerate `\r?\n` in the split regex (and strip a trailing `\r` from `frontmatterRaw` is unnecessary since js-yaml tolerates it, but the delimiter match must).

- **F2 (MAJOR, contract-vs-execution gap): phase re-indexing / phantom detection / Step 5.1 invariant guards are not executed by the core.** `reindexPhase` and `phantomPhases` are exported and unit-tested but never called by `reconcileWorkspace`/`reconcileSet`/the CLI `import.meta.main`. The core reads no blueprint and does no per-workspace blueprint resolution, despite SKILL.md Step 4 ("The core ... resolves each workspace's own blueprint from its own state") and the `run-reconcile.ts` header comment ("phase re-indexing ... and phantom-phase detection") asserting it does. Step 5.1 post-reconcile invariant guards are not in the core at all. The plan's Judge Synthesis (line 64) explicitly sanctions the model-only fallback for the phase/Workstream-4 work, so this is arguably in-contract as a fast-follow — but the SKILL and code comments overclaim what the deterministic core does. Either wire the helpers into the executed pass (and add a per-workspace-blueprint fixture) or downgrade the SKILL/comment prose to match (model wrapper drives phase rebuild). The acceptance-matrix row "multi-workspace ... each carrying its own blueprint → reconciled correctly" is not fixture-covered as a result.

- **F3 (MINOR): `dry_run` declared but unimplemented.** SKILL.md lists `dry_run` as an input (line 63), a Safety rule (line 211), and an Acceptance Criterion (line 301: "Dry-run mode produces diff without writing"), but `run-reconcile.ts` ignores it and always writes repaired files. Pre-existing input inherited from the original SKILL, not a plan deliverable, but the SKILL now names the core as executor and the core does not honor it. Either implement the `dry_run` short-circuit in the CLI write loop or drop the claim.

- **F4 (NIT): handoff JSON parsed with a bare cast.** `run-reconcile.ts:391` does `JSON.parse(...) as ReconcileHandoff` with only a `$schema === "handoff-v1"` check — no field validation at the boundary. Per global rules this is loose boundary validation; low risk because the entrypoint is the sole producer.

- **NON-FINDING:** `skillNameFromDiffPath` (`run-reconcile.ts:295`, `return match === null ? match : match[1]`) is correct (returns `null` when no match) though convoluted. Token-boundary regex `(?<![\w-])name(?![\w-])` correctly avoids the `...-ia-extended` false-match (fixture-confirmed). Frontmatter round-trip preserves protected fields verbatim (no YAML re-serialization). Contract change has no orphaned handoff producer (grep verified).

Active repair checklist — F1 and F2 are the load-bearing items; F1 is a real Windows correctness defect, F2 is a contract/code honesty gap. F3/F4 are minor. Recommend returning to `C-fix` for F1 (and either fixing or re-scoping F2's overclaim).

### 2026-06-19 — Implementer resolution (same I-ready pass)

Fixes applied in the implementation pass before the lifecycle transition; affected verification rerun (delta-scan 17 asserts; reconcile **34** asserts; `hooks:typecheck` EXIT 0; both cores strict-typecheck clean):

- **F1 (CRLF HALT) — FIXED.** `splitFrontmatter` now matches `/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/`, tolerating CRLF state files. Locked with a CRLF regression assertion in `run-fixtures.ts` (a CRLF `state.md` repairs and preserves protected frontmatter rather than throwing).
- **F2 (contract-vs-execution honesty gap) — RESOLVED by scoping the prose to match the executed code.** The plan's Judge Synthesis (line 64) sanctions the model-only fallback for the Workstream-4 phase work, so per-workspace blueprint resolution and mid-blueprint phase re-indexing remain model-wrapper-driven, not auto-run by the core. The `run-reconcile.ts` header comment and SKILL Step 5 now state this accurately: the core auto-runs liveness classification + allowlisted repair over the whole set and **exports** the pure `reindexPhase`/`phantomPhases` helpers the wrapper's Step 5 uses when rebuilding a repaired workspace's remaining-phases table. No overclaim remains.
- **F3 (`dry_run`) — FIXED.** The CLI now honors `dry_run`: `dry_run: true` skips the repaired-state writes (the log is still produced).
- **F4 (bare handoff cast) — left as-is by design.** Matches the host connector convention (`admin-pbn-network-teardown/scripts/run-delete-worker.ts` uses the same `JSON.parse(...) as ...` + `$schema` check); changing it would diverge from the established pattern for these operator-built handoffs.

Net: F1/F3 are real fixes; F2 is resolved as a documented, in-contract model-wrapper fallback with honest prose. The remaining unfixtured surface (per-workspace blueprint resolution / mid-blueprint phase re-index) is the sanctioned fast-follow, not an open defect.

## Regression Checklist

- [x] No-op merge (no structural delta) → completes without invoking the reasoning model for reconciliation. (delta-scan fixture: non-structural change set → `structural === false`; SKILL Step 4 stops on that.)
- [x] Structural merge, deterministic rename, live workspace → reconciled, or hard-block with an explicit instruction. (reconcile fixture: live + stale ref → `hard_block` with non-empty instruction.)
- [x] **Underreach:** dormant-resumable workspace + deterministic stale reference → auto-repaired under the allowlist, not skipped. (reconcile fixture: dormant + deterministic stale ref → `repaired`, `current_phase_index`/`phase` preserved.)
- [x] **Underreach ambiguous:** dormant workspace + non-deterministic rename → `MANUAL ATTENTION`, not skipped, not mutated. (reconcile fixture: dormant + removed-skill ref → `manual_attention`.)
- [x] **Overreach:** `completed` workspace and the `phase`/`current_phase_index` fields of any workspace → untouched. (No `archived` case — not a grounded enum.) (reconcile fixture: completed → `completed`; repair preserves protected frontmatter. NOTE: only the *skill-rename* repair path is covered; phase-field mutation is structurally impossible since phase work is not executed.)
- [x] Unparseable workspace state → HALT with a specific diagnostic, never silently classified. (reconcile fixture: missing frontmatter + malformed YAML both throw `UnparseableStateError`.)
- [ ] Multi-workspace project with at least one non-root workspace mid-blueprint, each carrying its own blueprint → reconciled correctly. **PARTIAL** — set-pass fixture exercises 3 workspaces into repaired/completed/hard_block buckets, but no fixture exercises *per-workspace blueprint resolution* or *mid-blueprint phase re-indexing* (that path is not executed by the core — see F2). The "each carrying its own blueprint" clause is unverified.
- [x] Existing `MANUAL ATTENTION` paths still fire on ambiguous renames and invariant violations. (Ambiguous-rename path covered by fixture. Invariant-violation path — Step 5.1 guards — is NOT in the core; remains model-wrapper prose only. See F2.)
- [x] `admin-fetchmerge` retains its remote setup, upstream-preferred conflict resolution, changed-file reporting, and standalone invocability (unchanged by wrap-and-capture). (Verified: only an additive reminder line in Step 3 Summary; Steps 1–2 merge logic byte-unchanged.)
- [x] `bun run hooks:typecheck` and the new skill self-tests pass. (hooks:typecheck EXIT 0; delta-scan 17 assertions; reconcile 34 assertions incl. CRLF regression. NOTE: `hooks:typecheck` does NOT cover `.claude/skills/**` — the new cores were typechecked separately under `--strict` and pass clean.)

## Rollout Notes

- The contract change to `admin-apply-framework-update` (re-target + required merge range) is breaking for any current handoff producer; the grep in Workstream 3 must clear before the contract changes, and any producer moves in the same commit.
- `admin-factory-update` is the gated acceptance path; the `admin-fetchmerge` reminder line is a non-binding secondary surface only.
- The activation-time freshness check in `workspace-activation.md` is recorded as a follow-up recommendation, not built here.

## Done Means

`admin-factory-update` runs guard → merge → delta scan → conditional schema sync → conditional reconciliation → one report; a contract-bearing merge cannot complete without reconciling the live candidate set or hard-blocking with an explicit instruction; every workspace runtime `state.md` is read and classified against the real two-tree merge delta; live workspaces reconcile or hard-block, dormant-resumable workspaces are deterministically repaired or flagged `MANUAL ATTENTION`, unparseable state HALTs with a diagnostic, and runtime-position fields are never touched; mechanical work runs in Bun TS connectors; and `commands.md` documents reconciliation as required.

## Grounding Anchors

- .claude/skills/admin-factory-update/SKILL.md (to be created)
- .claude/skills/admin-fetchmerge/SKILL.md
- .claude/skills/admin-apply-framework-update/SKILL.md
- .claude/skills/admin-pre-update-check/SKILL.md
- .claude/skills/admin-schema-sync/SKILL.md
- .claude/workflow/orchestrator/handoff-schema.md
- .claude/workflow/orchestrator/state-and-modes.md
- .claude/workflow/orchestrator/startup.md
- .claude/workflow/templates/state-template.md
- .claude/schemas/state-root.schema.yaml
- .claude/schemas/state-workspace.schema.yaml
- .claude/docs/commands.md
- .claude/docs/reference-index.md
- issues/.scripts/lifecycle.ts
- issues/config.yaml

## Doc/Code Tensions

- **`handoff-v1` path-verification vs glob re-target (confirmed).** `state_path`/`blueprint_path` are free per-skill `inputs` entries, not `handoff-v1` schema fields, so no schema field-add is needed; but every `type: path` input is Glob-verified and the contract HALTs on a miss (`.claude/workflow/orchestrator/handoff-schema.md`). A literal workspace glob cannot be a single verified path input — the re-target must use a verified workspaces-root directory input plus enumeration in the core. Resolves the implementation positions' central execution fork.
- **Reconciliation input contract targets the wrong state surface (inherited, confirmed).** `admin-apply-framework-update` reads phase/blueprint/`current_phase_index` from the root sentinel, which `state-root.schema.yaml` proves does not carry them; per-workspace `state.md` is the runtime surface (`.claude/workflow/orchestrator/state-and-modes.md`; `.claude/schemas/state-workspace.schema.yaml`).
- **`current_phase_index` is an unvalidated runtime field (inherited, confirmed).** Written into workspace state (`.claude/workflow/templates/state-template.md` line 33), consumed by ~20 runtime surfaces, absent from `state-workspace.schema.yaml`. The core may anchor re-indexing on it but must not assume schema validation guards it.
- **`archived` is not a grounded enum (confirmed).** `state-workspace.schema.yaml` exposes `workflow_state: completed` and no `archived` value; the overreach test keys off `completed` only.
- **Guessed change set vs real merge range (inherited, confirmed).** `commit_range` defaults to `HEAD~10..HEAD`; the merge step knows the exact range but never passes it. Wrap-and-capture (`pre_merge_sha` + two-tree diff) supplies the real range without modifying `admin-fetchmerge`.

## Addendum Log

- 2026-06-19 — Implementation synthesis written from both independent implementation positions, both rebuttal addendums, and the inherited `planning/plan.md`. Rewrote the placeholder brief into an execution contract. Resolved on evidence: wrap-and-capture merge range over a shared fetch/merge core; verified workspaces-root directory input + in-core enumeration over a glob in `state_path` (grounded in `handoff-schema.md`'s Glob-verify-HALT contract); one set-aware single forked invocation; typed liveness classification with HALT-on-unparseable over a catch-all "unknown = live" bucket; `archived` removed from the overreach test; `admin-fetchmerge` reminder kept additive and non-binding. No operator fork remains (entrypoint name resolved to `admin-factory-update` in planning). State advances to `I-synth` pending approval to execute.
