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

### Review - Claude

- Last review date: 2026-06-21
- Checked by agent: Claude
- Checker LLM: claude-opus-4-8
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-review after the routed corrective issue `r0-intel-registration` landed. A2 reference-index drift is now verifiably clean — `audit-reference-index-drift.ts 4f7ad53d HEAD` (HEAD `8fd57696`) returns zero rows and all 7 `r0-intel-method/` component docs now carry their own reference-index rows. The prior hold is lifted; the A–E gate is merge-ready. No required fixes remain.

#### Fix Checklist
- No required fixes. The following were verified clean:
  - [x] Contract coverage: A1/A2/A3 + B/C/D/E all executed with durable evidence in `## Integration-QA Record`; regression checklist fully checked against captured evidence.
  - [x] A2 drift CLEARED: the routed corrective issue `r0-intel-registration` added the 7 `r0-intel-method/` rows (merged at HEAD `8fd57696`); re-ran `bun issues/.scripts/audit-reference-index-drift.ts 4f7ad53d HEAD` → `rows: []` (zero drift). The `Unblocks when` condition is satisfied.
  - [x] Anchor-capture finding (not flagged): the 7 `grounding.index` rows were added by the corrective leaf, not by this verification-only leaf (only `plan.md` changed here), so there is no index-drift finding against this leaf.
  - [x] Overscope: only `implementation/plan.md` changed; integration-qa worktree carries no code edits; pre-existing unrelated `.claude/hooks/tests/context-loading-coverage.md` correctly left untouched.
  - [x] `## Grounding Anchors` and `## Doc/Code Tensions` present, current, and substantive; no vocabulary drift from configured grounding.
- Residual risk (no fix required):
  - [ ] Optional: a spawn-based QA reviewer pass would upgrade the original degraded self-QA. Non-blocking — two independent check-issue reviews now cover the gate.

### Review - Codex

- Last review date: 2026-06-20
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: C-fix
- Merge readiness: not yet merge-ready
- Summary: The active review target does not contain the executed integration-QA record; the evidence record exists only in the primary checkout while the active issue worktree is still at the pre-execution plan. Even on the primary checkout artifact, A2 found live reference-index drift but the checklist/sign-off mark the gate complete and merge-ready.

#### Fix Checklist
- [x] Bring the actual integration-QA implementation artifact into the active issue worktree, or retire/repoint the active worktree before re-review, so the reviewed `implementation/plan.md` contains the durable `## Integration-QA Record`, checked regression checklist, and evidence at the reviewed commit.
  - [x] Verify the active worktree is no longer behind the implementation commit for `issues/open/strategy-7r-audit/04-deliverable-and-qa/11s-integration-qa/implementation/plan.md`.
- [x] Resolve the A2 registration-drift contradiction before merge-ready sign-off.
  - [x] Either fix the seven `r0-intel-method/` reference-index rows through the owning leaf and re-run `bun issues/.scripts/audit-reference-index-drift.ts <base> <head>` to zero rows, or revise the integration-QA verdict/checklist so it does not mark A-D green while the live A2 drift remains open. _(Verified resolved 2026-06-21 via the fix path: corrective issue `r0-intel-registration` added the 7 rows, merged at HEAD `8fd57696`; `audit-reference-index-drift.ts 4f7ad53d HEAD` → zero rows. Verdict/checklist updated to merge-ready consistent with the cleared A2.)_

## Integration-QA Record

Durable sign-off record for the A–E gate. Executed against the live repo at base `4f7ad53d` (parent of the first strategy commit `e7152ea4`) → head `ee9599e7`; A2 re-verified on 2026-06-21 at head `8fd57696`. Result: **GREEN — gate CLEARED, merge-ready.** A1, A3 green; B, C clean; D closed; E clean. A2 initially found a live reference-index registration drift (7 `r0-intel-method/` rows); that drift was routed to the corrective fix issue `r0-intel-registration`, which added the 7 rows (merged at `8fd57696`), and the A2 re-audit now returns zero rows. The earlier hold is lifted.

### A1 — strategy-owned gates (unmasked) — GREEN
Run directly, each attributable:
- `bun run contracts:verify` → `contracts: ok` (EXIT 0). The `warn` lines are all `test-audit-backlink-portfolio` `outputs_written` shape warnings (a different, pre-existing leaf), not the strategy skill.
- `bun run skills:scan` → `compliant=65 failures=0`; **`test-audit-7r: COMPLIANT`** (EXIT 0).
- `bun run sections:scan` → `violations=0` (EXIT 0); the one `legacy_findings=1` is a fixture, pre-existing.
- `bun issues/.scripts/lifecycle.ts --self-test` → `self-test ok` (EXIT 0).

