# Slot A territory map: seo-fix-call

Read 2026-10-21. Written before reading map-B.md and map-C.md.

## Evidence

- A-E1 better-than-training: `git show e9beae750:issues/open/switch-workspace-blueprint/planning/plan.md`, Decision §3 step 6 and §6, and Findings 8 and 12. The June call/return design (operator-approved) deliberately made `seo-fix-call` a same-workspace call. It restored the caller by rewriting `blueprint`/`phase`/`current_phase_index` from the frame "do not re-run admin-select-blueprint". Its §7 Fallback (status quo, run technical-seo-fix afterwards) was rejected because it "cannot provide mid-walk return" and fails the operator's locked Fork C.
- A-E2 better-than-training: `git log` on `.claude/workflow/scripts/enter-blueprint.ts`, afe70c7c6 (2026-09-26, "checked progression ... tuple guard"). The later tuple guard refused hand edits to the tuple, and checked entry deletes records and the gate. The June restore step lost its only mechanism. `blueprint-call.md` Drive Rule step 8 still says "restore", with no named operation. This is a regression of a working design, not a design gap.
- A-E3 better-than-training: `.claude/workflow/orchestrator/workspace-activation.md`, Expected Workspace State Structure. Each workspace owns `orchestrator/state.md` and `orchestrator/.hook-state.json`. Cross-workspace calls work only because the caller's two files are never touched. `session-lease.ts` `leasePath` is root-level, not workspace-level.
- A-E4 better-than-training: `.claude/hooks/infrastructure/paths.ts` `specPath`/`workspaceSpecDir`. All orchestrator paths derive from the workspace name. A grep finds 28 non-test `.ts` sites building orchestrator paths, including `hooks/validation/validate-handoff-schema.ts` and `hooks/infrastructure/operator-invariants.ts`. Redirecting the orchestrator directory per call would cross all of them.
- A-E5 better-than-training: `.claude/skills/admin-select-extensions/SKILL.md` description. An extension can be added until its attach point passes. Extensions declare `nesting: forbidden` (`extensions/journey-strategy-buildout/extension.yaml`), and technical-seo-fix itself attaches `redirect-continuity`, so packaging the fix as an extension drops that attachment.
- A-E6 better-than-training: `.claude/workflow/orchestrator/startup.md` Startup step 5. An open frame must match the live blueprint `callee_blueprint`. Same-workspace, this check holds only if the live state is the callee's.

## Material forks

- **D1 same-workspace handling.**
  - O1 (A pick): real call by **parking the caller's two orchestrator state files**. At call open, one checked operation moves the caller's `state.md` and `.hook-state.json` aside under the workspace orchestrator directory. It then enters the callee fresh through the existing checked entry. At return or abort, one checked operation sets the callee's files aside and puts the caller's back byte for byte. This reproduces cross-workspace semantics exactly: the caller's records, armed gate, bindings and extension selections are never rebuilt, because they are never touched. Cost: one new checked operation pair plus protocol words. The handoffs folder stays shared, so entry refuses while caller handoffs are pending (existing switching rule).
  - O2: refuse same-workspace calls and inline the five fix phases into all three callers. Four homes for the same work, and `redirect-continuity` must be re-attached in each caller.
  - O3: refuse and drop `seo-fix-call`, so technical-seo-fix runs as the next walk after the builder completes. This is the June §7 fallback the operator rejected. It also reorders indexing before fixes.
  - O4: per-call orchestrator directory via path resolution. Rejected because 28 hardcoded sites (A-E4) make it wide and risky.
  - O5: move technical-seo-fix into the seo package. Rejected: it is website-side by contract.
- **D2 callee after return/abort.** O1 keeps the callee's parked files for inspection, mirroring the cross-workspace "leave the callee parked" rule. Resuming a parked same-workspace callee needs a re-park step. Decide whether abort keeps it resumable or only inspectable.
- **D3 point-of-use refusal.** `enter-blueprint.ts` refuses entry when the root frame is open, caller and callee workspaces are equal, and the live state is still the caller's (not parked). This stops the exact harm the report describes at its point of use.
- **D4 drift during excursion.** A byte-exact restore returns the caller's saved index. If a framework sync changed the caller's phases meanwhile, the existing startup rule and `reconcile-phase.ts` repair a stale index by name. No new restore-by-name logic is needed.

## Pitfalls

- R1 tuple-only restore loses records, gate and selections. Removed by O1's byte-exact park/restore.
- R2 crash between park and entry, or between unpark and frame clear. Removed by ordering: the frame records which side is live, and startup step 5 halts on mismatch. Done-criterion: interruption at each step is detected.
- R3 hooks caching `.hook-state.json` in-process (CACHE_TTL_MS 1s in hook-state-core.ts). The swap must run under the hook-state lock and lease, like `enterBlueprintChecked`.
- R4 the three callers must all reach `url-indexing` after return. Done-criterion: one real caller driven through park, callee entry, return, gate approval, landing on `url-indexing`; the other two share identical phase shapes.

## Split

- L1 checked park/return operation pair plus the point-of-use refusal, proven with synthetic same-package blueprints.
- L2 protocol words in `blueprint-call.md` (Drive step 5-8 and Abort for same-workspace) and the real-caller scenario, blocked by L1. Possibly one leaf if the protocol edit is small; decide at split.
