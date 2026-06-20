# Planning Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `04-deliverable-and-qa`
Issue root: `issues/open/strategy-7r-audit/04-deliverable-and-qa/10s-reference-audit/`

## User Intent Snapshot

Author one canonical R0–R7 reference 7R audit deliverable by running the blueprint end-to-end, and promote it to a tracked shared deliverable.

- **Requested change:** Produce the first 7R audit — a canonical reference deliverable covering R0–R7 — by running the live `seven-r-audit` blueprint through its skills against a recorded reference brief, then promote the result to `.spec/shared/deliverables/audit/7r-audit/<reference-slug>/`.
- **Outcome sought:** A complete, coherence-verified reference audit exists as the blueprint's deliverable, demonstrating the reusable pipeline AND serving as the canonical "both: reference + reusable" artifact the operator chose.
- **Why this matters now:** This is the deliverable the whole strategy layer was built to produce; it proves the libraries + blueprint + skills work end-to-end and gives downstream workspaces a shared reference.
- **Constraints and exclusions:** Use a synthetic-but-realistic reference brief unless the operator supplies a client; the audit consumes the libraries via the skills — it does not re-document the methodology. Respect the `.spec/` gitignore reality and apply only the narrow slug-scoped exception.
- **Decision trigger:** Complete when a coherence-verified R0–R7 reference audit exists at the workspace deliverable path and is promoted to a git-tracked shared deliverable.

## Observed Symptom

There is no 7R audit deliverable yet, and no proof the libraries + blueprint + skills produce one end-to-end. The deliverable model the operator chose ("both: reference + reusable") needs a first canonical instance.

## Expected Behavior

A canonical R0–R7 reference 7R audit lands at `.spec/workspaces/strategy/deliverables/audit/7r-audit/<reference-slug>/` (path fixed by the blueprint) and is promoted to `.spec/shared/deliverables/audit/7r-audit/<reference-slug>/` via the automatic `ownership: shared` mechanism, with the narrow `.gitignore` `!` exception already in place so the promoted pack is git-tracked. The audit spans the R0–R7 stage map (R0 intel substrate → R1 Reach → R2 Relevance → R3 Relatability → R4 Resonance → R5 Relationship → R6 Reliance → R7 Reality plus the synthesized report), each part produced by the blueprint's `test-audit-7r` scopes reading the `_shared/libraries` method.

## Scope Of The Leaf

Run + verify + promote the reference audit (sequential; runs after 09s). Every producing surface this leaf needs already exists and is merged (`state.yaml` shows 07s/08s/09s leaves at `D-merge`); the leaf's real work is *running* them correctly and getting the promotion + git-tracking mechanics right.

Named-surface inventory:
- A **synthetic-but-realistic reference brief**, saved at a stable path and passed as `client_brief_path`, decision-complete enough to clear every operator checkpoint.
- The orchestrated `seven-r-audit` blueprint walk via the orchestrator's Blueprint mode (handoff + canonical spawn lane) to produce the R0–R7 audit through `test-audit-7r` producer scopes and the two `test-verify` coverage checks.
- The deliverable at `.spec/workspaces/strategy/deliverables/audit/7r-audit/<reference-slug>/`.
- The narrow layered `.gitignore` `!` exception (designed in 08s) applied **before** `promote`.
- Promotion to `.spec/shared/deliverables/audit/7r-audit/<reference-slug>/`.

## Non-Goals

- Building the libraries/blueprint/skills (phases 01–03 own those).
- Re-documenting the methodology inside the audit (the audit APPLIES the method; the libraries ARE the method).
- A full live-client engagement (use a reference brief unless the operator supplies a client).
- The final cross-build QA (11s).
- Building a per-client re-promotion lane; single-fire name-level promotion is correct for this one reference run.

## Deliverables

- A complete R0–R7 reference 7R audit at the workspace deliverable path.
- The same audit promoted to `.spec/shared/deliverables/audit/7r-audit/<reference-slug>/`.
- The narrow `.gitignore` `!` exception applied so the shared deliverable is committed.
- The synthetic reference brief, saved at a stable path and recorded for reproducibility.

