# Planning Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `04-deliverable-and-qa`
Issue root: `issues/open/strategy-7r-audit/04-deliverable-and-qa/11s-integration-qa/`

## User Intent Snapshot

Final cross-build QA: prove the whole strategy layer is coherent, machinery-clean, and framework-valid end to end.

- **Requested change:** Run `framework:verify` green across the new blueprint + skills + subroutines, re-run the machinery-exclusion/boundary audit over the landed libraries, smoke the workspace activation + blueprint walk + shared-deliverable promotion, and record the 5-agent leftover-sweep findings as a verification record.
- **Outcome sought:** One pass that confirms: the methodology pack coheres and leaked no machinery; the workspace/blueprint/skills are framework-valid and runnable; the reference audit promoted correctly; and nothing the planning-time sweep flagged was left unaddressed.
- **Why this matters now:** Phases 01–04 built many disjoint pieces; only a final integration pass guarantees they form one working, contract-clean system.
- **Constraints and exclusions:** Verification only — no new methodology, no new machinery; fix-forward by routing defects back to the owning leaf, do not patch around them here.
- **Decision trigger:** Complete when `framework:verify` is green, the boundary audit is clean, the activation/promotion smoke passes, and the sweep-findings record shows zero unaddressed gaps.

## Observed Symptom

Independently built pieces (six libraries, an index, a workspace, a blueprint, skills/subroutines, a reference audit) risk contract drift, leaked machinery, dangling skill/subroutine references, broken Phase Contracts, or an un-promoted deliverable. Nothing yet verifies the whole build as one system.

## Expected Behavior

A single integration-QA pass confirms: `framework:verify` green (blueprint Phase Contracts validate; skill-shape scan clean; subroutine bijection); the libraries contain zero excluded machinery; the workspace activates and the blueprint walks; the reference audit promotes to a tracked shared deliverable; and every 5-agent leftover-sweep finding is either folded into a library/plan or explicitly waived.

## Scope Of The Leaf

End-to-end verification of the whole series build (sequential; final phase; runs after 10s).

Named-surface inventory:
- **`framework:verify`** — `bun run framework:verify` across the new blueprint (contracts-verify: discovery, Phase Contracts, frontmatter) and skills (skill-shape scan: 500-line cap, catalog bijection, id shape, plural field, leaf-static).
- **Boundary/coherence audit** — re-walk the 07s exclusion audit over the final `_shared/libraries` set; confirm cross-references resolve and macro↔micro / substrate→7R feed are stated.
- **Activation + walk smoke** — activate `strategy`, select `7r-audit`, confirm the orchestrator can walk the phases (handoff-schema validates; checkpoints gate).
- **Promotion smoke** — confirm the reference audit (10s) is at the shared path and tracked.
- **Leftover-sweep record** — the planning-time 5-agent sweep findings, each marked folded/waived, retained as a verification artifact.

## Non-Goals

- Authoring new methodology, libraries, blueprint, skills, or deliverables (fix-forward to the owning leaf instead).
- Live-client audits (10s handled the reference instance).
- Re-running the extraction (phases 01–02 own it).

## Deliverables

- A `framework:verify` green run record.
- A boundary/coherence audit record (zero machinery; cross-references resolve).
- An activation + blueprint-walk + promotion smoke record.
- A leftover-sweep findings record (each finding: folded-into-<leaf/library> or waived-with-reason).

## Inputs Reviewed

- Parent seed `issues/open/7r-framework.md` (the full acceptance criteria + out-of-scope list).
- All upstream leaf outputs (01p–10s).
- The planning-time 5-agent leftover-sweep findings (run during series materialization).
- Verification grounding: `.claude/workflow/orchestrator/verification.md`; `.claude/workflow/scripts/contracts-verify.ts`; the skill-shape scanner; `package.json` `framework:verify` wiring.

## Findings

