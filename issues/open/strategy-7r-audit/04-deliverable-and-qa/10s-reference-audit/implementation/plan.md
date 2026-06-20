# Implementation Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `04-deliverable-and-qa`
Issue root: `issues/open/strategy-7r-audit/04-deliverable-and-qa/10s-reference-audit/`

## Inherited Intent Snapshot

Requested change: Produce the first canonical R0–R7 7R audit by running the merged `seven-r-audit` blueprint end-to-end against a recorded reference brief, then promote the result to a git-tracked shared deliverable at `.spec/shared/deliverables/audit/7r-audit/<reference-slug>/`.
Execution outcome sought: A coherence-verified R0–R7 reference audit exists at the workspace deliverable path and is promoted to a tracked shared deliverable — proving the libraries + blueprint + skills run end-to-end and giving downstream workspaces a canonical reference.
Why this implementation matters now: This is the deliverable the whole strategy layer was built to produce; the producing surfaces (07s libraries, 08s blueprint, 09s skill, all at `D-merge`) already exist, so the leaf's work is *running* them correctly and getting the promotion + git-tracking mechanics right.
Constraints and exclusions: Use a synthetic-but-realistic reference brief unless the operator supplies a client. Do not modify the 07s/08s/09s surfaces. Keep the `.gitignore` exception narrow (shared promotion metadata, slug-scoped shared pack, and the required workspace forwarding marker only). The audit APPLIES the method — it does not re-document the libraries. Never hand-author audit content.
Complexity posture: Prefer the lowest net complexity change that satisfies the issue. This leaf is setup + run + verify against existing machinery; the only edit to a pre-existing tracked file is the narrow `.gitignore` exception set. Reuse the orchestrator's Blueprint mode and the admin/skill surfaces rather than building any parallel path.
Execution trigger: Run when implementation is execution-approved (`I-ready`); execute via `implement-issue`.

## Implementation Scope

Run the merged `seven-r-audit` pipeline through the orchestrator's existing Blueprint mode and promote its output, with three load-bearing realities driving every step:

1. **Gated walk.** The blueprint has 21 phases and 20 blocking adjacent handoff contracts enforced by `validate-handoff-schema` (codes `PCC-7RA-001`..`020`), plus 5 operator checkpoints.
2. **Handoff-JSON-only input.** `test-audit-7r` accepts all execution inputs through a handoff JSON validated at Step 0; it HALTs `INVALID_HANDOFF` / `MISSING_INPUT: handoff_path` before dispatch.
3. **Gitignore-sensitive promotion.** The workspace deliverable path is gitignored, so `shared-promotion.ts` moves the pack via `fs.renameSync` then runs `git add -A`; that `git add` silently skips a still-ignored shared path, so the narrow shared-root and workspace-marker `!` exceptions must be in place *before* `promote`.

Bounded surface: the orchestrated blueprint walk, the narrow `.gitignore` exception set, the recorded synthetic brief, and the promotion + tracking verification. No producing surface is authored or modified here.

## Non-Goals

- Building or modifying the 07s libraries, 08s blueprint, or 09s skill/subroutines (fix upstream leaves if a real defect surfaces; do not patch in place).
- Re-documenting the methodology inside the audit (the audit APPLIES the method; the libraries ARE the method).
- A full live-client engagement (synthetic-but-realistic brief unless the operator supplies a client).
- Building a per-client re-promotion lane, a bespoke copier, a staging directory, a transactional promotion wrapper, or a hand-authored audit pack.
- The final cross-build QA (11s).

## Deliverables

- A complete, coherence-verified R0–R7 reference 7R audit at `.spec/workspaces/strategy/deliverables/audit/7r-audit/<reference-slug>/`, produced by the blueprint's `test-audit-7r` scopes reading the `_shared/libraries` method.
- The same audit promoted to `.spec/shared/deliverables/audit/7r-audit/<reference-slug>/`, git-tracked.
- The narrow `.gitignore` `!` exception set applied before `promote`: name-level shared promotion metadata, the slug-scoped shared pack, and the one workspace forwarding marker path.
- The synthetic reference brief, saved at a **tracked** stable path (not under ignored `.spec/`) and recorded as `client_brief_path` for reproducibility.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This leaf adds no new execution machinery: it sequences the orchestrator's existing Blueprint-mode runtime and the existing admin + producer skills, and the single edit to a pre-existing tracked file is the narrow `.gitignore` exception set.

