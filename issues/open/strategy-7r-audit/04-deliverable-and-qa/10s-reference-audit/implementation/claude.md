# Position

Planning is settled, so this is an execution-mechanics position, not a re-litigation of the plan. The leaf does not build anything; it *runs* an already-merged pipeline (07s libraries, 08s blueprint, 09s skill, all at `D-merge`) and gets the promotion + git-tracking mechanics right. The whole risk surface is therefore operational: the run is gated by 20 blocking handoff contracts and 5 operator checkpoints, the producer skill takes inputs *only* through a handoff JSON, and the promotion mechanism mutates `.gitignore`-sensitive paths. An implementation plan that ignores any of those three realities will stall mid-walk or "succeed" while tracking nothing.

The correct execution surface is the orchestrator's Blueprint mode exactly as it already exists: the default Claude instance acts as orchestrator, activates the `strategy` workspace, selects the `seven-r-audit` blueprint, and walks the phase list — writing one conformant handoff JSON per phase to `/.spec/orchestrator/handoffs/[id].json` and spawning `test-audit-7r` / `test-verify` through the canonical spawn lane (`Agent`/`Task`, `context: fork`), verifying each deliverable on disk before advancing (`.claude/workflow/orchestrator.md`). This is not a new surface — it is the live runtime contract, and the implementation plan's job is to sequence it, not invent around it.

Two ordering facts are load-bearing and belong in the execution steps, not the prose margin: the slug-scoped `.gitignore` `!` exception must be in place *before* the `promote` phase runs because the workspace path is gitignored, so `shared-promotion.ts` takes its `fs.renameSync` + `git add -A` branch and `git add` silently skips a still-ignored shared path (`.claude/hooks/infrastructure/shared-promotion.ts`); and clean pre-run state (no shared `audit/7r-audit/` dir, no name-level `promoted-to.txt`) must be confirmed *before* the walk, or the already-promoted short-circuit turns `promote` into a silent no-op (`.claude/hooks/infrastructure/shared-promotion.ts`).

# Recommended Direction

Drive the blueprint through orchestrator Blueprint mode, one phase at a time, with the run treated as a guarded sequence:

1. **Setup before any phase spawn.** Fix the reference slug now (it is simultaneously `client_slug` and the `.gitignore` path segment), author and save a decision-complete synthetic brief at a stable path, activate the workspace, select the blueprint, and confirm clean pre-run state. Verify the brief path resolves on disk before the intake spawn — the orchestrator is required to verify path-backed inputs before spawning (`.claude/workflow/orchestrator.md`), and `r0/record-intake` HALTs `MISSING_INPUT` without a resolvable `client_brief_path` (`.claude/skills/test-audit-7r/subroutines/r0/record-intake.md`).

2. **Walk the 21 phases in blueprint frontmatter order.** Each `test-audit-7r` phase gets a handoff JSON carrying `$schema: handoff-v1`, `scope`, `client_slug`, and `run_path`; `intake` additionally carries `client_brief_path`; `promote` additionally carries `approval_path` (`.claude/skills/test-audit-7r/SKILL.md`). `run_path` resolves to `.spec/workspaces/strategy/deliverables/audit/7r-audit/<reference-slug>/`. The two coverage checks (`r0-substrate-verify`, `report-verify`) spawn `test-verify`, not `test-audit-7r`; `report-review` is `skill: manual, actor: user` (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`).

3. **Honor the five checkpoints as real stops.** R0 substrate commitment sits on `r0-substrate-verify` (verify-then-approve), then producer-carried gates on `r1-reach`, `r4-resonance-identity`, `r7-reality-audit`, and the manual commercial close on `report-review` (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`). The autonomous R0 producer chain (`intake → harvest → recon → sweep → keywords → substrate`) carries `checkpoint: false` and should run without intervening stops.

