# Position

The locked architecture is buildable with **low net new surface area**, but the implementation hinges on one contract reality the planning brief only implies: `admin-apply-framework-update` is a forked, handoff-JSON skill, not a free-form command. Its Step 0 loads a `handoff-v1` JSON and its Input Validation block takes a **single** `state_path` and a **single** `blueprint_path` (`.claude/skills/admin-apply-framework-update/SKILL.md` lines 37–55). The three-tier candidate rule, however, operates over the **whole** `/.spec/workspaces/*/orchestrator/state.md` glob, and each workspace carries its own blueprint and its own `current_phase_index`. So the first real implementation decision is: *who enumerates the candidate set, and does the reconciliation owner stay single-state or become set-aware?*

My position: **push the entire candidate set into one deterministic TS core inside the reconciliation owner, and keep the owner a single model invocation.** The entrypoint does not loop the owner once per workspace (that would pay reasoning cost N times and multiply forked runs); instead the owner runs its TS core once, the core walks every workspace state, applies deterministic repair under the field allowlist, and returns three buckets (repaired / hard-block / MANUAL ATTENTION). The model layer only narrates the report and surfaces escalations. This keeps Workstream D's "reasoning reserved for ambiguous cases" literally true — the model never touches a workspace the core could classify deterministically.

This also means the merge-range hand-off is concrete and small: the entrypoint records `git rev-parse HEAD` **before** fetch/merge as `pre_merge_sha`, and after merge hands `pre_merge_sha..HEAD` down. I recommend the core diff with `git diff <pre> <post> --name-only` rather than a `log`-style commit range, because `admin-fetchmerge` merges with `--allow-unrelated-histories -X theirs` (`.claude/skills/admin-fetchmerge/SKILL.md` line 25) and a two-dot/three-dot log range over an unrelated-histories merge has ambiguous parents; a plain two-tree `diff` is robust to that. This replaces the guessed `HEAD~10..HEAD` default (`.claude/skills/admin-apply-framework-update/SKILL.md` line 52).

# Recommended Direction

Five workstreams, ordered so each builds on a verifiable predecessor. New surfaces only where no existing primitive covers the need; everything else is a re-target of existing skills.

**1. New entrypoint skill `admin-factory-update` (thin orchestrator).**
- `.claude/skills/admin-factory-update/SKILL.md`, frontmatter `disable-model-invocation: true` + `user-invocable: true`, matching every other `admin-*` command skill (`.claude/docs/commands.md` lines 9–17; `.claude/skills/admin-fetchmerge/SKILL.md` lines 4–5). Absence-of-primitive reason: no existing admin skill chains update units, and admin skills do not call each other today.
- Orchestration order: capture `pre_merge_sha` → `admin-pre-update-check` (advisory) → `admin-fetchmerge` → run delta-scan script over `pre_merge_sha..HEAD` → if structural delta **and** schema paths changed, `admin-schema-sync` → if structural delta, invoke `admin-apply-framework-update` with the merge range → assemble one consolidated report. No structural delta → report "no-op," zero reasoning-model reconciliation.
- The entrypoint constructs the `handoff-v1` JSON the reconciliation owner expects (Step 0, `.claude/skills/admin-apply-framework-update/SKILL.md` lines 37–44). Whether that schema can carry "all workspaces" vs one `state_path` is the first thing to confirm against `.claude/workflow/orchestrator/handoff-schema.md` (see Risks).

