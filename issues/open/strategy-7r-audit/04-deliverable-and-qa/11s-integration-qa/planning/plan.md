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

- **`framework:verify` is the whole-framework chain, not just "Phase Contracts + skill-shape."** The wired command (`package.json`) runs `hooks:verify` (typecheck + selftests + parity + library/mojibake scans), `contracts:verify`, `docs:audit-drift`, `docs:classify-merge`, `lifecycle.ts --self-test`, `skills:scan`, `sections:scan`, the validator suites, and env-touching fixture suites. A green run is the strongest end-to-end gate precisely because it is whole-framework — but the strategy build can be blocked by a failure it did not author, so the run must be read for its failure surface, not just its exit code.
- **Most likely red link is `docs:audit-drift`**, if the new `test-audit-7r` skill and the new `_shared/libraries` entries were never registered in the reference index (`.claude/docs/reference-index.md`). Treat that as the first hypothesis on a red gate.
- **The 07s exclusion audit must be re-run on the FINAL libraries** (post-machinery-build): 09s skills bind to them and could surface a leak the first audit missed. The check is machinery-leak in the `_shared/libraries` set ONLY — `test-audit-7r` and its subroutines are *allowed* to contain handoff loading, dispatch, logging, and runtime validation because they are machinery (`.claude/skills/test-audit-7r/SKILL.md`). Flagging the skill surfaces would be a false positive; only the knowledge libraries must stay engine-free (`.claude/skills/_shared/libraries/7r-methodology.md`).
- **The promoted reference pack is currently git-tracked** — verified live: `.gitignore` carries the narrow exception chain (`!.spec/shared/deliverables/audit/7r-audit/promotion.yaml`, `!…/reference-7r-audit/**`, and workspace-side `!…/promoted-to.txt`), and `git ls-files` returns 44 files under `reference-7r-audit/` plus `promotion.yaml` and `promoted-to.txt`. The promotion lane is therefore **proof-to-record and regression-to-catch**, not a known live defect.
- **The tracking exception is hardcoded per-reference-slug.** `.gitignore` re-ignores `audit/7r-audit/*` then re-includes only `promotion.yaml` and the literal `reference-7r-audit/` subtree, while `shared-promotion.ts` promotes at `audit/7r-audit` category/name granularity for *any* client-slug (`deriveSharedDeliverableRoots`) and finishes with `git add -A` (a silent no-op on still-ignored paths). So a *future* client deliverable under `audit/7r-audit/<other-slug>/` would land on disk but stay untracked. This is a regression guard to record, not a defect in the reference pack.
- **The leftover-sweep** (run at planning time per the operator's "spawn 5 subagents now") produces findings that must be tracked to closure here — this leaf is their durable home. Workstream D must confirm each "must-fold" item is present in the live owning library/leaf, not re-trust the planning-time count.
- **Blueprint currency, not failure:** the blueprint still carries historical "09s builds `test-audit-7r`" gap prose while the skill now exists (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`). QA treats that as a currency check against live files, not a failure.
- **Fix-forward discipline:** defects route back to the owning leaf (library leak → 06p/07s; broken contract / workspace discovery → 08s; skill-shape / dispatch / promotion-declaration → 09s; reference deliverable / promoted content / tracking → 10s), not patched locally. A tracking miss is routed contingently — only after the smoke reproduces it — since none exists today.

## Recommended Direction

Run the leaf as a strict, fix-forward, multi-lane evidence gate, recording each result as a durable artifact in this leaf:

1. **A — `framework:verify` first, read the failure surface.** A green run satisfies blueprint Phase-Contract validation (`contracts:verify` discovers `seven-r-audit.md`) and skill-shape (`skills:scan` + `sections:scan`). On a red link, capture the exact failing script, classify it strategy-owned vs pre-existing vs environment-coupled, route fix-forward, and re-run.
2. **B — re-run the 07s exclusion audit over the FINAL `_shared/libraries` set**; zero excluded machinery vs the seed out-of-scope list; cross-references resolve; macro↔micro and substrate→7R feed stated. Scope the machinery-leak check to the knowledge libraries; do not flag `test-audit-7r` machinery.
3. **C — non-mutating activation/walk smoke, then the promotion/tracking check.** Activate `strategy`, select `7r-audit` against the live manifest/blueprint, confirm phases walk (handoff-schema validates; checkpoints gate; the two `test-verify` phases stay verifiers; manual review preserved) — using a read-only/scratch path so the smoke is not a real run. Then verify the promoted pack at the derived shared root, `promotion.yaml` + `promoted-to.txt` markers, and `git ls-files` tracking. Record the per-reference-slug boundary as a future regression guard.
4. **D — reconcile every leftover-sweep finding** to folded-into-<leaf/library> or waived-with-reason; confirm presence in the live owning surface; zero unaddressed.
5. **E — falsifiable portability sign-off** bounded to existing primitives: `contracts:verify`/`framework:verify` blueprint discovery + evidence-path validation, plus a read-only dangling-reference walk over `seven-r-audit.md` `call:`/`pack:`/skill refs and the `test-audit-7r` dispatch map. Record the final integration-QA result.

## Judge Synthesis

Both consultants converged. The merged plan takes Claude's stricter ordering and evidence requirements (read the failure surface; `git ls-files` proof; falsifiable portability test) inside Codex's clean lane separation (framework structure / machinery-boundary / runnable smoke / promotion-tracking / sweep closure) and mechanical defect routing.

The one factual disagreement was resolved empirically. Claude's independent position claimed the promoted pack was "currently absent / untracked"; Codex's rebuttal challenged this against the live checkout. A fresh read confirms Codex: `.gitignore` carries the exception chain and `git ls-files` returns the full tracked pack (44 files + `promotion.yaml` + `promoted-to.txt`). Claude withdrew the claim in its rebuttal-of-rebuttal. The promotion lane is reframed accordingly — proof-to-record, not a known defect.

The earlier-flagged residual fork (tracking-defect ownership: 08s+10s vs 10s-only) **dissolves**: with the pack tracked, there is no live defect to route. Both sides agree any *future* tracking miss routes to its owner only after the smoke reproduces it, with the owner split already documented in the blueprint's gitignore-contract note. The one item to preserve from the deeper round is Claude's per-reference-slug tracking boundary — folded in above as a regression guard, not a blocker.

## Decision

Adopt the strict multi-lane evidence gate (A–E above). It is verification-only and fix-forward. The promotion lane records proof that the reference pack is tracked today and flags the per-reference-slug exception as a future regression guard. No user choice remains; the planning brief is ready to approve for implementation planning.

## Decision Framing

- **Fix-forward vs local patch:** route defects to the owning leaf. Settled.
- **Sweep-findings home:** this leaf is the durable record of the planning-time sweep's closure. Settled.
- **Promotion lane posture:** proof-to-record + regression-to-catch (pack is tracked); not a known live defect. Settled.
- **Tracking-defect routing:** contingent — only after the smoke reproduces a miss; owner split per the blueprint note. Settled.
- Inherited operator-locked decisions: verification only; `framework:verify` is the gate.

## Detailed Checklist

### Workstream A — framework:verify
- [ ] `bun run framework:verify`; on failure capture the exact failing script and classify strategy-owned vs pre-existing vs environment-coupled before routing fix-forward.
- [ ] Confirm `contracts:verify` validated the `seven-r-audit` blueprint's Phase Contracts (blueprint in discovery scope per `contracts-verify.ts`); no duplicate failure codes or unresolved evidence paths.
- [ ] Confirm `skills:scan` + `sections:scan` clean for `test-audit-7r` and any other new strategy skills (≤500 lines, catalog↔disk bijection, id shape, plural field, no singular residue, leaf-static).
- [ ] Inspect `docs:audit-drift` first on a red run: confirm the new skill + `_shared/libraries` entries are registered in `.claude/docs/reference-index.md`.

### Workstream B — Boundary/coherence audit (final libraries)
- [ ] Re-run the 07s exclusion audit over the FINAL `.claude/skills/_shared/libraries/` set; zero excluded machinery vs the seed out-of-scope list.
- [ ] Scope the machinery-leak check to the knowledge libraries only; do NOT flag `test-audit-7r`/subroutine machinery surfaces (false positive).
- [ ] Confirm cross-references resolve across spine/canon/substrate/execution/report docs; macro↔micro and substrate→7R feed are stated.
- [ ] Record which library files were in the final audited set (reproducible re-run).

### Workstream C — Activation + promotion smoke
- [ ] Activate `strategy`; select `7r-audit`; confirm phases walk (handoff-schema validates; checkpoints gate; the two `test-verify` phases stay verifiers; manual review preserved) against `.claude/workspaces/strategy/blueprints/seven-r-audit.md` — using a read-only/scratch path so the smoke does not become a real run.
- [ ] Treat the blueprint's historical "09s builds `test-audit-7r`" prose as a currency check against the live skill, not a failure.
- [ ] Verify the promoted pack at the derived shared root `.spec/shared/deliverables/audit/7r-audit/reference-7r-audit/`, plus `promotion.yaml` (shared root) and `promoted-to.txt` (workspace root) markers.
- [ ] **Verify the pack is git-tracked in the primary checkout** (`git ls-files`) — proof-to-record (currently 44 files + `promotion.yaml` + `promoted-to.txt`).
- [ ] Record that the `.gitignore` exception is hardcoded to `reference-7r-audit`; a future `audit/7r-audit/<other-slug>/` promotion would be untracked (regression guard, not a current defect).
- [ ] On a reproduced future tracking miss only: route fix-forward per the blueprint's gitignore-contract owner split; do not patch `.gitignore` from this leaf and do not pre-route a phantom defect.

### Workstream D — Leftover-sweep closure
- [ ] For each planning-time "must-fold" finding, confirm it is present in the live owning library/leaf (not just marked folded).
- [ ] Confirm the two cross-leaf seams routed to 07s (05p/06p report-build; 02p/04p OCEAN) actually landed.
- [ ] Confirm zero unaddressed sweep findings remain.

### Workstream E — Sign-off
- [ ] Falsifiable portability test bounded to existing primitives: `contracts:verify`/`framework:verify` blueprint discovery + evidence-path validation, plus a read-only dangling-ref walk over `seven-r-audit.md` `call:`/`pack:`/skill refs and the `test-audit-7r` dispatch map.
- [ ] Record each defect with owning leaf, evidence path, the command/inspection that found it, and the re-verification required after the owner fixes it.
- [ ] Record the final integration-QA result as a durable artifact in this leaf; sign off only when A–D are all green.

## Acceptance Criteria

- `bun run framework:verify` is green; or every red link is classified (strategy-owned / pre-existing / environment-coupled), routed fix-forward to its owner, and re-verified green.
- The boundary audit finds zero excluded machinery in the final knowledge libraries (not flagging `test-audit-7r` machinery); cross-references resolve; macro↔micro and substrate→7R feed are stated.
- Non-mutating workspace activation + blueprint walk smoke pass; the promoted reference pack is verified git-tracked at the derived shared root with both markers present; the per-reference-slug tracking boundary is recorded as a regression guard.
- The falsifiable portability test resolves (blueprint discovery + evidence-path validation + read-only ref walk all clean).
- Every 5-agent leftover-sweep finding is confirmed present in its owning surface or explicitly waived; zero unaddressed.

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

- **Final-libraries re-audit:** the 07s exclusion audit must be re-run post-machinery-build (skills could surface a missed leak). Resolved: re-run here on the final knowledge-library set only; `test-audit-7r` machinery is in-bounds, not a leak (`.claude/skills/test-audit-7r/SKILL.md`; `.claude/skills/_shared/libraries/7r-methodology.md`).
- **Sweep findings closure:** the planning-time sweep needs a durable closure home. Resolved: this leaf owns it.
- **Promotion tracking — stale planning claim vs live surface (diverged, then resolved):** the independent position asserted the promoted pack was untracked and the `.spec/shared/deliverables/` gitignore exception absent. Re-resolved against the live checkout: `.gitignore` carries the exception chain and `git ls-files` returns the tracked pack (44 files + `promotion.yaml` + `promoted-to.txt`). Resolved: lane is proof-to-record + regression-to-catch, not a known defect (`.gitignore`; `.claude/hooks/infrastructure/shared-promotion.ts`).
- **Per-reference-slug tracking exception (diverged):** the `.gitignore` exception is hardcoded to `reference-7r-audit` while `shared-promotion.ts` promotes at `audit/7r-audit` granularity for any client-slug; a future `<other-slug>` promotion would silently no-op under `git add -A`. Resolved: record as a future regression guard, route only on reproduction (`.gitignore`; `.claude/hooks/infrastructure/shared-promotion.ts`).
- **Blueprint currency:** the blueprint still says "09s builds `test-audit-7r`" while the skill exists. Resolved: currency check against live files, not a failure (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`).
- None other observed during the planning grounding pass.

## Addendum Log

- Materialized from parent seed `issues/open/7r-framework.md` after the planning grill; this leaf is the final integration-QA gate and the durable home for the operator-requested 5-agent leftover-sweep closure.
- Planning-time 5-agent leftover sweep CLOSED (run during materialization, against the `7r-extract` source). Findings folded into the owning leaf `plan.md` addenda + checklists; none waived. Tally (must-fold / nice-to-have) — 01p: 0 / 3; 02p: 2 / 3; 03p: 3 / 1; 04p: 2 / 9; 05p: 9 / 8 (incl. two previously-unlisted sources, `design-create-design-system` + `dev-build-report`); 06p: 2 / 5. Two cross-leaf seams routed to 07s (05p/06p report-build; 02p/04p OCEAN). QA Workstream D verifies each folded item survived extraction; zero unaddressed sweep findings remain at planning time.
- Planning synthesis. Merged both independent positions plus both rebuttal addendums (incl. operator-requested rebuttal-of-rebuttal) into one strict multi-lane evidence-gate brief: adopted the whole-chain `framework:verify` framing with `docs:audit-drift` as first red-link hypothesis; machinery-leak audit scoped to knowledge libraries only; non-mutating activation smoke; promotion lane reframed proof-to-record + regression-to-catch after live `git ls-files` confirmed the reference pack tracked (44 files + `promotion.yaml` + `promoted-to.txt`); per-reference-slug tracking-exception folded in as a regression guard; falsifiable portability test bounded to `contracts:verify` discovery + read-only ref walk. The 08s/10s tracking-defect ownership fork dissolved (no live defect; contingent routing recorded). No user choice remained.