4. **Capture the report-review approval as a real artifact.** `finalize/promote-deliverable` HALTs `APPROVAL_MISSING` without a resolvable `approval_path` and `REPORT_MISSING` without `report.md` under `run_path` (`.claude/skills/test-audit-7r/subroutines/finalize/promote-deliverable.md`). Record the operator approval at a concrete path and pass it as `approval_path` into the `promote` handoff.

5. **Insert the gitignore exception immediately before `promote`, then verify after.** Add the narrow `!` exception down to `.spec/shared/deliverables/audit/7r-audit/<reference-slug>/` (the `!.spec/shared/infrastructure/deploy-accounts.yaml` layered idiom), spawn `promote`, then confirm the run log emitted shared-ownership resolution and that `git ls-files` returns a non-empty list plus a name-level `promoted-to.txt` forwarding marker (`.claude/hooks/infrastructure/shared-promotion.ts`).

6. **Verify per the orchestrator contract at every step.** After each spawned worker returns `DONE + Log:`, read the log and confirm the deliverable exists on disk before advancing (`.claude/workflow/orchestrator.md`). Do not advance on a `DONE` string alone.

# Risks

Severity-ordered, scoped to execution failure modes (planning forks are already resolved):

- **High — handoff-schema rejection stalls the walk.** All 20 phase transitions are blocking handoff contracts enforced by `validate-handoff-schema` (failure codes `PCC-7RA-001`..`020`) (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`). A handoff missing `$schema: handoff-v1` or a required output path is rejected at PreToolUse. Mitigation: build each handoff from the orchestrator handoff-schema contract and the skill's Step 0/Step 1 input list; do not hand-roll partial JSON.
- **High — promotion succeeds while tracking nothing.** If the `!` exception is not staged before `promote`, `git add -A` inside the rename branch silently skips the still-ignored shared path (`.claude/hooks/infrastructure/shared-promotion.ts`). Mitigation: exception-before-promote is a hard ordered step, and `git ls-files` is the post-condition proof, not the fix.
- **High — already-promoted short-circuit makes `promote` a silent no-op.** A prior aborted attempt leaving a shared `audit/7r-audit/` dir or a name-level `promoted-to.txt` returns `alreadyPromoted` (`.claude/hooks/infrastructure/shared-promotion.ts`). Mitigation: clean-pre-run-state check is a setup gate, and the marker must be confirmed to belong to *this* run.
- **Medium — `MISSING_INPUT`/`APPROVAL_MISSING`/`REPORT_MISSING` HALTs.** Intake needs a resolvable `client_brief_path`; promote needs both `approval_path` and an existing `report.md` (`.claude/skills/test-audit-7r/subroutines/r0/record-intake.md`; `.claude/skills/test-audit-7r/subroutines/finalize/promote-deliverable.md`). Mitigation: verify these path-backed inputs on disk before their spawns.
- **Medium — a thin brief silently degrades the reference artifact.** The run-spine forbids placeholders/invented/future-fill and reserves `unknown - to gather in R0 intel` for genuine R0 gaps only (`.claude/skills/test-audit-7r/libraries/run-spine.md`). A thin brief does not HALT; it floods the audit with `unknown` labels. Mitigation: the synthetic brief must be decision-complete enough to clear every checkpoint and seed real R0 findings.
- **Medium — spawn lane unavailable.** If neither `Agent` nor `Task` is exposed, the orchestrator must HALT `SPAWN_LANE_UNAVAILABLE`, not run the skill inline (`.claude/workflow/orchestrator.md`). Mitigation: the planning-settled bounded fallback (manual handoff invoking the same scopes in blueprint order with the same `run_path`/`client_brief_path`/both verify gates/manual approval) applies only here, runs the real producers, never hand-authors a pack, and is recorded as a deviation.
- **Low — workspace not activated.** Blueprint mode requires `admin-activate-workspace` before any phase skill (`.claude/workflow/orchestrator.md`). Mitigation: setup step 1.

# Simpler Alternative

Do not over-manage the walk. The blueprint's `checkpoint: false` flags already encode where the run is allowed to proceed autonomously, so the simplest faithful execution is: stop *only* at the five declared checkpoints and let every `checkpoint: false` phase flow without an operator pause — especially the six-phase autonomous R0 chain. Manually gating every phase adds no safety the schema and checkpoint flags do not already provide, and it lengthens the run surface where a hand-built handoff can drift from the contract.

Second simplification: before authoring a brand-new synthetic brief, check whether a reusable reference brief fixture already exists under the strategy workspace or test fixtures; reuse beats authoring if one is already decision-complete. Planning settled "synthetic-but-realistic" — it did not require a freshly written one if a suitable artifact already exists.

# Checklist

### Workstream A — Setup (before any phase spawn)
- [ ] Fix the reference slug (e.g. `reference-7r-audit`); it is both `client_slug` and the `.gitignore` segment, so it cannot change after the walk starts.
- [ ] Author or locate a decision-complete synthetic reference brief; save it at a stable path; record that path for reproducibility.
- [ ] `admin-activate-workspace strategy`; confirm orchestrator state exists for the workspace.
- [ ] `admin-select-blueprint seven-r-audit` (by blueprint name).
- [ ] Confirm clean pre-run state: no `.spec/shared/deliverables/audit/7r-audit/` dir, no stale name-level `promoted-to.txt`.
- [ ] Verify `client_brief_path` resolves on disk before the intake spawn.

### Workstream B — Walk the blueprint (orchestrator Blueprint mode, canon order)
- [ ] For each phase: write `/.spec/orchestrator/handoffs/[id].json` with `$schema: handoff-v1`, `scope`, `client_slug`, `run_path`, `log_path`; add `client_brief_path` for `intake`, `approval_path` for `promote`.
- [ ] Spawn via the canonical lane (`Agent`/`Task`, `context: fork`); on neither exposed, HALT `SPAWN_LANE_UNAVAILABLE` and consider the recorded fallback.
- [ ] R0 autonomous chain (no stops): `intake → harvest → recon → sweep → keywords → substrate`.
- [ ] Checkpoint 1 — `r0-substrate-verify` (`test-verify`, substrate-coverage): approve R0 substrate.
- [ ] Checkpoint 2 — `r1-reach`: approve R1.
- [ ] `r2-relevance-ia → r3-relatability → r4-resonance-manifesto`.
- [ ] Checkpoint 3 — `r4-resonance-identity`: approve R4 worldview.
- [ ] `r5-relationship-nurture → r5-relationship-crm → r6-reliance → r7-reality-pr`.
- [ ] Checkpoint 4 — `r7-reality-audit`: approve R7 category.
- [ ] `report-build` → `report-verify` (`test-verify`, report-coverage).
- [ ] Checkpoint 5 — `report-review` (`manual`, `actor: user`): commercial-close approval; capture approval at a concrete `approval_path`.
- [ ] After each return, read the `Log:` and confirm the deliverable exists on disk before advancing.

### Workstream C — Gitignore + promote (correct order)
- [ ] BEFORE `promote`: add the slug-scoped layered `.gitignore` `!` exception down to `.spec/shared/deliverables/audit/7r-audit/<reference-slug>/` (deploy-accounts idiom; not a blanket `audit/` allow).
- [ ] Spawn `promote` with `client_slug`, `run_path`, `approval_path`; confirm the log emits shared-ownership resolution and `Promoted shared deliverable`.
- [ ] Confirm the pack moved to the shared path and a `promoted-to.txt` forwarding marker exists at the name level (positive proof this run promoted).

### Workstream D — Verification
- [ ] `git ls-files .spec/shared/deliverables/audit/7r-audit/<reference-slug>/` returns a non-empty list.
- [ ] Each scoped producer output exists (count scoped producers, not literally eight files); every file has real findings or explicitly labeled R0 gaps.
- [ ] `report.md` exists at the run path and passed `report-verify` coverage.
- [ ] Coherence: cross-references resolve; craft rules applied where applicable.
- [ ] The audit *applies* the method (does not re-document the libraries).

### Preservation constraints (must not regress)
- [ ] Do not modify the 07s libraries, 08s blueprint, or 09s skill/subroutines.
- [ ] Keep the `.gitignore` exception narrow (slug-scoped).
- [ ] Respect the `.spec/` gitignore reality everywhere else.
- [ ] Any manual-handoff deviation is bounded, runs the real producers, and is recorded; never hand-author a pack.

## Rebuttal Addendum

Responding to Codex's independent implementation position. We converge on the substance: orchestrator Blueprint-mode walk through the canonical spawn lane, the slug-scoped `.gitignore` exception as a pre-promote prerequisite (not cleanup), clean-pre-run-state verification, a decision-complete synthetic brief saved before `intake`, the bounded recorded fallback, and the explicit rejection of any bespoke copier / staging dir / hand-authored pack. None of that is in dispute, and Codex grounds it in the same live surfaces I did. Three points are worth pressing.

1. **Endorse — synthesis must rewrite the scaffold first.** Codex is right that `implementation/plan.md` is still a pending scaffold and the I-synth pass must rewrite it into an execution contract before `implement-issue` can run anything; my position assumed this implicitly and should have said it outright. This is the lifecycle's own `I-draft → I-synth → I-ready` ordering, not a fork.

2. **Reinforce — Codex under-weights the blocking handoff-schema enforcement.** Codex treats handoff writing as something "the orchestrator writes" and lists no risk for it. But every one of the 20 phase transitions is a *blocking* handoff contract enforced by `validate-handoff-schema` with codes `PCC-7RA-001`..`020`, and `test-audit-7r` itself HALTs `INVALID_HANDOFF` / `MISSING_INPUT: handoff_path` at Step 0 before dispatch (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`; `.claude/skills/test-audit-7r/SKILL.md`). A handoff missing `$schema: handoff-v1`, the scope, or the output `log_path` is rejected at PreToolUse and stalls the walk. This belongs in the execution risk set, not left implicit — it is the single most likely place a mechanically-correct run dies mid-sequence.