**2. Deterministic front-gate (TS connector under the new skill).**
- `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts`, Bun-run per framework convention (CLAUDE.md; the pervasive `scripts/run-*.ts` connector pattern, e.g. `.claude/skills/admin-pbn-network-teardown/scripts/run-delete-worker.ts` in `.claude/docs/reference-index.md` line 22). Pure function: input `{pre, post}`, output `{structural: boolean, changed_paths: string[], classified: {...}, merge_range}`.
- Structural path set, explicit and conservative: `.claude/skills/`, blueprint files (`.claude/workspaces/*/blueprints/*.md`), `.claude/schemas/`, `.claude/workflow/orchestrator*`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/skill-dependencies.yaml` — mirroring the owner's own detection table (`.claude/skills/admin-apply-framework-update/SKILL.md` lines 67–77). Log the classification so a missed delta is visible.

**3. Re-target the reconciliation owner + three-tier candidate rule.**
- Rewrite the Input Validation block and Steps 3–6 of `.claude/skills/admin-apply-framework-update/SKILL.md`: `state_path` moves from `/.spec/orchestrator/state.md` (root sentinel) to the workspace runtime glob `/.spec/workspaces/*/orchestrator/state.md`; `commit_range` becomes **required** (passed merge range), default removed.
- Before changing the contract, `grep -rn "state_path"` plus any `admin-apply-framework-update` handoff producers, so no existing caller breaks on the contract change.
- Tier 1 (read): core enumerates every workspace state, resolves each workspace's own blueprint, classifies references against the merge delta. Tier 2 (write): non-`completed` workspaces with a deterministic stale reference are repaired under the field allowlist preserving `phase`, `current_phase_index`, deliverables, resume continuity, checkpoint state. Tier 3 (severity): live workspaces (root-selected `workspace:` + startup-visible in-flight markers — `active_agent`, pending handoffs, `workflow_state ∈ {phase_active, phase_review, blocked, awaiting_operator_resume}`) hard-block; dormant-resumable repaired when deterministic, else `MANUAL ATTENTION`.

**4. Deterministic reconciliation core (TS connector under the owner).**
- `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`, Bun-run. Moves the mechanical maps already specified in the SKILL — skill-rename mapping (Step 2), phase re-indexing anchored on `current_phase_index` (Step 5 algorithm), phantom-phase detection (Step 5.5), post-reconcile invariant guards (Step 5.1) — into one testable pass over the candidate set. The model wrapper keeps only the `MANUAL ATTENTION` escalation and report assembly.
- Treat `current_phase_index` as a real-but-schema-unvalidated workspace field: the core may anchor re-indexing on it (the SKILL already does, line 130) and must preserve it, but must not assume `state-workspace.schema.yaml` guards it (`.claude/workflow/templates/state-template.md` line 33; absent from `.claude/schemas/state-workspace.schema.yaml`).

**5. Documentation contract.**
- `.claude/docs/commands.md`: add `admin-factory-update` to the Command Overview table (lines 7–17) and rewrite the "Update Commands" section (lines 19–29) so reconciliation is a required step of the flow, not absent.
- `.claude/docs/reference-index.md`: add the new entrypoint row and fix the `admin-apply-framework-update` Related Docs cell from `---` to `commands.md` (line 12).
- Minimal honesty fix to the standalone path: add one "next step: run reconciliation / admin-factory-update" reminder line to `admin-fetchmerge` Step 3 Summary (`.claude/skills/admin-fetchmerge/SKILL.md` lines 36–40) so the independently-invoked merge no longer terminates silently at "code merged" — without fusing the units.

# Risks

- **Handoff contract may be single-state by schema, not just by example.** If `handoff-v1` (`.claude/workflow/orchestrator/handoff-schema.md`) hard-validates a single `state_path`/`blueprint_path`, the set-aware core cannot be expressed through one handoff without a schema field add. Mitigation: confirm the schema first; if single-state is enforced, the core reads the workspace glob itself (driven by the workspace root, not by handoff `state_path`), and the handoff carries only the merge range + a workspace-root pointer. This keeps the schema change to at most one additive field.
- **Per-workspace blueprint resolution.** The owner today reads one `blueprint_path` from the handoff (Step 4). Multi-workspace reconciliation must resolve each workspace's own blueprint from its state. Risk if a workspace state does not carry a resolvable blueprint reference → that workspace becomes `MANUAL ATTENTION`, never a silent skip. Confirm the blueprint field on `.claude/workflow/templates/state-template.md` / `.claude/schemas/state-workspace.schema.yaml`.
- **Merge-range correctness under `--allow-unrelated-histories -X theirs`.** A naive commit-range log can miss or double-count files across the unrelated-history seam. Using `git diff <pre> <post> --name-only` over the two end states sidesteps merge-parent ambiguity and is the change set that actually landed.
- **Tier 3 liveness detection is the safety boundary.** A false "dormant" on a genuinely live workspace would auto-mutate state that an operator is mid-flight on. The enum (`workflow_state`) and the in-flight markers must be read deterministically and conservatively — when liveness is uncertain, treat as live (hard-block), never as dormant. Confirm the enum against `.claude/schemas/state-workspace.schema.yaml`.
- **Contract change to a forked Blueprint-mode skill.** `admin-apply-framework-update` runs `context: fork`, `model: sonnet`. Re-targeting `state_path` and making `commit_range` required is a breaking change to its input contract; any current producer of its handoff must move in the same commit.
- **Windows path handling.** Repo runs on win32; the new TS connectors must use `node:path`/forward-slash-normalized globs like the existing connectors, or the workspace-glob enumeration silently returns empty.

# Simpler Alternative

Keep reconciliation **model-only** (no new TS cores): re-target `state_path` to the workspace glob, make `commit_range` required, and have the SKILL iterate the candidate workspaces in-prompt with the existing `MANUAL ATTENTION` escape hatches. The entrypoint still exists and still gates; only Workstream D's script extraction is dropped.

- **Cheaper to build:** no `run-reconcile.ts`, no fixtures for it; edits are confined to two SKILL.md files plus docs.
- **Cost of the tradeoff:** reconciliation stays non-deterministic and untestable, the reasoning model touches every candidate workspace on every structural merge (the exact cost the planning brief's deterministic-core split was meant to avoid), and the acceptance tests (underreach/overreach, no-op-no-reasoning) become prompt-asserted rather than fixture-asserted. I recommend the full path, but if execution time is constrained, the front-gate + re-target (Workstreams 1–3, 5) is the load-bearing 80% and Workstream 4 can land as a fast-follow without changing any external contract.

# Checklist

### Workstream 1 — Entrypoint
- [ ] Create `.claude/skills/admin-factory-update/SKILL.md` (`disable-model-invocation: true`, `user-invocable: true`).
- [ ] Capture `pre_merge_sha = git rev-parse HEAD` before invoking `admin-fetchmerge`.
- [ ] Orchestrate guard → merge → delta-scan → conditional schema-sync → conditional reconciliation → one consolidated report.
- [ ] Keep `admin-pre-update-check`, `admin-fetchmerge`, `admin-schema-sync`, `admin-apply-framework-update` independently invocable (no fusion).
- [ ] Construct the `handoff-v1` JSON for the reconciliation owner with the real merge range.

### Workstream 2 — Front-gate script
- [ ] `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts`, Bun-run, pure `{pre,post} → {structural, changed_paths, classified, merge_range}`.
- [ ] Conservative structural path set; classification logged into the report.
- [ ] No structural delta → reconciliation skipped, zero reasoning-model invocation.
- [ ] Structural delta → reconciliation runs or flow hard-blocks with an explicit instruction.

### Workstream 3 — Re-target + three-tier rule
- [ ] `grep -rn "state_path"` and locate every `admin-apply-framework-update` handoff producer before changing the contract.
- [ ] Rewrite Input Validation + Steps 3–6: `state_path` → workspace runtime glob; `commit_range` required (no `HEAD~10..HEAD` default).
- [ ] Tier 1 read: enumerate every `/.spec/workspaces/*/orchestrator/state.md`, resolve each workspace's blueprint, classify against merge delta.
- [ ] Tier 2 write: deterministic stale refs in non-`completed` workspaces repaired under the field allowlist (preserve `phase`, `current_phase_index`, deliverables, resume, checkpoint).
- [ ] Tier 3 severity: live → hard-block; dormant-resumable deterministic → auto-repair; dormant ambiguous → `MANUAL ATTENTION`.

### Workstream 4 — Reconciliation core
- [ ] `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`, Bun-run: rename map, phase re-index (anchored on `current_phase_index`), phantom detection, post-reconcile invariant guards.
- [ ] Model wrapper retains only `MANUAL ATTENTION` escalation + report assembly.
- [ ] Preserve "never change `phase`/`current_phase_index`," "never modify deliverables/resume/checkpoint," and existing escape hatches.
- [ ] Treat `current_phase_index` as unvalidated-by-schema; do not assume a schema guard.

### Workstream 5 — Docs
- [ ] `.claude/docs/commands.md`: overview row + "Update Commands" rewrite presenting reconciliation as required, naming `admin-factory-update`.
- [ ] `.claude/docs/reference-index.md`: new entrypoint row; fix `admin-apply-framework-update` Related Docs `---` → `commands.md`.
- [ ] `admin-fetchmerge` Step 3 Summary: add a single non-fusing "next step: reconcile" reminder line.

### Verification / regression (fixtures, mirroring `scripts/verify-*.ts` + `test/` convention)
- [ ] No-op merge → completes without reasoning-model reconciliation.
- [ ] Structural merge, deterministic rename, live workspace → reconciled or hard-block with explicit instruction.
- [ ] Underreach: dormant-resumable + deterministic stale ref → auto-repaired.
- [ ] Underreach ambiguous: dormant + non-deterministic rename → `MANUAL ATTENTION`, not skipped, not mutated.
- [ ] Overreach: `completed`/archived workspace and the `phase`/`current_phase_index` fields of any workspace → untouched.
- [ ] Multi-workspace project with one non-root workspace mid-blueprint → reconciled correctly.
- [ ] `bun run hooks:typecheck` and the new skill self-tests pass.
- [ ] Existing `MANUAL ATTENTION` paths still fire on ambiguous renames and invariant violations.

## Rebuttal Addendum

Codex and I converge on the load-bearing architecture: new composing `admin-factory-update` entrypoint, re-target the reconciliation owner off the root sentinel onto workspace runtime state, a Bun-run deterministic TS core with the model reserved for ambiguous cases, the three-tier rule, the field allowlist, the merge-range hand-off, and the docs fix. We also agree the placeholder `implementation/plan.md` must be rewritten at synthesis before execution. The disagreements are about *how* three of those pieces are built, plus two fair catches I concede.

**1. Merge range: wrap-and-capture, not extract a shared fetch/merge core (I push back).** Codex recommends "extract or add a small fetch/merge core that both `/admin-fetchmerge` and `/admin-factory-update` can use" (Codex Recommended Direction #2, Checklist item 2). That is more surface area than the job needs and it self-inflicts the exact regression Codex itself lists as a risk ("Extracting merge mechanics can accidentally change `/admin-fetchmerge` behavior"). The entrypoint can capture the exact range without touching `admin-fetchmerge`'s internals at all: record `pre_merge_sha = git rev-parse HEAD` before invoking the unmodified skill, then `git diff <pre> <HEAD> --name-only` after it returns. No shared core, no second merge procedure, no edit to the skill that already does upstream-preferred conflict resolution. The two-tree `diff` is also strictly more correct than any log-style range here, because `admin-fetchmerge` merges with `--allow-unrelated-histories -X theirs` (`.claude/skills/admin-fetchmerge/SKILL.md` line 25) and a commit-range log over an unrelated-history seam has ambiguous parents. Codex's own checklist already wants "exact pre-merge ref, post-merge ref, merge range, changed files" — wrap-and-capture delivers all four with lower net complexity and without the regression risk Codex flags.

**2. The re-target is not a field swap — and Codex under-specifies the issue's hardest fork.** Codex frames the contract change as "retarget from required `state_path: /.spec/orchestrator/state.md` to a workspace-state read set under `/.spec/workspaces/*/orchestrator/state.md`" (Codex Recommended Direction #3, Checklist item 5), treating it as a value change. Grounding the handoff contract shows it is two distinct problems, and Codex engages neither. First, `state_path`/`blueprint_path` are **not** `handoff-v1` schema fields at all — they live inside the free per-skill `inputs` object (`.claude/workflow/orchestrator/handoff-schema.md`, Core Fields: `inputs` = "Resolved input payload for the skill"). That actually *eases* one thing: no schema field-add is needed, which resolves my own independent-position Risk #1 in the favorable direction. But second, and against Codex's "just point it at a glob": every `type: path` input is Glob-verified against a real existing path and the contract HALTs on a miss (`.claude/workflow/orchestrator/handoff-schema.md`, Path Requirements / Input Verification MANDATORY). A literal `/.spec/workspaces/*/orchestrator/state.md` glob string is not a real path and cannot pass that verification as a single `type: path` input. The correct shape is a verified workspaces-root **directory** input (the `format: directory` contract the schema already supports) plus enumeration *inside* the TS core — not a glob string dropped into `state_path`. Codex's position also never addresses per-workspace blueprint resolution: a single `blueprint_path` input cannot drive reconciliation of N workspaces that each carry their own blueprint (`.claude/skills/admin-apply-framework-update/SKILL.md` Step 4). My independent position names both; Codex's treats the issue's hardest execution fork as a one-line input edit.

**3. One set-aware invocation, which Codex leaves ambiguous.** Codex says "enumerate every workspace state" and "put the mechanical reconciliation logic in a Bun-run TS core," but never resolves whether the forked owner runs once or once-per-workspace. It matters: `admin-apply-framework-update` is `context: fork, model: sonnet` (`.claude/skills/admin-apply-framework-update/SKILL.md` frontmatter), so looping it per workspace pays fork + reasoning cost N times — precisely the cost the deterministic-core split exists to remove. My position pins it down: the owner runs once, its core walks the whole candidate set, and per-workspace blueprint resolution happens inside that single pass. This is a sharpening of Codex's direction, not a contradiction, but the ambiguity is load-bearing enough that synthesis should adopt the explicit single-invocation contour.

**Concession 1 — `archived` is not a grounded enum (Codex is right).** Codex correctly notes the schema exposes `workflow_state: completed` but no `archived` enum, so implementation should not invent archived-state behavior unless a live surface is found (`.claude/schemas/state-workspace.schema.yaml`). My Checklist's overreach fixture says "`completed`/archived workspace ... untouched" — I imported "archived" from the planning brief's acceptance language, not from the schema. I concede: the overreach test should key only off the real `completed` enum unless an `archived` surface is actually grounded during implementation. Adopt Codex's wording here.

**Concession 2 — the `admin-fetchmerge` reminder line is additive, not the fix Codex rejects.** Codex's Simpler Alternative rightly rejects "add a final sentence to `admin-fetchmerge` telling the user to run reconciliation" as insufficient, because a human reminder is exactly the skip path that caused the issue. Agreed — *as a substitute for the gate*. My Workstream 5 reminder line is not that: it is additive to the full gated entrypoint, scoped only to the standalone-invocation path so a directly-run merge no longer terminates silently at "code merged." The binding mechanism is the gate, never the reminder. I concede it is the weakest of my five workstreams and is explicitly not load-bearing; if it muddies the "never rely on a human reminder" contract, it can be dropped without touching the gate.

**One fallback-shape note.** Codex's reduced fallback (entrypoint + capture + classify + hard-block, deferring all workspace-state repair) is weaker against the issue's "done means" than mine. The issue wants reconciliation to *happen* — dormant-resumable deterministic auto-repair — not to hard-block forever. My fallback keeps the re-target plus model-only repair and drops only the TS extraction, preserving more of the acceptance surface (the underreach auto-repair case) if scope must shrink. Hard-block-only satisfies "never silently skip" but not "deterministically repair when safe."

## Addendum Log

- 2026-06-19 — Claude rebuttal addendum written against Codex's independent implementation position (Codex's rebuttal not read). Confirmed the `handoff-v1` contract against `.claude/workflow/orchestrator/handoff-schema.md`: `state_path`/`blueprint_path` are free per-skill `inputs` entries (no schema field-add needed) but every `type: path` input is Glob-verified and HALTs on miss, so a literal workspace glob cannot be a single verified path input. Pushed back on Codex's extract-a-shared-merge-core (wrap-and-capture avoids the regression Codex itself flags), on framing the re-target as a field swap (per-workspace blueprint resolution + path-verification contract unaddressed), and pinned the single set-aware forked invocation. Conceded the `archived` non-enum catch and clarified the additive (non-binding) reminder line. State stays `I-draft` pending Codex's rebuttal addendum.
- 2026-06-19 — Initial independent Claude implementation position written from the approved `planning/plan.md` and live surfaces (`admin-fetchmerge/SKILL.md`, `admin-apply-framework-update/SKILL.md`, `commands.md`, `reference-index.md`). Surfaced the forked single-`state_path`/single-`blueprint_path` handoff contract vs the set-wide three-tier rule as the central execution decision; recommended a single set-aware deterministic TS core over per-workspace model loops, a two-tree `git diff <pre> <post>` merge-range capture, and a five-workstream order. Implementation `plan.md` remains pending synthesis; codex position not read.
