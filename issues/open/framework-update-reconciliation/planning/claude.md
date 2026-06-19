# Position

I endorse the seed's core thesis — **compose, do not fuse** — and I agree the reported failure is a missing/ungated hand-off plus a scope error, not "the skills are separate." But grounding the brief against the live framework changes one of the seed's three pillars in a way that matters for the fix: the reconciliation owner's state-target defect is not *under-coverage* of the root state, it is a *wrong-target* defect. The root `state.md` the skill reads is, per the current orchestrator contract, only an activation sentinel; it no longer carries the phase/blueprint runtime the skill tries to reconcile. That reframing changes the acceptance test and the reconciliation skill's input contract, so I treat it as the headline planning decision rather than a footnote.

The other two pillars hold up cleanly under grounding:

- The merge step terminates at "code merged" and surfaces no reconciliation next step. `admin-fetchmerge`'s final "Summary" step ends at "Remind user to `git push origin main` when ready" with no hand-off (`.claude/skills/admin-fetchmerge/SKILL.md`).
- The change-set bound is a guess: `admin-apply-framework-update` defaults `commit_range` to `HEAD~10..HEAD` and uses it for both the `.claude/` diff and the old-blueprint `git show` diff, while the merge step that knows the real range never passes it (`.claude/skills/admin-apply-framework-update/SKILL.md`).
- The documentation contract is genuinely broken: `commands.md` documents only `admin-fetchmerge` (+ pre-update-check + schema-sync) for the update flow and omits `admin-apply-framework-update` entirely; it surfaces only in `reference-index.md` with no related docs (`.claude/docs/commands.md`, `.claude/docs/reference-index.md`).

So I recommend adopting the seed's seven-point direction with one substantive amendment (state target) and two sharpenings (entrypoint home, scope of the deterministic-core refactor).

# Recommended Direction

**1. Compose behind a new `admin-*` orchestrator skill; do not extend `admin-fetchmerge`.** The framework's established pattern is one `admin-*` SKILL.md per user-facing command, each `disable-model-invocation: true` + `user-invocable: true`, listed in `commands.md` (`.claude/docs/commands.md`; `.claude/skills/admin-fetchmerge/SKILL.md`). A new gated entrypoint (working name `admin-update` / `admin-framework-update`) that calls pre-update-check → fetchmerge → delta-scan → conditional schema-sync + reconciliation → consolidated report fits that convention and keeps each unit independently invocable. Folding the gate into `admin-fetchmerge` would blur the clean "deterministic VCS step" boundary that makes the merge re-runnable and no-op-cheap, and it is exactly the fusion the constraints forbid in spirit. The absence-of-primitive reason: there is no existing admin orchestrator that chains update units, and the per-command admin skills do not call each other today.

**2. Put the deterministic front-gate at the entrypoint, fed by the real merge range.** After fetchmerge, the entrypoint scans the merge's changed paths for structural deltas (paths under `.claude/skills/`, blueprint files, `.claude/schemas/`, `.claude/workflow/orchestrator*`). No structural delta → skip reconciliation, zero reasoning-model invocation, report "no-op." This is the biggest efficiency win and is independent of compose-vs-merge. The gate is the right owner of the merge range because it is the step that just performed the merge; it then passes that exact range to reconciliation, retiring the `HEAD~10..HEAD` guess (`.claude/skills/admin-apply-framework-update/SKILL.md`).

**3. Hard-gate, never silent-skip.** When structural deltas exist, the entrypoint must drive reconciliation to completion across all active workspaces or hard-block with an explicit reconcile instruction. The skill already has a HALT vocabulary (`HALT: MISSING_INPUT`, `MANUAL ATTENTION: …`) to build on (`.claude/skills/admin-apply-framework-update/SKILL.md`).

**4. Re-target reconciliation onto per-workspace runtime `state.md`, and iterate every active workspace.** This is my amendment to the seed. Per `.claude/workflow/orchestrator/state-and-modes.md` (lines 5, 12, 14): root `/.spec/orchestrator/state.md` "is the root activation sentinel… records root-scoped activation fields such as `workspace:` and must not carry `mode:`," while `/.spec/workspaces/<name>/orchestrator/state.md` "is workspace runtime state… determines the active phase and the next valid skill." The reconciliation skill's Steps 3–5 read `blueprint`, `phase`, `current_phase_index`, and completed phases — none of which live in the root sentinel under the current contract. So the fix is not "also iterate workspace states"; it is "stop reading the root sentinel for phase runtime and iterate the workspace runtime states that actually govern execution." My read is that the root sentinel needs **no** reconciliation (its `workspace:` field is project state, not a framework contract that upstream renames) — but that is Fork 2 and I flag it for the peer rather than asserting it closed.

**5. Move mechanical reconciliation into a script-owned core, keep the reasoning escape hatch.** Skill-rename mapping (Step 2), phase re-indexing anchored on `current_phase_index` (Step 5), and phantom-phase detection (Step 5.5) are deterministic and belong in a TS connector under the skill's `scripts/`, run by Bun with no build step per repo convention (CLAUDE.md; the `scripts/run-*.ts` connector pattern is pervasive in `.claude/docs/reference-index.md`). The reasoning model stays for the cases the skill already isolates as `MANUAL ATTENTION` (ambiguous 1:1 phase-rename mapping, invariant violations). Net: faster, more deterministic, and the ambiguous-case behavior is preserved rather than reinvented.