## Inputs Reviewed

- Parent seed `issues/open/7r-framework.md` (the deliverable acceptance criteria).
- The 08s `seven-r-audit` blueprint (phase list, deliverable path, promotion design, gitignore exception design).
- The 09s `test-audit-7r` skill + subroutines (the producers) and `test-verify` (the coverage graders).
- The 07s `_shared/libraries` 7R methodology (the method the skills apply).
- Promotion grounding: `.claude/hooks/infrastructure/shared-promotion.ts`; `.gitignore`; `.claude/skills/admin-activate-workspace/`, `.claude/skills/admin-select-blueprint/`.
- Run contract: `.claude/skills/test-audit-7r/subroutines/r0/record-intake.md`, `.claude/skills/test-audit-7r/libraries/run-spine.md`, `.claude/skills/test-audit-7r/subroutines/finalize/promote-deliverable.md`.

## Findings

- "Both: reference + reusable" (operator decision): the libraries/blueprint/skills are the reusable engine; this leaf produces the first canonical audit that proves and exemplifies them.
- **Vocabulary is load-bearing:** the runnable blueprint is `seven-r-audit` (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`); the deliverable root is the name segment `audit/7r-audit`. Select the blueprint by its name; verify outputs at the deliverable path.
- **The `.gitignore` exception is a pre-promote prerequisite, not a final cleanup.** The workspace deliverable path is gitignored, so `shared-promotion.ts` takes its `fs.renameSync` branch (not `git mv`) and then runs `git add -A` itself (`.claude/hooks/infrastructure/shared-promotion.ts` lines 324-339). `git add` silently skips a still-ignored shared path, so promotion can report success while tracking nothing. The narrow `!` exception must be present before `promote` runs.
- **The already-promoted short-circuit can bite this very run.** `promoteSharedDeliverableForHandoff` returns `alreadyPromoted` if `.spec/shared/deliverables/audit/7r-audit/` exists or a name-level `promoted-to.txt` marker is present (`.claude/hooks/infrastructure/shared-promotion.ts` lines 370-389). A prior aborted attempt at this leaf could make `promote` a silent no-op, so clean pre-run state is a first-run requirement.
- **The brief is a hard input contract.** `r0/record-intake` lists `client_brief_path` as required and HALTs `MISSING_INPUT` without it; the run spine forbids placeholders, invented evidence, and future-fill language, reserving `unknown - to gather in R0 intel` for genuine R0 gaps only (`.claude/skills/test-audit-7r/subroutines/r0/record-intake.md`, `.claude/skills/test-audit-7r/libraries/run-spine.md`). A thin brief does not fail loudly — it silently degrades the reference artifact into a field of `unknown` labels.
- **Promotion fires once per deliverable name, not per client.** `deriveSharedDeliverableRoots` slices `[category, name] = audit/7r-audit` and moves that whole directory. Correct and safe for this single reference run; future per-client shared references would need a skill-owned promotion pattern beyond this leaf.

## Judge Synthesis

Both consultants converged with no decision-blocking fork; the rebuttal rounds (including an operator-requested deeper round) closed every open point. The merged path is the union of both positions:

- **Execution lane (both agree):** drive the run through the orchestrator's existing Blueprint mode — workspace activation, handoff write, and skill spawn through the canonical spawn lane (`.claude/workflow/orchestrator.md`). This is the existing execution surface, not a new one; the deeper round explicitly cleared any "new implementation surface" reading.
- **Gitignore ordering (Claude's correction, Codex accepted):** choose the reference slug first, add the narrow layered `!` exception down to the slug path **before** `promote`, and use `git ls-files` only as verification that the precondition worked — not as the mechanism that fixes it.
- **Clean pre-run state (Claude's guard, Codex accepted):** check for an existing shared `audit/7r-audit/` directory and a stale workspace `promoted-to.txt` before the run; absence is a setup checklist item, not a future-run footnote.
- **Vocabulary (Codex's correction):** `seven-r-audit` selects the blueprint; `audit/7r-audit` is the deliverable name root.
- **Brief contract (Codex's point, Claude confirmed against the surfaces):** synthetic-but-realistic default, saved at a stable path, passed as `client_brief_path`, decision-complete enough to clear each checkpoint.
- **Bounded fallback (Codex's framing, Claude withdrew the flat rejection):** if the orchestrator/canonical-spawn machinery is blocked by setup outside this leaf, a manual handoff may invoke the same `test-audit-7r` scopes in blueprint order with the same `run_path`, `client_brief_path`, both `test-verify` gates, and manual approval — recorded as an execution deviation. The hard line: a fallback must run the real producers and must never hand-author a pack.
- **Acceptance (merged, with two refinements from the deeper round):** require `report.md`, non-placeholder R0–R7 producer outputs counted per scoped producer (not literally "8 files"), manual report approval, actual promotion confirmed by the `promoted-to.txt` forwarding marker (positive proof this run promoted, not just file presence), and a non-empty `git ls-files` result for the slug-scoped shared pack.

## Decision

Run the reference audit through the orchestrated `seven-r-audit` blueprint walk (Blueprint mode, canonical spawn lane) against a minimal, decision-complete synthetic reference brief saved and passed as `client_brief_path`. Fix the reference slug at setup time (it is load-bearing as both `client_slug` and the gitignore path segment), apply the narrow slug-scoped `.gitignore` `!` exception before `promote`, verify clean pre-run state, then let `finalize/promote-deliverable` declare `ownership: shared` and let `shared-promotion.ts` move and `git add` the pack atomically. Verify tracking with `git ls-files` and the `promoted-to.txt` marker. Hold the scope-faithful manual handoff only as a recorded fallback for blocked machinery, never as a path that hand-authors content.

## Detailed Checklist

### Workstream A — Setup
- [ ] Activate `strategy` workspace (`admin-activate-workspace`); confirm `.spec/workspaces/strategy/orchestrator/state.md` exists.
- [ ] Select `seven-r-audit` blueprint (`admin-select-blueprint`) — by blueprint name, not the deliverable root.
- [ ] Choose and record the reference slug (e.g. `reference-7r-audit`) **now** — it is both the `client_slug` and the gitignore path segment.
- [ ] Author + save a minimal, decision-complete synthetic reference brief at a stable path; record that path for reproducibility.
- [ ] Confirm clean pre-run state: no existing `.spec/shared/deliverables/audit/7r-audit/`, no stale `promoted-to.txt` under the workspace deliverable root.

### Workstream B — Produce the audit (canon order, via orchestrator Blueprint mode)
- [ ] Pass `client_slug`, `client_brief_path`, and `run_path` into intake; confirm `r0/record-intake` accepts them (no `MISSING_INPUT` HALT).
- [ ] R0 autonomous chain: `r0-intake-brief → r0-harvest → r0-recon → r0-sweep → r0-keywords → r0-substrate`.
- [ ] Checkpoint 1 — `r0-substrate-verify` (`test-verify`, substrate-coverage): approve R0 substrate commitment.
- [ ] Checkpoint 2 — `r1-reach`: approve R1 commitment.
- [ ] `r2-relevance-ia → r3-relatability → r4-resonance-manifesto`.
- [ ] Checkpoint 3 — `r4-resonance-identity`: approve R4 worldview commitment.
- [ ] `r5-relationship-nurture → r5-relationship-crm → r6-reliance → r7-reality-pr`.
- [ ] Checkpoint 4 — `r7-reality-audit`: approve R7 category commitment.
- [ ] `report-build` (fan-in) → `report-verify` (`test-verify`, report-coverage).
- [ ] Checkpoint 5 — `report-review` (`manual`, `actor: user`): commercial-close approval.
- [ ] Confirm `report.md` exists at `.spec/workspaces/strategy/deliverables/audit/7r-audit/<reference-slug>/`.

### Workstream C — Gitignore + promote (correct order)
- [ ] BEFORE `promote`: add the slug-scoped layered `.gitignore` `!` exception down to `.spec/shared/deliverables/audit/7r-audit/<reference-slug>/` (deploy-accounts idiom; not a blanket `audit/` allow).
- [ ] Run `promote` (`test-audit-7r` `finalize/promote-deliverable`); confirm the run log emits `Resolved handoff output ownership as shared` and `Promoted shared deliverable ...`.
- [ ] Confirm the pack moved to `.spec/shared/deliverables/audit/7r-audit/<reference-slug>/` and a `promoted-to.txt` forwarding marker exists at the workspace name level (positive proof this run promoted).

### Workstream D — Verification
- [ ] `git ls-files .spec/shared/deliverables/audit/7r-audit/<reference-slug>/` returns a non-empty file list (shared pack is tracked).
- [ ] Each scoped producer output exists (R4 manifesto + identity, R5 nurture + crm, R7 pr + audit, etc.) — count scoped producers, not literally eight files.
- [ ] Every producer file has real findings or explicitly labeled R0 gaps; no placeholder/invented content.
- [ ] Coherence: cross-references resolve; craft rules applied where applicable (17-section spine, `.foryou` footer, report-language, "7R Tamdoma Framework" branding — inherited 06p craft rule).
- [ ] The audit *applies* the method (does not re-document the libraries).

### Preservation constraints (must not regress)
- [ ] Do not modify the 07s libraries, 08s blueprint, or 09s skill/subroutines (fix upstream leaves if a gap surfaces).
- [ ] Keep the `.gitignore` exception narrow (slug-scoped); do not broaden to `!.spec/shared/deliverables/audit/`.
- [ ] Respect the `.spec/` gitignore reality everywhere else.
- [ ] If the orchestrator path is blocked, record any manual-handoff deviation as a bounded execution note; never hand-author a pack.

## Acceptance Criteria

- A complete R0–R7 reference 7R audit exists at `.spec/workspaces/strategy/deliverables/audit/7r-audit/<reference-slug>/`, produced by the blueprint's `test-audit-7r` scopes reading the `_shared/libraries` method.
- `report.md` exists at the run path; every scoped R0–R7 producer output exists with real findings or explicitly labeled gaps (no placeholders).
- Manual report approval (`report-review`) was captured before `promote`.
- The audit is promoted to `.spec/shared/deliverables/audit/7r-audit/<reference-slug>/`, confirmed by the `promoted-to.txt` forwarding marker AND a non-empty `git ls-files` result for the slug-scoped shared pack.
- The audit applies (does not re-document) the methodology and follows the craft rules where applicable.

## Done Means

A canonical, coherence-verified R0–R7 reference 7R audit exists as the blueprint's deliverable and is promoted to a git-tracked shared deliverable — proving the reusable strategy pipeline end-to-end.

## Grounding Anchors

- `.claude/hooks/infrastructure/shared-promotion.ts` (automatic promotion mechanism; `fs.renameSync` + `git add -A`; name-level derivation; already-promoted short-circuit)
- `.gitignore` (the `.spec/shared/deliverables/` tracking exception; deploy-accounts layered idiom)
- `.claude/skills/admin-activate-workspace/`, `.claude/skills/admin-select-blueprint/`
- `.claude/workspaces/strategy/blueprints/seven-r-audit.md` (blueprint phases, checkpoints, promotion granularity + gitignore exception notes)
- `.claude/skills/test-audit-7r/SKILL.md` (scope dispatch); `.claude/skills/test-audit-7r/subroutines/r0/record-intake.md`; `.claude/skills/test-audit-7r/libraries/run-spine.md`; `.claude/skills/test-audit-7r/subroutines/finalize/promote-deliverable.md`
- `.claude/workflow/orchestrator.md` (Blueprint mode: workspace activation, handoff write, canonical spawn lane)
- `.claude/skills/_shared/libraries/7r-methodology.md`, `7r-journey-canon.md` (the method the skills apply)
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` (deliverable + promotion analog)
- `issue-series-structure.md` — the structural reference this series materialization honors.

## Doc/Code Tensions

- **Reference vs live audit:** "both reference + reusable" means a synthetic reference instance proves the reusable pipeline. Resolved: synthetic brief unless operator supplies one.
- **Shared-deliverable tracking ordering:** gitignored by default; needs the `!` exception. Resolved: apply the slug-scoped exception BEFORE `promote`, not after. The workspace path is untracked, so `shared-promotion.ts` runs `fs.renameSync` + `git add -A`, which silently skips a still-ignored shared path; pre-staging the exception lets promotion's own `git add` track the pack atomically (`.claude/hooks/infrastructure/shared-promotion.ts` lines 324-339).
- **Already-promoted short-circuit:** returns `alreadyPromoted` if the shared `audit/7r-audit/` dir or a name-level `promoted-to.txt` marker exists (`.claude/hooks/infrastructure/shared-promotion.ts` lines 370-389). Resolved: clean pre-run state is a first-run setup check, not only a future-run caveat.
- **Blueprint name:** brief calls it the `7r-audit` blueprint; the live blueprint name/file is `seven-r-audit`. Resolved: `7r-audit` is the deliverable *name segment* in the path; `seven-r-audit` is the blueprint selected via `admin-select-blueprint`.
- **Deliverable path placeholder:** brief uses `<reference-slug>`; the blueprint and `finalize/promote-deliverable` use `<client-slug>`. Resolved: same slot; the reference run's `client_slug` IS the reference slug, fixed at setup time because it is also the gitignore path segment.
- **`client_brief_path` contract:** `r0/record-intake` requires it (HALTs `MISSING_INPUT`) and the run spine forbids placeholder/invented/future-fill content (`.claude/skills/test-audit-7r/subroutines/r0/record-intake.md` lines 13-15, 37; `run-spine.md` line 30). Resolved: the brief must be saved at a stable path and passed as `client_brief_path`; R0 `unknown` labels are the exception, not the rule.
- **"8 parts" framing:** brief frames the audit as 8 parts (R0 + R1–R7); the live blueprint runs finer-grained per-phase producers (R4 = manifesto + identity; R5 = nurture + crm; R7 = reality-pr + reality-audit) across the `test-audit-7r` phases plus report-build. Resolved: "8 parts" is the conceptual R0–R7 stage map; acceptance counts scoped producer outputs, not exactly eight files.
- **Shared-ownership template resolution:** `outputs_written[].path` uses `<client-slug>` placeholders, but `substituteTemplateSegments` only substitutes `[bracket]` keys, so resolution returns `shared` via the single-owned-entry fallback (`.claude/hooks/infrastructure/shared-promotion.ts` lines 70-76, 116-118). Works today but is load-bearing on "exactly one owned entry." Resolved: verify the handoff log line reads `Resolved handoff output ownership as shared`.
- None other observed during the planning grounding pass.

## Addendum Log

- Materialized from parent seed `issues/open/7r-framework.md` after the planning grill chose deliverable = per-run R0–R7 audit + "both reference + reusable" + promote-to-shared. This leaf produces the first canonical reference audit.
- Planning synthesis written from both independent positions plus both rebuttal addendums and the operator-requested deeper round. No decision-blocking fork remained; merged the blueprint-first execution lane, pre-promote gitignore ordering, clean-pre-run-state guard, `seven-r-audit`/`audit/7r-audit` vocabulary, saved `client_brief_path` contract, single-fire name-level promotion, bounded scope-faithful fallback, and the refined acceptance set (`promoted-to.txt` marker + scoped-producer count + `git ls-files`). Phase remains `P-synth` pending operator approval to advance to implementation planning.
