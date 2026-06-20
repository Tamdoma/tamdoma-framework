# Implementation Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `04-deliverable-and-qa`
Issue root: `issues/open/strategy-7r-audit/04-deliverable-and-qa/11s-integration-qa/`

## Inherited Intent Snapshot

Requested change: Execute the approved planning decision (the strict multi-lane evidence gate A–E) as a verification run over the whole strategy build — framework validity, machinery boundary, runnable smoke, promotion/tracking proof, leftover-sweep closure, portability sign-off.
Execution outcome sought: One durable QA record proving the strategy layer is coherent, machinery-clean, framework-valid, and runnable end-to-end, with every defect routed fix-forward to its owning leaf.
Why this implementation matters now: Phases 01–10 built disjoint pieces; only this final pass proves they form one working, contract-clean system.
Constraints and exclusions: Verification only — no new methodology, no new machinery, no local patching. Defects route to the owning leaf. This leaf records; it does not repair.
Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Here that means reusing the existing verify scripts and the 07s audit rather than authoring new checks.
Execution trigger: Ready to execute once this brief is approved. This synthesized contract replaces the prior pending scaffold; `implement-issue` must run from this brief, never from the scaffold it superseded.

## Implementation Scope

End-to-end verification of the whole series build (sequential; final phase; runs after 10s). The execution question is *sequencing and evidence capture*, not design — the design is the approved planning decision. The leaf grounds that decision against the live verify wiring and captures each lane's result as a durable artifact under this issue root.

Named-surface inventory:
- **`framework:verify` chain** — `bun run framework:verify` (`package.json`), decomposed because it is one fail-fast `&&` chain with the strategy-owned gates placed late.
- **Strategy-owned gates** — `contracts:verify`, `skills:scan`, `sections:scan`, `lifecycle.ts --self-test` (`package.json`).
- **Live reference-index drift audit** — `bun issues/.scripts/audit-reference-index-drift.ts <base> <head>` over the configured `indexed_scopes` (`issues/.scripts/audit-reference-index-drift.ts`, `issues/config.yaml`).
- **Boundary/coherence audit** — re-walk the 07s exclusion audit over the final `.claude/skills/_shared/libraries/` set only.
- **Activation + walk smoke** — static blueprint discovery / Phase-Contract / handoff-schema validation against `.claude/workspaces/strategy/blueprints/seven-r-audit.md`; live `admin-activate-workspace` only as a last resort.
- **Promotion/tracking proof** — promoted pack at `.spec/shared/deliverables/audit/7r-audit/reference-7r-audit/` with `promotion.yaml` + `promoted-to.txt`, proven via `git ls-files`.
- **Leftover-sweep record** — the planning-time 5-agent sweep findings, each confirmed folded or waived against the live owning surface.

## Non-Goals

- Authoring new methodology, libraries, blueprint, skills, or deliverables (fix-forward to the owning leaf instead).
- Patching any defect locally — including `.gitignore`, library content, blueprint prose, or skill machinery.
- Live-client audits (10s handled the reference instance); re-running the extraction (phases 01–02 own it).
- Turning the activation smoke into a real audit run.

## Deliverables

- A framework-validity record: A1 strategy-owned gate results (unmasked), A2 live drift-audit result with the exact base/head refs used, A3 full-chain result with red-link classification when not green.
- A boundary/coherence audit record: zero excluded machinery in the final knowledge libraries, cross-references resolved, and the exact audited file set (reproducible).
- An activation + blueprint-walk + promotion/tracking smoke record, including the `git ls-files` proof and the per-reference-slug `.gitignore` regression note.
- A leftover-sweep closure record: each finding confirmed present in its live owning surface or waived-with-reason; zero unaddressed.
- One durable integration-QA sign-off artifact under this issue root recording every lane result and every routed defect.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This is a verification leaf: it adds no code or methodology. The only "complexity" is decomposing one `framework:verify` invocation into unmasked sub-runs plus one explicit live drift audit, because the wired chain cannot, by itself, attribute a result to the strategy build or catch registration drift.

## Risks