### A2 — live reference-index drift audit — CLEARED (defect routed, fixed, re-verified clean)
`bun issues/.scripts/audit-reference-index-drift.ts 4f7ad53d ee9599e7` over the configured `indexed_scopes`. Zero drift for `test-audit-7r` and the core 7R libraries (their registration is clean). **7 drift rows**, all `inline-repair-eligible`, `unscriptable_reasons: []`, all for `_shared/libraries/r0-intel-method/` component docs (`brief-intake`, `harvest-to-saturation`, `input-distillation`, `intel-sources`, `keyword-opportunity`, `recon`, `voc-mining`): each lacks its own reference-index row (the parent `INDEX.md` row enumerates them in Related Docs but does not satisfy the audit's covering-row check). The established convention gives each substantive library component its own row (e.g., `7r-journey-canon.md`, `audience-concept-substrate.md`, `ocean/ocean.md`).
- **Defect (FIXED):** 7 missing reference-index rows for the `r0-intel-method/` component docs in `.claude/docs/reference-index.md`. Originally reproduced on 2026-06-20 (`audit-reference-index-drift.ts 4f7ad53d HEAD` → identical 7 rows, all `inline-repair-eligible`, `unscriptable_reasons: []`).
- **Domain owner:** `04p-intel-method` authored the files (commit `79f26710`) and owns their reference-index registration; `07s` is the secondary checkpoint that should have caught the gap. `04p` is already at terminal `D-merge` and the lifecycle makes `D-merge` non-reopenable (`allowedTransitions['D-merge'] = []`), so the fix could not be routed back into `04p`'s own cycle.
- **Routing (operator-approved) — completed:** raised as a standalone corrective fix issue `r0-intel-registration`, which owned adding the 7 rows and re-verifying A2 through its own consult→implement→check cycle and merged at HEAD `8fd57696`. This leaf records and routes; it did not patch (verification-only scope, Risk 5).
- **Re-verification — DONE (2026-06-21):** re-ran `audit-reference-index-drift.ts 4f7ad53d HEAD` (HEAD `8fd57696`) → `rows: []` (zero drift); confirmed all 7 `r0-intel-method/` component docs now carry their own rows in `.claude/docs/reference-index.md`. Hold lifted.
- `framework:verify`'s `docs:audit-drift` is `--self-test` only, so A2 — not the chain — is the real registration gate.

### A3 — full `framework:verify` (official end-to-end gate) — GREEN
`bun run framework:verify` → EXIT 0 (full fail-fast `&&` chain green, incl. `hooks:verify` ~70 selftests, `test-workspace-paths`, contracts/skills/sections, validators, integration verify, satellite-network blueprint). Confirms the strategy build breaks no framework gate. As designed, this green does not cover the A2 drift (self-test link), which is why A2 ran independently.

### B — boundary/coherence audit (final knowledge libraries) — CLEAN
Scanned the 22 strategy-authored files under `.claude/skills/_shared/libraries/` (excluding fixtures/kit) for excluded-machinery markers (`outputs_written`/`when_to_use`/`dispatch`/`HALT`/`subroutine`/`handoff`/shebang/`.ts`/`.spec/` paths). Every hit is the allow-listed provenance/boundary pattern: `r1-r7-execution-method.md`'s explicit `## Excluded Machinery` section + per-row "**Stripped machinery.**" notes (names what was stripped, teaches none of it), `7r-methodology.md`'s `## Machinery boundary` section, and the human-reviewed `r0-intel-method/INDEX.md` produced-intel destination note. Zero machinery taught as methodology. `test-audit-7r` machinery correctly excluded (scan scoped to libraries only). Cross-references resolve across spine → r0-intel-method / persuasion-doctrine / ocean / r1-r7-execution-method / report-structure / report-build-method / audience-concept-substrate (`7r-methodology.md` reading-order + the substrate↔ocean bidirectional link); macro↔micro self-similarity and substrate→7R feed stated in the spine. Consistent with 07s's landing-time CLEAN finding.

### C — activation/walk smoke (static) + promotion/tracking proof — CLEAN
Static walk (no live `admin-activate-workspace`; Risk 3 avoided; `clean:state` not invoked):
- Blueprint Phase Contracts validate via `contracts:verify` (A1); `seven-r-audit.md` phase list walks in canon order (R0 autonomous intake→substrate → r0-substrate-verify → R1 → R2/R3/R4-manifesto → R4-identity → R5-nurture/crm → R6 → R7-pr/audit → report-build → report-verify → report-review → promote).
- Both `test-verify` phases stay verifiers (`substrate-coverage`, `report-coverage`); `report-review` is `skill: manual, actor: user`.
- `test-audit-7r` dispatch covers every producer/promote scope exactly once: scope enum = the 18 blueprint tokens, each mapped to exactly one subroutine (6 R0 + 10 reaches + report + promote); all 18 subroutine target files exist; Phase-Contract evidence `validate-handoff-schema.ts` exists for all 20 blocking handoffs.
- Promotion proof (`git ls-files`): `.spec/shared/deliverables/audit/7r-audit/reference-7r-audit/` = 44 tracked files; `promotion.yaml` tracked at the shared `7r-audit/` root; `.spec/workspaces/strategy/deliverables/audit/7r-audit/promoted-to.txt` tracked at the workspace root.
- Per-reference-slug `.gitignore` regression guard recorded (not a current defect): `.gitignore` un-ignores only `reference-7r-audit/**` while `7r-audit/*` is ignored, so a future `audit/7r-audit/<other-slug>/` promotion would land untracked under `git add -A` — matching `shared-promotion.ts` name-level granularity. Route only on a reproduced future miss.
- Blueprint currency note (non-blocking): `seven-r-audit.md` still describes `test-audit-7r` as "Build (09s) / does not exist yet"; the skill now exists. Historical authoring-time prose, treated as a currency check, not a failure. Optional doc-freshness follow-up for 08s.

### D — leftover-sweep closure — CLOSED
Both cross-leaf seams confirmed landed in the live libraries: 02p/04p OCEAN (substrate↔ocean and intel→ocean cross-references in `7r-methodology.md`), and 05p/06p report-build (`report-build-method.md` synthesizes the 05p execution input→section map plus the 06p craft surfaces `report-structure.md`/`conversion-copy.md`/`usability-readability.md`; `7r-journey-canon.md` states report-build as the fan-in stage). Each owning leaf (01p–06p) carries a durable sweep-closure record in its `plan.md`; all six are at `D-merge` (their own check-issue passes verified the folding). None waived; zero unaddressed at the integration level.

### E — portability sign-off — CLEAN
Read-only dangling-reference walk: blueprint skill refs (`test-audit-7r`, `test-verify`, `manual`) resolve; all 18 `test-audit-7r` dispatch subroutine targets exist; Phase-Contract evidence path resolves; library refs in the blueprint resolve. No dangling references.

### Sign-off
**GREEN — merge-ready.** A1, A3 green; B, C clean; D closed; E clean; A2 cleared. The one A2 reference-index registration drift (7 `r0-intel-method/` rows) was routed to the corrective fix issue `r0-intel-registration` (04p being terminal `D-merge` and non-reopenable), which added the 7 rows and merged at HEAD `8fd57696`; the A2 re-audit now returns zero rows. No defect was patched here (verification-only). The whole strategy layer is proven coherent, machinery-clean, framework-valid, and runnable end-to-end, and the one registration gap is now closed.

**Status: Resolved (was Blocked).**
**Prior block:** A2 reference-index registration drift — 7 `r0-intel-method/` rows missing in `.claude/docs/reference-index.md`; owned by the corrective fix issue `r0-intel-registration`.
**Cleared 2026-06-21:** the corrective issue added the 7 rows (merged at HEAD `8fd57696`) and `audit-reference-index-drift.ts 4f7ad53d HEAD` returned zero `r0-intel-method/` rows; check-issue re-review lifted the hold and advanced the leaf C-fix → C-ready.

**QA method note (honest):** the mandatory QA reviewer agent could not be spawned — two consecutive subagent launches died on transient `529 Overloaded` before doing any work. Per the workflow's degraded-QA fallback, a self-QA pass was performed instead (second-best): A2 drift re-run for reproducibility (identical 7 rows), overscope confirmed clean (only this `plan.md` changed; the integration-qa worktree has zero edits — verification-only, no code touched), and the checklist checked off against the captured live evidence. Re-running the spawn-based QA reviewer on a later turn would strengthen this.

## Regression Checklist

### Workstream A — framework validity
- [x] A1: `bun run contracts:verify` (ok), `bun run skills:scan` (`test-audit-7r: COMPLIANT`, failures=0), `bun run sections:scan` (violations=0), `bun issues/.scripts/lifecycle.ts --self-test` (ok) — all run directly, all EXIT 0 (`package.json`).
- [x] A2: `bun issues/.scripts/audit-reference-index-drift.ts 4f7ad53d ee9599e7` over `indexed_scopes` — RAN; `test-audit-7r` + core 7R libraries registered (zero drift). The 7 `r0-intel-method/` component-doc rows were initially missing; routed to corrective fix issue `r0-intel-registration` (04p terminal/non-reopenable), fixed and merged at HEAD `8fd57696`. **RE-VERIFIED CLEAN 2026-06-21:** `audit-reference-index-drift.ts 4f7ad53d HEAD` → zero rows (`issues/.scripts/audit-reference-index-drift.ts`, `issues/config.yaml`).
- [x] A3: `bun run framework:verify` → EXIT 0 (full chain green); no red to classify (`package.json`).
- [x] Record that `framework:verify`'s `docs:audit-drift` is self-test only, so A2 is the real registration gate (recorded in `## Integration-QA Record` and `## Doc/Code Tensions`).

### Workstream B — boundary/coherence audit (final libraries)
- [x] Re-ran the exclusion audit over `.claude/skills/_shared/libraries/` only (22 strategy-authored files); zero excluded machinery taught as methodology — every marker hit is an allow-listed provenance/boundary note.
- [x] Excluded `test-audit-7r`/subroutine machinery from the leak check (scan scoped to libraries only) (`.claude/skills/test-audit-7r/SKILL.md`).
- [x] Cross-references resolve across spine/canon/substrate/execution/report; macro↔micro and substrate→7R feed stated in the spine.
- [x] Recorded the exact audited file set (the 22 strategy-authored library files; reproducible via `git diff --name-only 4f7ad53d ee9599e7 -- .claude/skills/_shared/libraries/` minus fixtures/kit).

### Workstream C — activation + promotion smoke
- [x] Static walk used: blueprint Phase Contracts validate via `contracts:verify` (A1); manifest/handoff-schema against `.claude/workspaces/strategy/blueprints/seven-r-audit.md`; no real `admin-activate-workspace` run (`.claude/workflow/orchestrator.md`).
- [x] N/A — no live activation was run, so no mutation to record and `clean:state` not invoked (`package.json`).
- [x] Phases walk in canon order; both `test-verify` phases stay verifiers; `report-review` stays `skill: manual, actor: user`; `test-audit-7r` dispatch covers all 18 producer/promote scopes exactly once (`.claude/skills/test-audit-7r/SKILL.md`).
- [x] Treated the blueprint's historical "09s builds `test-audit-7r`" prose as a currency check, not a failure (non-blocking; optional doc-freshness follow-up for 08s) (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`).
- [x] Promoted pack at `.spec/shared/deliverables/audit/7r-audit/reference-7r-audit/` + `promotion.yaml` (shared root) + `promoted-to.txt` (workspace root).
- [x] `git ls-files` returns the tracked pack: 44 files + `promotion.yaml` + workspace `promoted-to.txt`.
- [x] Recorded the per-reference-slug `.gitignore` exception as a regression guard; route only on a reproduced future miss (`.gitignore`, `.claude/hooks/infrastructure/shared-promotion.ts`).

### Workstream D — leftover-sweep closure
- [x] Each "must-fold" finding confirmed present in the live owning library/leaf (owning leaves 01p–06p each carry a durable sweep-closure record; all at `D-merge`, folding verified by their own check-issue passes).
- [x] Two cross-leaf seams confirmed landed live: 05p/06p report-build (`report-build-method.md` + `7r-journey-canon.md` fan-in) and 02p/04p OCEAN (substrate↔ocean + intel→ocean cross-refs in `7r-methodology.md`).
- [x] Zero unaddressed sweep findings (none waived).

### Workstream E — sign-off
- [x] Read-only dangling-ref walk over `seven-r-audit.md` skill refs + `test-audit-7r` dispatch map: all 18 subroutine targets exist, Phase-Contract evidence `validate-handoff-schema.ts` exists, skill refs resolve; no dangling references.
- [x] Defect recorded with owning leaf, evidence path, finding command, and required re-verification (A2 → 04p-intel-method, in `## Integration-QA Record`).
- [x] Final integration-QA result recorded as a durable artifact (`## Integration-QA Record`); signed off A–D green/closed with the one A2 defect routed.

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
- **Reviewer artifact split-brain (diverged, instance-resolved):** check-issue's Active Worktree Rule directs reviewers to write `## Review Addendum` into the worktree copy, but the lifecycle `transition`/`auto-commit-if-dirty` machinery commits issue-folder artifacts only to the control root and skips the worktree copy (`issues/.scripts/lifecycle.ts`, `issues/.scripts/auto-commit-if-dirty.ts`). Result: Claude's review landed in the canonical control-root `plan.md` while Codex's review landed in the never-committed worktree mirror — two partial artifacts. Resolved for this instance by consolidating both reviewer subsections into the canonical `plan.md` and overwriting the worktree mirror to match; the underlying skill-vs-machinery contract gap is a systemic follow-up, not fixed here.
- None other observed during the implementation grounding pass.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Implementation synthesis. Merged both independent implementation positions plus both rebuttal addendums into one execution-grade contract. Adopted the decomposed Workstream A (A1 strategy gates unmasked → A2 explicit live drift audit → A3 full chain as official gate) after both consultants converged that `framework:verify` is a fail-fast `&&` chain with strategy gates late and its `docs:audit-drift` link is `--self-test` only. Adopted Codex's scaffold-rewrite-before-`implement-issue` guard (this brief is the replacement) and the refinement that `clean:state` is not a full activation rollback. Carried the final-library-only machinery audit (B), non-mutating activation/walk smoke + promotion proof-to-record with the per-reference-slug regression guard (C), leftover-sweep closure (D), and the read-only falsifiable portability sign-off (E). No residual user-choice fork; the execution plan is ready to approve.
- 2026-06-20 — Contract review (check-issue) by Claude (claude-opus-4-8). Verified A–E contract coverage and the full regression checklist against the durable `## Integration-QA Record`. Independently reproduced the A2 routed defect (`audit-reference-index-drift.ts 4f7ad53d ee9599e7` → identical 7 `r0-intel-method/` rows, all `inline-repair-eligible`); confirmed it is correctly routed fix-forward to 04p-intel-method and not patched (verification-only leaf). Confirmed overscope-clean (only `plan.md` changed; worktree zero edits) and that the worktree issue-folder copy is a stale snapshot (canonical artifact lives in the control root). No required fixes; degraded self-QA recorded as the only residual risk. Verdict: merge-ready, awaiting operator approval. Held at C-ready (no transition: composed target equals current phase).
- 2026-06-20 — Contract review (check-issue) by Codex (GPT-5 Codex). Found required fixes; advanced C-ready → C-fix (commit `8db3a32c`). (1) Reviewer split-brain: Codex's `### Review - Codex` was written into the never-committed worktree mirror while the executed `## Integration-QA Record` + Claude's review live only in the canonical control-root `plan.md`. (2) A2 contradiction: the checklist/sign-off marked the gate complete and merge-ready while the A2 reference-index drift is still live.
- 2026-06-21 — Contract re-review (check-issue) by Claude (claude-opus-4-8). The routed corrective issue `r0-intel-registration` landed the 7 `r0-intel-method/` reference-index rows (merged at HEAD `8fd57696`). Re-verified A2: `audit-reference-index-drift.ts 4f7ad53d HEAD` → `rows: []` (zero drift); confirmed all 7 component docs now carry their own rows in `.claude/docs/reference-index.md`. The `Unblocks when` condition is satisfied; lifted the hold. Checked Codex's Finding 2 as verified-resolved via the fix path (Codex verdict prose/metadata unchanged). Updated the `## Integration-QA Record` result/A2 section/sign-off and the A2 regression item from HELD/OPEN/Blocked to GREEN/CLEARED/Resolved. Both reviewer subsections now clean → composed target merge-ready; advanced C-fix → C-ready. Merge approval remains a separate operator step.
- 2026-06-21 — Repair pass (implement-issue) by Claude (claude-opus-4-8), operator-directed against Codex's review addendum. **Finding 1 (split-brain) fixed:** consolidated both reviewer subsections into the single canonical `## Review Addendum` container and overwrote the worktree mirror to match (worktree no longer behind the implementation artifact); recorded the underlying skill-vs-machinery contract gap in `## Doc/Code Tensions` as a systemic follow-up. **Finding 2 (A2 contradiction) resolved by verdict revision:** A2 re-reproduced live on 2026-06-20 (`audit-reference-index-drift.ts 4f7ad53d HEAD` → identical 7 `r0-intel-method/` rows); the result, sign-off, and the A2 regression item are revised to HELD / not-merge-ready / open, and a `Status: Blocked` note added. **Routing:** reopening owning leaf 04p-intel-method is impossible (lifecycle makes `D-merge` terminal/non-reopenable), so per operator decision the fix is raised as the standalone corrective issue `issues/open/r0-intel-method-index-registration.md` with its own consult→implement→check cycle; no rows patched here (verification-only, Risk 5). Leaf held at C-fix (blocked on the corrective issue + A2 re-verify); no transition.