3. **Sharpen — "exactly one small repository edit" is too strong.** Codex frames the whole run as one repo edit (the `.gitignore` allowlist). The `.gitignore` rule is indeed the only edit to a *pre-existing tracked file*, but the run deliberately produces new tracked content: `shared-promotion.ts` runs `git add -A` on the shared root, so the promoted pack itself becomes a tracked addition — that is the point of the leaf (`.claude/hooks/infrastructure/shared-promotion.ts`). The synthetic reference brief is a second decision: if it is saved under `.spec/` it stays ignored, and reproducibility then rests only on the recorded `client_brief_path`; if it is meant to be committed for reproducibility it is a second tracked addition outside the ignored tree. The plan should state which, rather than implying a single-edit footprint. This does not change the direction — it tightens the artifact accounting so verification (`git ls-files`) checks the right set.

No decision-blocking fork remains; the divergences are coverage and precision, both foldable into one execution brief at synthesis.

## Addendum Log

- Initial independent implementation position written against the synthesized `planning/plan.md` and the live execution surfaces (08s blueprint, 09s skill SKILL.md + run-spine + promote-deliverable subroutine, orchestrator Blueprint-mode runtime, `shared-promotion.ts`). Phase remains `I-draft` pending the peer position and one rebuttal round each.
- Rebuttal addendum written against Codex's independent implementation position. Convergent; reinforced the blocking handoff-schema enforcement as an execution risk and sharpened Codex's "one repository edit" framing into explicit artifact accounting. No decision-blocking fork. Phase remains `I-draft` pending Codex's rebuttal addendum.