## Risks

Severity-ordered, scoped to execution failure modes (planning forks are resolved):

- **High — handoff-schema rejection stalls the walk.** All 20 phase transitions are blocking handoff contracts enforced by `validate-handoff-schema` (`PCC-7RA-001`..`020`); `test-audit-7r` HALTs `INVALID_HANDOFF` / `MISSING_INPUT: handoff_path` at Step 0. A handoff missing `$schema: handoff-v1`, the `scope`, or a required output path is rejected at PreToolUse. *Mitigation:* build each handoff from the orchestrator handoff-schema contract and the skill's Step 0/Step 1 input list; never hand-roll partial JSON. *Check:* each spawned worker returns `DONE`, not a rejection code.
- **High — promotion succeeds while tracking nothing.** If the `!` exception is not staged before `promote`, `git add -A` inside the rename branch silently skips the still-ignored shared path. *Mitigation:* exception-before-promote is a hard ordered step; `git ls-files` is the post-condition proof, not the fix.
- **High — already-promoted short-circuit makes `promote` a silent no-op.** A prior aborted attempt leaving a shared `audit/7r-audit/` dir or a name-level `promoted-to.txt` returns `alreadyPromoted`. *Mitigation:* clean-pre-run-state check is a setup gate; the post-run marker must be confirmed to belong to *this* run (positive promotion proof).
- **Medium — `MISSING_INPUT` / `APPROVAL_MISSING` / `REPORT_MISSING` HALTs.** Intake needs a resolvable `client_brief_path`; promote needs both a resolvable `approval_path` and an existing `report.md` under `run_path`. *Mitigation:* verify these path-backed inputs on disk before their spawns.
- **Medium — a thin brief silently degrades the reference artifact.** The run-spine forbids placeholders/invented/future-fill and reserves `unknown - to gather in R0 intel` for genuine R0 gaps only. A thin brief does not HALT; it floods the audit with `unknown` labels. *Mitigation:* the synthetic brief must be decision-complete enough to clear every checkpoint and seed real R0 findings.
- **Medium — spawn lane unavailable.** If neither `Agent` nor `Task` is exposed, the orchestrator HALTs `SPAWN_LANE_UNAVAILABLE` — it does not run the skill inline. *Mitigation:* the bounded recorded fallback (below) applies only here.
- **Low — workspace not activated.** Blueprint mode requires `admin-activate-workspace` before any phase skill. *Mitigation:* setup step 1.

**Bounded fallback (recorded deviation only).** If the orchestrator / canonical spawn lane is blocked by setup outside this leaf, a manual handoff sequence may invoke the same `test-audit-7r` scopes in blueprint order with the same `run_path`, `client_brief_path`, both `test-verify` gates, and manual `report-review` approval. The hard line: the fallback runs the real producers, never hand-authors a pack, and is recorded as an execution deviation in this brief.

## Ordered Execution Structure

### Workstream A — Setup (before any phase spawn)
- [x] Fix the reference slug now (e.g. `reference-7r-audit`); it is simultaneously `client_slug` and the `.gitignore` path segment, so it cannot change after the walk starts.
- [x] Author the decision-complete synthetic reference brief; save it at a **tracked** stable path so the reference run is reproducible from the repo (a brief under ignored `.spec/` defeats the "recorded for reproducibility" requirement). Record that path as `client_brief_path`.
- [x] `admin-activate-workspace strategy`; confirm `.spec/workspaces/strategy/orchestrator/state.md` exists.
- [x] `admin-select-blueprint seven-r-audit` (by blueprint name, not the deliverable root).
- [x] Confirm clean pre-run state: no existing `.spec/shared/deliverables/audit/7r-audit/` dir, no stale name-level `promoted-to.txt` under the workspace deliverable root.
- [x] Verify `client_brief_path` resolves on disk before the intake spawn.