- `framework:verify` is the framework's single source of structural truth: it scans blueprint Phase Contracts and skill-shape; a green run is the strongest end-to-end gate available.
- The 07s exclusion audit must be re-run on the FINAL libraries (post-machinery-build), because 09s skills bind to them and could surface a leak the first audit missed.
- The leftover-sweep (run at planning time per the operator's "spawn 5 subagents now") produces findings that must be tracked to closure here — this leaf is their durable home.
- Fix-forward discipline: defects route back to the owning leaf (a library leak → 06p/07s; a broken contract → 08s; a skill-shape failure → 09s; a promotion gap → 10s), not patched locally.

## Recommended Direction

Run `framework:verify`; re-run the boundary/coherence audit on the final libraries; smoke workspace activation + blueprint walk + promotion; reconcile every leftover-sweep finding to folded/waived. Route any defect back to its owning leaf and re-verify, rather than patching here.

## Decision Framing

- **Fix-forward vs local patch:** route defects to the owning leaf. Settled.
- **Sweep-findings home:** this leaf is the durable record of the planning-time sweep's closure. Settled.
- Inherited operator-locked decisions: verification only; framework:verify is the gate.

## Detailed Checklist

### Workstream A — framework:verify
- [ ] `bun run framework:verify` green: blueprint discovered, Phase Contracts validate, frontmatter valid.
- [ ] Skill-shape scan clean for every new skill (≤500 lines, catalog↔disk bijection, id shape, plural field, no singular residue, leaf-static).

### Workstream B — Boundary/coherence audit
- [ ] Re-run the exclusion audit over the FINAL `_shared/libraries` set (zero machinery vs the seed out-of-scope list).
- [ ] Confirm cross-references resolve and macro↔micro / substrate→7R feed are stated.

### Workstream C — Activation + promotion smoke
- [ ] Activate `strategy`; select `7r-audit`; confirm the phases walk (handoff-schema validates; checkpoints gate).
- [ ] Confirm the reference audit is at `.spec/shared/deliverables/...` and tracked.

### Workstream D — Leftover-sweep closure
- [ ] For each 5-agent sweep finding: mark folded-into-<leaf/library> or waived-with-reason.
- [ ] Confirm zero unaddressed sweep findings remain.

### Workstream E — Sign-off
- [ ] Confirm a different framework could build/run the 7R audit from the pack + workspace alone.
- [ ] Record the final integration-QA result.

## Acceptance Criteria

- `bun run framework:verify` is green (blueprint Phase Contracts + skill-shape).
- The boundary audit finds zero excluded machinery in the final libraries; cross-references resolve; macro↔micro and substrate→7R feed are stated.
- Workspace activation + blueprint walk + shared-deliverable promotion smoke pass.
- Every 5-agent leftover-sweep finding is folded or explicitly waived; zero unaddressed.

## Constraints And Exclusions

- Verification only — no new methodology/machinery.
- Fix-forward: route defects to the owning leaf; do not patch around them here.
- Do not re-run the extraction or re-author the deliverable.

## Done Means

The whole strategy layer is proven coherent, machinery-clean, framework-valid, and runnable end-to-end; the reference audit is a tracked shared deliverable; and the leftover-sweep is closed.

## Grounding Anchors

- `.claude/workflow/orchestrator/verification.md`
- `.claude/workflow/scripts/contracts-verify.ts`
- `package.json` (`framework:verify` wiring) and the skill-shape scanner
- All upstream leaf outputs (the libraries, workspace, blueprint, skills, reference audit)
- The planning-time 5-agent leftover-sweep findings
- `issue-series-structure.md` — the structural reference this series materialization honors.

## Doc/Code Tensions

- **Final-libraries re-audit:** the 07s exclusion audit must be re-run post-machinery-build (skills could surface a missed leak). Resolved: re-run here on the final set.
- **Sweep findings closure:** the planning-time sweep needs a durable closure home. Resolved: this leaf owns it.
- None other observed during the planning grounding pass.

## Addendum Log

- Materialized from parent seed `issues/open/7r-framework.md` after the planning grill; this leaf is the final integration-QA gate and the durable home for the operator-requested 5-agent leftover-sweep closure.
- Planning-time 5-agent leftover sweep CLOSED (run during materialization, against the `7r-extract` source). Findings folded into the owning leaf `plan.md` addenda + checklists; none waived. Tally (must-fold / nice-to-have) — 01p: 0 / 3; 02p: 2 / 3; 03p: 3 / 1; 04p: 2 / 9; 05p: 9 / 8 (incl. two previously-unlisted sources, `design-create-design-system` + `dev-build-report`); 06p: 2 / 5. Two cross-leaf seams routed to 07s (05p/06p report-build; 02p/04p OCEAN). QA Workstream D verifies each folded item survived extraction; zero unaddressed sweep findings remain at planning time.