**6. Close the documentation contract.** Update `commands.md` "Update Commands" so the update flow lists reconciliation as a required step and names the new entrypoint; fix the `reference-index.md` Related Docs for `admin-apply-framework-update` (currently `---`).

# Risks

Severity-ordered:

1. **Wrong-target re-pointing is a contract change, not a tweak (high).** Re-targeting `admin-apply-framework-update` from root `state.md` to per-workspace `state.md` rewrites its Input Validation block and Steps 3–6. If any caller or test still passes `state_path: /.spec/orchestrator/state.md`, it breaks. Smallest safe fix: change the input contract to a workspace-iteration input (or no `state_path` at all, deriving workspaces from `/.spec/workspaces/*/orchestrator/state.md`), and grep for existing callers/handoffs before changing. Verification: run reconciliation on a fixture project with one root and ≥1 non-root workspace mid-blueprint.
2. **"Active workspace" definition is load-bearing for the acceptance test (medium).** Iterating *all* `/.spec/workspaces/*` vs only those with an in-flight `workflow_state` changes behavior and the test in the acceptance criteria. `state-and-modes.md` defines `workflow_state` postures (`ready`, `phase_active`, `awaiting_operator_resume`); reconciling a never-started workspace is harmless but reconciling a parked-for-resume workspace must not disturb `resume-state.md` continuity. Fix: reconcile every workspace that has an orchestrator `state.md`, but treat the parked-resume case carefully and never touch `phase`/`current_phase_index`.
3. **Schema-sync ordering inside the pipeline (medium).** The seed places schema sync before state reconciliation. If a schema major bump changes the very fields reconciliation reads/writes, ordering matters. `admin-schema-sync` already branches patch/minor/major (`.claude/skills/admin-schema-sync/SKILL.md`); the entrypoint must run schema-sync first so reconciliation operates on migrated state shapes.
4. **No-op detection false-negatives (low–medium).** If the structural-delta scan misclassifies a contract-bearing path as non-structural, reconciliation is silently skipped — reintroducing the original bug. Fix: make the structural path set explicit and conservative (skills, blueprints, schemas, orchestrator), and log the classification in the report so a missed delta is visible.
5. **Deterministic-core refactor scope creep (low).** Step 4's phase-rename derivation already needs git access and positional 1:1 matching with `MANUAL ATTENTION` fallback; it is mostly deterministic already. The refactor's value is determinism/speed, not rescuing broken logic — so it should be bounded to lifting existing logic into a tested script, not redesigning the algorithm.

# Simpler Alternative

If the operator wants the smallest change that stops the bleeding: skip the new orchestrator skill and instead (a) append a hard "Next step: run reconciliation across active workspaces" gate to `admin-fetchmerge`'s Summary that emits the real merge range, and (b) re-target `admin-apply-framework-update` to per-workspace state. That fixes the binding, the change-set, and the wrong-target defect — the three that caused the actual failure — without building a composing entrypoint or the deterministic-core refactor. It is weaker on the token-efficiency goal (no clean front-gate skip; the user still invokes two commands) and leaves `commands.md` as the only doc surface to fix. I would treat this as the fallback if entrypoint design stalls, not the default, because it pushes the "did you remember to reconcile" burden back onto the operator that the seed is explicitly trying to remove.

# Checklist

- [ ] Resolve Fork 1 (new `admin-*` orchestrator vs extend `admin-fetchmerge`) — I recommend the new orchestrator.
- [ ] Resolve Fork 2 (per-workspace only vs per-workspace + root sentinel) — I lean per-workspace only; confirm root sentinel carries no upstream-renamable contract.
- [ ] Resolve Fork 3 (enumerate all workspaces vs only in-flight) — I lean "every workspace with an orchestrator state.md," parked-resume handled without touching continuity fields.
- [ ] Define the explicit structural-delta path set for the front-gate.
- [ ] Specify the merge-range hand-off shape from fetchmerge → reconciliation.
- [ ] Rewrite `admin-apply-framework-update` Input Validation + Steps 3–6 for the new state target and range source; preserve `MANUAL ATTENTION` paths and the "never change phase/index, never touch deliverables" safety rules.
- [ ] Lift rename-map / re-index / phantom-detection into a Bun-run TS core under the skill's `scripts/`.
- [ ] Update `commands.md` "Update Commands" to list reconciliation as required and name the entrypoint; fix `reference-index.md` Related Docs.
- [ ] Add verification: no-op merge skips the model; contract-bearing merge reconciles all active workspaces or hard-blocks; tested on a project with ≥1 non-root workspace mid-blueprint.

## Rebuttal Addendum

Pending rebuttal addendum against Codex's independent position.

## Addendum Log

- 2026-06-19 — Initial independent planning position written from `planning/plan.md` and live framework grounding. Did not read `codex.md` (pending). Challenged the seed's "root-only scope" framing and sharpened it to a wrong-target defect against `state-and-modes.md`; recommended a new composing `admin-*` entrypoint over extending `admin-fetchmerge`.