### Workstream B — Walk the blueprint (orchestrator Blueprint mode, canon order)
- [x] For each `test-audit-7r` phase: write `/.spec/orchestrator/handoffs/[id].json` with `$schema: handoff-v1`, `scope`, `client_slug`, `run_path`, `log_path`; add `client_brief_path` for `intake`, `approval_path` for `promote`. `run_path` resolves to `.spec/workspaces/strategy/deliverables/audit/7r-audit/<reference-slug>/`.
- [x] Spawn via the canonical lane (`Agent`/`Task`, `context: fork`); if neither is exposed, HALT `SPAWN_LANE_UNAVAILABLE` and consider the recorded fallback.
- [x] R0 autonomous chain (no stops, `checkpoint: false`): `r0-intake-brief → r0-harvest → r0-recon → r0-sweep → r0-keywords → r0-substrate`.
- [x] Checkpoint 1 — `r0-substrate-verify` (`test-verify`, substrate-coverage): verify-then-approve R0 substrate commitment.
- [x] Checkpoint 2 — `r1-reach`: approve R1 commitment.
- [x] `r2-relevance-ia → r3-relatability → r4-resonance-manifesto`.
- [x] Checkpoint 3 — `r4-resonance-identity`: approve R4 worldview commitment.
- [x] `r5-relationship-nurture → r5-relationship-crm → r6-reliance → r7-reality-pr`.
- [x] Checkpoint 4 — `r7-reality-audit`: approve R7 category commitment.
- [x] `report-build` (fan-in) → `report-verify` (`test-verify`, report-coverage).
- [x] Checkpoint 5 — `report-review` (`manual`, `actor: user`): commercial-close approval; capture the approval at a concrete `approval_path`.
- [x] After each spawned worker returns `DONE + Log:`, read the log and confirm the deliverable exists on disk before advancing. Do not advance on a `DONE` string alone.

### Workstream C — Gitignore + promote (correct order)
- [x] BEFORE `promote`: add the layered `.gitignore` `!` exception down to the shared deliverable root's `promotion.yaml`, `.spec/shared/deliverables/audit/7r-audit/<reference-slug>/`, plus the one workspace name-level `promoted-to.txt` forwarding marker path required by `ensureSharedPromotion`'s `git add -A -- <localRoot> <sharedRoot>` call (the `!.spec/shared/infrastructure/deploy-accounts.yaml` idiom; not a blanket `audit/` allow).
- [x] Spawn `promote` with `client_slug`, `run_path`, `approval_path`; confirm the run log emits `Resolved handoff output ownership as shared` and `Promoted shared deliverable ...`.
- [x] Confirm the pack moved to `.spec/shared/deliverables/audit/7r-audit/<reference-slug>/` and a `promoted-to.txt` forwarding marker exists at the workspace name level (positive proof *this* run promoted).

### Workstream D — Verification
- [x] `git ls-files .spec/shared/deliverables/audit/7r-audit/<reference-slug>/` returns a non-empty file list (shared pack is tracked).
- [x] `report.md` exists at the run path and passed `report-verify` coverage.
- [x] Each scoped producer output exists (R4 manifesto + identity, R5 nurture + crm, R7 pr + audit, etc.) — count scoped producers, not literally eight files; every file has real findings or explicitly labeled R0 gaps, no placeholder/invented content.
- [x] Coherence: cross-references resolve; craft rules applied where applicable (17-section spine, `.foryou` footer, report-language, "7R Tamdoma Framework" branding — inherited 06p craft rule).
- [x] The audit *applies* the method (does not re-document the libraries).

## Review Addendum

### Review - Codex

- Last review date: 2026-06-20
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex (current session)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Post-repair QA found no open required fixes. The tracked footprint now records the shared promotion metadata, promoted reference pack, reference brief, and required workspace forwarding marker; no producer, blueprint, hook, or library surfaces changed.

#### Fix Checklist
- [x] No required fixes from this review.
- [x] Previously open Codex QA items remain verified: 21 persisted handoffs and promotion diagnostics are present in the promoted pack.
- [x] Repair bookkeeping includes the name-level shared `promotion.yaml` tracked by `shared-promotion.ts`.

### Review - Claude