1. **Masked-failure misread (highest).** `framework:verify` is a fail-fast `&&` chain that runs the whole `hooks:verify` suite (typecheck + ~70 selftests + parity + library/mojibake scans) and `test-workspace-paths` *before* the strategy-owned gates (`contracts:verify`, lifecycle self-test, `skills:scan`, `sections:scan`) (`package.json`). An early non-strategy red aborts the chain and either falsely blocks the strategy build or hides a strategy gate that never ran. Mitigation: A1 runs the strategy-owned gates directly first for an unmasked, attributable read.
2. **Silent registration drift.** The chain's `docs:audit-drift` link is `bun issues/.scripts/audit-reference-index-drift.ts --self-test` (`package.json`), which runs `runSelfTest()` over synthetic fixtures and never reads the live `.claude/docs/reference-index.md` (`issues/.scripts/audit-reference-index-drift.ts`). A missing `test-audit-7r` or `_shared/libraries` registration passes the chain green. Mitigation: A2 runs the live CLI audit with real `<base> <head>` refs; the self-test link is never treated as the registration gate.
3. **Smoke mutates real state.** A live `admin-activate-workspace` smoke writes `.spec/workspaces/strategy/orchestrator/` runtime state, turning QA into a real run (`.claude/workflow/orchestrator.md`). `clean:state` removes only `.hook-state.json` and is therefore **not** a full rollback of an activation (`package.json`). Mitigation: prefer the static discovery/contract walk; run live activation only if unavoidable, and if run, record the mutation as test evidence rather than treating `clean:state` as if it undid it.
4. **False-positive machinery flag.** Auditing `test-audit-7r` machinery (handoff, dispatch, HALT, logging, promotion) as a library "leak" manufactures a phantom defect (`.claude/skills/test-audit-7r/SKILL.md`). Mitigation: scope Workstream B strictly to `.claude/skills/_shared/libraries/`.
5. **Scope creep into fix-forward.** Patching a found defect here violates verification-only scope. Mitigation: every defect is recorded with its owning leaf and re-verification requirement; this leaf does not repair.
6. **Base-ref ambiguity for A2.** The drift audit needs the correct merge-base; a wrong base produces noise. Mitigation: derive base from the strategy work's branch point and record the exact refs used.
7. **Stale sweep closure.** Workstream D could rubber-stamp the planning-time tally. Mitigation: re-confirm each "must-fold" item against the live owning library/leaf, not the planning-time count.
8. **Execution from the stale scaffold.** Starting `implement-issue` from the prior pending scaffold would execute against no contract. Mitigation: this synthesized brief is the contract; execution runs from it only.

## Ordered Execution Structure

Execute A–E in order, front-loading the cheap, unmasked strategy-owned checks so a late-chain or pre-existing failure cannot hide them. Capture each result as a durable artifact in this leaf.