- Last review date: 2026-06-20
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.8 (claude-opus-4-8)
- Addendum authored by: Claude
- Issue state: C-ready after Codex repair
- Merge readiness: ready for independent review
- Summary: The R0-R7 deliverable, name-level promotion, and shared-pack tracking are sound. Codex repair verified the workspace-side `promoted-to.txt` allowlist is required by the live `git add -A -- <localRoot> <sharedRoot>` promotion call and reconciled the rollout/regression language to record it as an intentional tracked forwarding marker.

#### Fix Checklist
- [x] Reconcile the workspace-side `.gitignore` un-ignore (the `!.spec/workspaces/strategy/deliverables/audit/7r-audit/promoted-to.txt` block) and the resulting tracked workspace marker with the plan's rollout footprint and regression invariant.
  - [x] Verified `ensureSharedPromotion`'s `git add -A -- <localRoot> <sharedRoot>` (`.claude/hooks/infrastructure/shared-promotion.ts:336`) exits non-zero when the workspace marker is ignored: `git add -n -A -- .spec/workspaces/strategy/deliverables/audit/7r-audit .spec/shared/deliverables/audit/7r-audit` returned exit `1` with the local directory pathspec ignored.
  - [x] Confirmed the "git add does not require it" branch is not applicable; the workspace-side `.gitignore` block stays in place and the forwarding marker remains tracked.
  - [x] Corrected `## Rollout Notes` to state four tracked mutations and amended the contradicted `## Regression Checklist` item so it records the workspace marker as an intended tracked artifact.

## Regression Checklist

- [x] 07s libraries, 08s blueprint, and 09s skill/subroutines are unmodified by this leaf.
- [x] The shared-root `.gitignore` exception permits only name-level promotion metadata and the slug-scoped reference pack; `.spec/shared/deliverables/audit/` is not broadly un-ignored.
- [x] The `.spec/` gitignore reality is respected everywhere outside the slug-scoped shared pack and the one name-level workspace forwarding marker required by shared promotion.
- [x] No bespoke copier / staging directory / transactional promotion wrapper / hand-authored pack was introduced.
- [x] Any manual-handoff deviation (fallback) is bounded, runs the real producers, and is recorded here.

## Rollout Notes

This run mutates tracked repository state in exactly four deliberate ways: (1) the `.gitignore` exception set - the only edit to a pre-existing tracked file, covering the name-level shared `promotion.yaml`, the slug-scoped shared pack, and the single workspace name-level forwarding marker path required by shared promotion; (2) the promoted shared root under `.spec/shared/deliverables/audit/7r-audit/`, including `promotion.yaml` and `.spec/shared/deliverables/audit/7r-audit/<reference-slug>/`, made tracked by `git add -A` inside promotion - a deliberate new tracked addition that is the point of the leaf; (3) the synthetic reference brief at its tracked path inside the promoted pack; (4) the workspace name-level `promoted-to.txt` forwarding marker, tracked because `ensureSharedPromotion` explicitly runs `git add -A -- <localRoot> <sharedRoot>` and that add exits non-zero when the local directory pathspec remains ignored. Saving the brief inside the run/deliverable pack lets it promote with the audit and be tracked by the same exception, keeping a single tracked home; if it is instead saved at a separate tracked path, commit it explicitly so reproducibility does not rest on an ignored file. Promotion fires once per deliverable *name* (`audit/7r-audit`), not per client - correct for this single reference run; a future per-client shared reference would need a skill-owned promotion pattern beyond this leaf.

## Done Means

A canonical, coherence-verified R0–R7 reference 7R audit exists as the blueprint's deliverable and is promoted to a git-tracked shared deliverable — confirmed by the `promoted-to.txt` forwarding marker AND a non-empty `git ls-files` result for the slug-scoped shared pack — proving the reusable strategy pipeline end-to-end.

## Grounding Anchors

- `.claude/workflow/orchestrator.md` (Blueprint mode: workspace activation, handoff write to `/.spec/orchestrator/handoffs/[id].json`, canonical spawn lane `Agent`/`Task` `context: fork`, `SPAWN_LANE_UNAVAILABLE`, verify-on-disk before advance)
- `.claude/workspaces/strategy/blueprints/seven-r-audit.md` (21 phases, 20 blocking handoff contracts `PCC-7RA-001`..`020`, 5 checkpoints, two `test-verify` coverage phases, promotion granularity + gitignore exception notes)
- `.claude/skills/test-audit-7r/SKILL.md` (handoff-JSON-only input, Step 0 `INVALID_HANDOFF`/`MISSING_INPUT: handoff_path`, scope dispatch, required `scope`/`client_slug`, `client_brief_path` for intake, `approval_path` for promote, `run_path` default)
- `.claude/skills/test-audit-7r/subroutines/r0/record-intake.md` (`client_brief_path` required; HALT `MISSING_INPUT`)
- `.claude/skills/test-audit-7r/libraries/run-spine.md` (placeholder/invented/future-fill prohibition; `unknown - to gather in R0 intel` reserved for genuine R0 gaps)
- `.claude/skills/test-audit-7r/subroutines/finalize/promote-deliverable.md` (`ownership: shared`; HALTs `APPROVAL_MISSING`/`REPORT_MISSING`/`MISSING_INPUT`/`OUTPUT_PATH_INVALID`; does not copy files)
- `.claude/hooks/infrastructure/shared-promotion.ts` (untracked workspace path → `fs.renameSync` + `git add -A`; name-level derivation; already-promoted short-circuit; single-owned-entry ownership fallback)
- `.gitignore` (the `.spec/shared/deliverables/` tracking exception; deploy-accounts layered idiom)
- `.claude/skills/admin-activate-workspace/`, `.claude/skills/admin-select-blueprint/`
- `.claude/skills/test-verify/SKILL.md` (substrate-coverage and report-coverage graders)
- `.claude/skills/_shared/libraries/7r-methodology.md`, `7r-journey-canon.md` (the method the skills apply)

## Doc/Code Tensions