1. **A1 — strategy-owned gates, run directly first (unmasked).** Run `bun run contracts:verify`, `bun run skills:scan`, `bun run sections:scan`, and `bun issues/.scripts/lifecycle.ts --self-test` individually. A green here is attributable to the strategy work even if the full chain later reds on something it did not author (`package.json`). `contracts:verify`, `skills:scan`, and `sections:scan` scan disk live (no self-test flag), so a malformed `test-audit-7r` or a broken `seven-r-audit` Phase Contract will surface here.
2. **A2 — explicit live reference-index drift audit.** Run `bun issues/.scripts/audit-reference-index-drift.ts <base> <head>` (base = merge-base of the strategy work; head = current) scoped to the configured `indexed_scopes`, to confirm `test-audit-7r` and the new `_shared/libraries` entries are registered in `.claude/docs/reference-index.md` (`issues/.scripts/audit-reference-index-drift.ts`, `issues/config.yaml`). Record the exact base/head refs. A `route-back-required`/`ambiguous` row routes fix-forward to the registering owner (09s for the skill; 06p/07s for the libraries). This step replaces any reliance on the chain's `docs:audit-drift` self-test link for registration.
3. **A3 — full `framework:verify` as the official gate.** Run `bun run framework:verify`. On red, capture the *exact* failing script, classify strategy-owned vs pre-existing vs environment-coupled (the chain includes env-touching suites, so a red may be a missing dev-env credential, not a strategy defect), route fix-forward, and re-run. Record the classification, not just pass/fail (`package.json`). Use Codex's localize-the-smallest-failing-script narrowing as the diagnosis tool for an A3 red — layered on top of A1, not in place of it.
4. **B — boundary/coherence audit over the FINAL knowledge libraries.** Re-run the 07s exclusion audit over `.claude/skills/_shared/libraries/` only; zero excluded machinery vs the seed out-of-scope list (`.claude/skills/_shared/libraries/7r-methodology.md`). Explicitly exclude `test-audit-7r` and its subroutines from the leak check — they are allowed engine surfaces (`.claude/skills/test-audit-7r/SKILL.md`). Confirm cross-references resolve across spine/canon/substrate/execution/report (`.claude/skills/_shared/libraries/7r-journey-canon.md`, `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`) and that macro↔micro and substrate→7R feed are stated. Record the exact audited file set (reproducible).
5. **C — non-mutating activation/walk smoke, then promotion/tracking proof.** Prefer a static walk: validate blueprint discovery + Phase Contracts via `contracts:verify` and the handoff-schema/manifest against `.claude/workspaces/strategy/blueprints/seven-r-audit.md`, rather than a live `admin-activate-workspace` run (which writes `.spec/workspaces/strategy/orchestrator/` runtime state — `.claude/workflow/orchestrator.md`). Confirm the phase list walks in canon order, the two `test-verify` phases stay verifiers, `report-review` stays manual, and `test-audit-7r` dispatch covers every producer/promote scope exactly once (`.claude/skills/test-audit-7r/SKILL.md`). If a live activation is unavoidable, run it against the strategy workspace, record the mutation as test evidence, and run `bun run clean:state` — noting it clears only `.hook-state.json`, not the activation state (`package.json`). Then prove promotion: pack at `.spec/shared/deliverables/audit/7r-audit/reference-7r-audit/` with `promotion.yaml` (shared root) + `promoted-to.txt` (workspace root), and `git ls-files` returning the tracked pack (44 files + both markers). Record the per-reference-slug `.gitignore` exception as a regression guard — `shared-promotion.ts` promotes at `audit/7r-audit` granularity for any client-slug while the exception is hardcoded to `reference-7r-audit`, so a future `audit/7r-audit/<other-slug>/` promotion would land untracked under `git add -A` (`.gitignore`, `.claude/hooks/infrastructure/shared-promotion.ts`). Treat the blueprint's historical "09s builds `test-audit-7r`" prose as a currency check, not a failure.
6. **D — leftover-sweep closure.** For each planning-time "must-fold" finding, confirm presence in the live owning library/leaf (not the planning-time tally); confirm the two cross-leaf seams routed to 07s (05p/06p report-build; 02p/04p OCEAN) landed; zero unaddressed.
7. **E — falsifiable portability sign-off + final record.** Read-only dangling-reference walk over `seven-r-audit.md` `call:`/`pack:`/skill refs and the `test-audit-7r` dispatch map, layered on the `contracts:verify` discovery + evidence-path validation already run in A1. Record each defect with owning leaf, evidence path, the command/inspection that found it, and the required re-verification. Sign off only when A–D are green.

## Review Addendum

Synthesized from both implementation consultant positions and both rebuttal addendums. The consultants converged on the leaf shape (verification-and-evidence gate, not a build; final-library-only machinery audit; read-only/scratch activation smoke; promotion proof-to-record plus per-reference-slug regression guard; leftover-sweep closure; one durable QA record). Three deltas beyond the planning brief were resolved on live evidence, with no residual user fork:

- **Decompose Workstream A (adopted from Claude, uncontested by Codex's rebuttal).** The planning brief framed A as one `framework:verify` run with `docs:audit-drift` as the first red-link hypothesis for registration drift. That premise is false against the live wiring: the chain is fail-fast with strategy gates late (so a single run + exit-code read misattributes results), and its `docs:audit-drift` link is `--self-test` only (so it cannot catch registration drift). The merged plan splits A into A1 (strategy gates direct, unmasked), A2 (explicit live drift audit), A3 (full chain as official gate). Codex conceded both points in its rebuttal.
- **Scaffold-rewrite guard (adopted from Codex, conceded by Claude).** Synthesis must replace the pending `implementation/plan.md` scaffold before `implement-issue` runs, and the plan must block execution from the scaffold. This brief is that replacement; the Execution trigger records the guard.
- **`clean:state` is not a full activation rollback (adopted from Codex's rebuttal).** If a live activation smoke is run, the mutation is recorded as test evidence; `clean:state` is not treated as having undone it. The static walk remains preferred precisely to avoid this.

## Regression Checklist

### Workstream A — framework validity
- [ ] A1: `bun run contracts:verify`, `bun run skills:scan`, `bun run sections:scan`, `bun issues/.scripts/lifecycle.ts --self-test` run directly; capture each result (`package.json`).
- [ ] A2: `bun issues/.scripts/audit-reference-index-drift.ts <base> <head>` over `indexed_scopes`; confirm `test-audit-7r` + `_shared/libraries` registered in `.claude/docs/reference-index.md`; record base/head refs used (`issues/.scripts/audit-reference-index-drift.ts`, `issues/config.yaml`).
- [ ] A3: `bun run framework:verify`; on red, capture exact failing script + classify strategy-owned / pre-existing / environment-coupled; route fix-forward; re-run (`package.json`).
- [ ] Record that `framework:verify`'s `docs:audit-drift` is self-test only, so A2 is the real registration gate (regression note).

### Workstream B — boundary/coherence audit (final libraries)
- [ ] Re-run the 07s exclusion audit over `.claude/skills/_shared/libraries/` only; zero excluded machinery vs the seed out-of-scope list.
- [ ] Exclude `test-audit-7r`/subroutine machinery from the leak check (`.claude/skills/test-audit-7r/SKILL.md`).
- [ ] Cross-references resolve across spine/canon/substrate/execution/report; macro↔micro and substrate→7R feed stated.
- [ ] Record the exact audited file set (reproducible).

### Workstream C — activation + promotion smoke
- [ ] Prefer static walk: `contracts:verify` discovery + Phase Contracts + handoff-schema/manifest against `.claude/workspaces/strategy/blueprints/seven-r-audit.md`; do not run a real `admin-activate-workspace` unless required (`.claude/workflow/orchestrator.md`).
- [ ] If live activation is run, record the mutation as test evidence and run `bun run clean:state`, noting it clears only `.hook-state.json` (`package.json`).
- [ ] Confirm phases walk in canon order; the two `test-verify` phases stay verifiers; `report-review` stays manual; `test-audit-7r` dispatch covers every producer/promote scope exactly once (`.claude/skills/test-audit-7r/SKILL.md`).
- [ ] Treat the blueprint's historical "09s builds `test-audit-7r`" prose as a currency check, not a failure (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`).
- [ ] Promoted pack at `.spec/shared/deliverables/audit/7r-audit/reference-7r-audit/` + `promotion.yaml` + `promoted-to.txt`.
- [ ] `git ls-files` returns the tracked pack (44 files + both markers).
- [ ] Record per-reference-slug `.gitignore` exception as a regression guard; route only on a reproduced future miss (`.gitignore`, `.claude/hooks/infrastructure/shared-promotion.ts`).

### Workstream D — leftover-sweep closure
- [ ] Each "must-fold" finding confirmed present in the live owning library/leaf.
- [ ] Two cross-leaf seams routed to 07s (05p/06p report-build; 02p/04p OCEAN) landed.
- [ ] Zero unaddressed sweep findings.

### Workstream E — sign-off
- [ ] Read-only dangling-ref walk over `seven-r-audit.md` `call:`/`pack:`/skill refs + `test-audit-7r` dispatch map.
- [ ] Each defect recorded with owning leaf, evidence path, finding command/inspection, and required re-verification.
- [ ] Final integration-QA result recorded as a durable artifact; sign off only when A–D green.

## Rollout Notes

This leaf changes no production surface; its output is an evidence record plus fix-forward routing. The only state risk is the activation smoke (Risk 3) — kept non-mutating by default. Any defect found is routed to its owning leaf (library leak → 06p/07s; broken contract / workspace discovery → 08s; skill-shape / dispatch / promotion-declaration → 09s; reference deliverable / promoted content / tracking → 10s), never patched here. A future promotion-tracking miss routes only after the smoke reproduces it, per the blueprint's gitignore-contract owner split.

## Done Means

The whole strategy layer is proven coherent, machinery-clean, framework-valid, and runnable end-to-end; the reference audit is verified a tracked shared deliverable; the leftover-sweep is closed; and one durable integration-QA record signs off with A–D green and every defect routed.

## Grounding Anchors

- `package.json`
- `issues/.scripts/audit-reference-index-drift.ts`
- `issues/config.yaml`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/workflow/orchestrator/verification.md`
- `.claude/workflow/orchestrator.md`
- `.claude/workspaces/strategy/blueprints/seven-r-audit.md`
- `.claude/workspaces/strategy/manifest.yaml`
- `.claude/skills/test-audit-7r/SKILL.md`
- `.claude/skills/_shared/libraries/7r-methodology.md`
- `.claude/skills/_shared/libraries/7r-journey-canon.md`
- `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`
- `.claude/hooks/infrastructure/shared-promotion.ts`
- `.gitignore`
- `issue-series-structure.md` — the structural reference this series materialization honors.

## Doc/Code Tensions

- **`framework:verify` shape vs planning framing (diverged, resolved):** the planning brief framed Workstream A as one `framework:verify` run with `docs:audit-drift` as the first registration-drift hypothesis. Live wiring diverges: the chain is fail-fast with strategy gates late, and its `docs:audit-drift` link is `--self-test` only and never reads the live index (`package.json`, `issues/.scripts/audit-reference-index-drift.ts`). Resolved: decompose A into A1 (unmasked strategy gates) + A2 (live drift audit with refs) + A3 (full chain as official gate).
- **`clean:state` as activation rollback (diverged, resolved):** `clean:state` removes only `.hook-state.json`, not activation runtime state under `.spec/workspaces/strategy/orchestrator/` (`package.json`, `.claude/workflow/orchestrator.md`). Resolved: prefer the static walk; if live activation runs, record the mutation as test evidence rather than relying on `clean:state` to undo it.
- **Per-reference-slug tracking exception (diverged, recorded as regression guard):** `.gitignore` hardcodes the exception to `reference-7r-audit` while `shared-promotion.ts` promotes at `audit/7r-audit` granularity for any client-slug; a future `<other-slug>` promotion would no-op under `git add -A` (`.gitignore`, `.claude/hooks/infrastructure/shared-promotion.ts`). Resolved: record as a future regression guard, route only on reproduction.
- **Blueprint currency:** the blueprint still says "09s builds `test-audit-7r`" while the skill exists. Resolved: currency check against live files, not a failure (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`).
- None other observed during the implementation grounding pass.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Implementation synthesis. Merged both independent implementation positions plus both rebuttal addendums into one execution-grade contract. Adopted the decomposed Workstream A (A1 strategy gates unmasked → A2 explicit live drift audit → A3 full chain as official gate) after both consultants converged that `framework:verify` is a fail-fast `&&` chain with strategy gates late and its `docs:audit-drift` link is `--self-test` only. Adopted Codex's scaffold-rewrite-before-`implement-issue` guard (this brief is the replacement) and the refinement that `clean:state` is not a full activation rollback. Carried the final-library-only machinery audit (B), non-mutating activation/walk smoke + promotion proof-to-record with the per-reference-slug regression guard (C), leftover-sweep closure (D), and the read-only falsifiable portability sign-off (E). No residual user-choice fork; the execution plan is ready to approve.