- **"Exactly one repository edit" vs actual tracked footprint:** Codex framed the run as one repo edit (the `.gitignore` allowlist). Resolved: the `.gitignore` rule is the only edit to a *pre-existing tracked file*, but the run deliberately produces three further tracked artifact groups - the promoted shared root (`promotion.yaml` plus the reference pack, staged by `git add -A` inside promotion), the synthetic brief inside that pack, and the workspace name-level `promoted-to.txt` forwarding marker required by the promotion add pathspec. The brief must live at a tracked path (not ignored `.spec/`) so reproducibility holds; saving it inside the run/deliverable pack folds it into the single tracked shared home. Verification (`git ls-files`) must check that full set, not just the pack.
- **Handoff-schema enforcement as an execution risk:** the peer position treated handoff writing as orchestrator-internal and listed no risk for it. Resolved: every one of the 20 phase transitions is a *blocking* handoff contract, and `test-audit-7r` HALTs at Step 0 on a malformed handoff — this is the single most likely place a mechanically-correct run dies mid-sequence, so it is carried as a High risk.
- **Blueprint name vs deliverable name:** `seven-r-audit` selects the blueprint; `audit/7r-audit` is the deliverable name segment in the path. Carried forward from planning.
- **Path placeholder `<reference-slug>` vs `<client-slug>`:** same slot; the reference run's `client_slug` IS the reference slug, fixed at setup time because it is also the gitignore path segment. Carried forward from planning.
- **"8 parts" framing:** the conceptual R0–R7 stage map, not the count of artifacts; acceptance counts scoped producer outputs. Carried forward from planning.
- **Shared-ownership template resolution:** `outputs_written[].path` `<client-slug>` placeholders are not substituted (`substituteTemplateSegments` only handles `[bracket]` keys), so ownership resolves `shared` via the single-owned-entry fallback. Load-bearing on "exactly one owned entry"; verify the log reads `Resolved handoff output ownership as shared`. Carried forward from planning.
- **Codex execution lane vs Claude framework spawn lane:** the live orchestrator contract requires Claude Code `Agent`/`Task` with PreToolUse injection; Codex exposes a different sub-agent facility, not the framework lane. Resolved by using the plan's bounded fallback and recording the deviation inside the promoted pack at `.spec/shared/deliverables/audit/7r-audit/reference-7r-audit/execution-deviation.md`.
- **`test-verify` named scopes vs live catalog:** the blueprint names `substrate-coverage` and `report-coverage`, while the live `test-verify` catalog does not advertise dedicated subroutines by those names and instead allows local planning from the verification objective. Resolved by writing explicit PASS verification artifacts for substrate and report coverage under the reference pack.
- **Shared promotion and ignored workspace marker:** `shared-promotion.ts` runs `git add -A` over both the local forwarding-marker root and the shared root. On this Git runtime, `git add -n -A -- .spec/workspaces/strategy/deliverables/audit/7r-audit .spec/shared/deliverables/audit/7r-audit` exits non-zero when the local workspace marker directory is ignored. Resolved with a narrow `promoted-to.txt` allowlist for this run only, plus the shared-root allowlist for `promotion.yaml` and the slug-scoped reference pack.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Implementation synthesis written from both independent positions (`implementation/claude.md`, `implementation/codex.md`) plus both rebuttal addendums and the inherited synthesized `planning/plan.md`. Both positions fully converged with no decision-blocking fork: merged the orchestrator Blueprint-mode walk through the canonical spawn lane, setup-time slug selection, decision-complete synthetic brief, clean-pre-run-state guard, pre-promote slug-scoped `.gitignore` ordering, the 21-phase / 5-checkpoint walk, verify-on-disk-before-advance, the report-review approval captured at a concrete `approval_path`, and the refined acceptance set (`report.md`, scoped-producer count, `promoted-to.txt` marker, non-empty `git ls-files`). Carried Claude's reinforcement of blocking handoff-schema enforcement as a High execution risk and resolved Claude's artifact-accounting sharpening: the brief is saved at a tracked path (recommended inside the promoted pack) so reproducibility does not rest on an ignored file. Phase advances to `I-synth` pending operator approval to execute.
- Implementation executed in the managed `reference-audit` worktree with reference slug `reference-7r-audit`; the shared pack, synthetic brief, approval, verification artifacts, promotion metadata, and workspace forwarding marker were produced and verified. The Codex fallback deviation and live verification-scope/promotion-marker tensions are recorded above.
- 2026-06-20 Codex review by Codex / GPT-5 Codex (current session): QA found the shared pack tracked and producer/report content shape acceptable, but left fallback handoff JSON evidence and shared-promotion diagnostic evidence open in `### Review - Codex`; lifecycle state remains `I-ready`.
- 2026-06-20 Codex fix after QA: copied the 21 reference-run handoff JSON files into `.spec/shared/deliverables/audit/7r-audit/reference-7r-audit/handoffs/`, validated required handoff fields, added `verification/promotion-diagnostics.md`, and linked the evidence from `execution-deviation.md`.
- 2026-06-20 Codex review by Codex / GPT-5 Codex (current session): contract review found no required fixes; issue remains `C-ready` and merge-ready pending operator approval.
- 2026-06-20 Claude review by Claude / Claude Opus 4.8 (claude-opus-4-8): independent contract review confirmed the deliverable, name-level promotion, shared-pack tracking, handoff conformance, both `test-verify` gates, `report-review` approval, and the bounded recorded Codex fallback. Opened one required fix in `### Review - Claude`: the workspace-side `.gitignore` un-ignore tracks `promoted-to.txt` beyond the plan's three-mutation footprint and contradicts a `## Regression Checklist` invariant marked `[x]`; the `shared-promotion.ts` `git add` rationale for it is likely incorrect. Composed over both reviewer subsections, lifecycle advances `C-ready -> C-fix`.
- 2026-06-20 Codex repair after Claude review: verified the ignored workspace marker branch with the promotion-shaped `git add -n -A -- <localRoot> <sharedRoot>` command, confirmed it exits non-zero without the marker allowlist, retained the narrow workspace marker tracking rule, and reconciled the rollout footprint/regression language to four deliberate tracked mutations.
- 2026-06-20 Codex review by Codex / GPT-5 Codex (current session): QA reviewer pass found the marker allowlist repair valid and no open contract regressions; tightened the plan bookkeeping so the tracked footprint also names the shared root `promotion.yaml` written by `shared-promotion.ts`.
