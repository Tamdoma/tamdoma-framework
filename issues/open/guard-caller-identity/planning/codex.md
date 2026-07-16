# Position

Proceed with the operator-locked path-window mechanism, but define and name it honestly as a **validated declared-output window**, not caller identity. The host-facing Write/Edit hook receives a target path but no worker identity, while Task/Agent dispatch is the point where the framework has a parsed, schema-validated handoff. The enforceable contract is therefore: a successful framework-skill dispatch temporarily authorizes the paths declared by that handoff; outside that window, the existing guard remains unchanged. (`.claude/hooks/validation/validate-orchestrator-work.ts`, `validateOrchestratorWork`; `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts`, `rule.run`)

This distinction requires one acceptance correction during synthesis. While a window is active, an orchestrator Write to the same authorized path is indistinguishable from the worker Write and will also pass. The brief already accepts the path-scoped-window caveat, so the final plan must not simultaneously promise same-path orchestrator isolation during that window. (`.claude/hooks/index.ts`, `preWriteValidation`; `.claude/docs/validation.md`, `Write-Lane Enforcement`)

The implementation should cover all live handoff output forms: exact `outputs.log_path`, exact `outputs.deliverable_path`, and descendants of `outputs.deliverable_dir`. The handoff type and validator make `deliverable_path` and `deliverable_dir` mutually exclusive, and batch `work.items` requires the directory form. (`.claude/hooks/types/index.ts`, `HandoffOutputs`; `.claude/hooks/validation/validate-handoff-schema.ts`, `validateHandoffSchema`)

For the brief's staging requirement, recognize `inputs.run_path` only when the already-validated handoff lists `run_path` in `verified_inputs` and the declared deliverable file or directory is contained by that normalized run root. That qualified run root may be stored as a recursive window root. Do not infer a writable parent from `deliverable_path`, and do not turn arbitrary path-valued inputs into write authority. The live Journey Strategy contract uses `run_path` as an input while declaring a specific file as the output, so an unqualified "all inputs" rule would be materially broader than the requested lane. (`.claude/skills/test-audit-journey-strategy/SKILL.md`, `Input`; `.claude/workflow/orchestrator/handoff-schema.md`, `Outputs`)

# Recommended Direction

### 1. Put window state behind the existing hook-state facade

Add a typed `active_declared_output_windows` map to `HookStateData`, keyed by normalized handoff path. Each entry should contain the original handoff path for diagnostics, normalized `exact_paths`, normalized `directory_roots`, `opened_at`, and `expires_at`. A map is required because the handoff contract permits parallel workers and states that each concurrent worker has its own handoff. (`.claude/hooks/infrastructure/hook-state-core.ts`, `HookStateData`; `.claude/workflow/orchestrator/handoff-schema.md`, `Parallel Execution`)

Keep the public lifecycle operations in `hook-state-tracking.ts` and re-export them through `hook-state.ts`, matching the existing placement for task progress and last-artifact tracking. Use single-purpose operations: open a window from one validated handoff, close the window for one handoff path, and query a target path against active windows. (`.claude/hooks/infrastructure/hook-state-tracking.ts`; `.claude/hooks/infrastructure/hook-state.ts`)

The mutations must be one locked read-modify-write transaction. The current `withState` reads before `writeHookState` acquires its lock, so concurrent dispatches can both read the same snapshot and the later write can discard the earlier worker's window. Add a strict atomic mutation primitive in `hook-state-core.ts` and use it only for these security-critical window operations; opening-state persistence failure must propagate so PreToolUse blocks dispatch instead of launching a worker whose normal writes will fail later. (`.claude/hooks/infrastructure/hook-state-core.ts`, `withState` and `writeHookState`)

### 2. Open only after the complete Task/Agent enforcement pass succeeds

In `pretool-task.ts`, retain the normalized invocation through `enforceTaskInvocation`. After `runEnforcement` returns `allowed: true`, and before `writeHookSpecificOutput` or `exitAllow`, open a window only when `invocation.handoffPath` and `invocation.handoff` are both present. This placement means the priority-20 handoff schema rule, path security, user-authority gates, and other earlier rules have already accepted the dispatch. Utility tasks without handoffs open no window, and blocked or malformed handoffs never mutate window state. (`.claude/hooks/pretool/pretool-task.ts`, `enforceTaskInvocation`; `.claude/hooks/infrastructure/enforcement/engine.ts`, `runEnforcement`; `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts`, `rule.run`)

Use the same code path for host `Agent` and legacy/internal `Task`; normalization already canonicalizes both to the internal Task lane, and settings route both names through the same pre- and post-tool scripts. (`.claude/hooks/infrastructure/enforcement/normalize.ts`, `normalizeInvocation`; `.claude/settings.json`, `PreToolUse` and `PostToolUse`)

### 3. Make the allow predicate narrow and segment-aware

In `validateOrchestratorWork`, preserve the current classification order. Only when `isSkillOutputPath` would block should an active window be allowed to override that block. All downstream Write/Edit validation must still run after the override, and current structural canonical-log authorization must remain byte-compatible. (`.claude/hooks/validation/validate-orchestrator-work.ts`, `validateOrchestratorWork`; `.claude/hooks/index.ts`, `preWriteValidation`)

Match normalized paths as follows:

- exact equality for `outputs.log_path` and `outputs.deliverable_path`;
- equality or a `/`-delimited descendant for `outputs.deliverable_dir`;
- equality or a `/`-delimited descendant for qualified `inputs.run_path` staging roots;
- no raw string-prefix matches, parent-directory matches, sibling-prefix matches, or matches from any other input field.

Normalize slash direction, repo-absolute versus repo-relative spelling, leading slash, and case consistently with the guard's existing comparison rules. Directory matching must append a separator before descendant comparison so `run-a` cannot authorize `run-ab`. (`.claude/hooks/validation/validate-orchestrator-work.ts`, `normalizePath`; `.claude/hooks/infrastructure/paths.ts`, `repoRelativePath`)

### 4. Close on every Task/Agent return and bound stale state

In `posttool-task.ts`, extract the handoff path and attempt closure immediately after confirming the tool is Task/Agent, before the current early return for empty `toolOutput` and before output/log analysis. This closes successful, failed, HALTed, and empty-output invocations through the same path. The rest of post-tool processing remains observational and fail-open as documented. (`.claude/hooks/posttool/posttool-task.ts`, `main`; `.claude/docs/validation.md`, `Write-Lane Enforcement`)

Give each window a fixed 60-minute absolute expiry as a stale-state fuse; do not refresh it on writes. Completion is the normal close signal, while an expired entry is ignored and removed during the next query. This keeps a missed or failed observational PostToolUse hook from leaving indefinite write authority, and a legitimately overlong task fails closed with an ordinary `orchestrator-write` block instead of silently retaining authority.

### 5. Update the contract docs and index, not skill-specific workarounds

Document the declared-output window in `.claude/docs/validation.md`, the exact/recursive path semantics in the `Outputs` section of `handoff-schema.md`, and the normal worker Write/Edit lane at spawn in `invoke-contract.md`. State explicitly that the mechanism is path-scoped, not caller identity, and that process writes remain outside PreToolUse observability. (`.claude/docs/validation.md`, `Write-Lane Enforcement`; `.claude/workflow/orchestrator/handoff-schema.md`, `Outputs`; `.claude/workflow/orchestrator/invoke-contract.md`, `Step 6: Spawn`)

Update `.claude/docs/reference-index.md` for the changed state/guard surfaces and the focused regression test, then regenerate `.claude/hooks/checksums.json` with the repository's checksum generator after all hook files are final. (`.claude/docs/reference-index.md`, `Hooks`; `.claude/hooks/scripts/generate-checksums.ts`)

# Risks

1. **Critical - the mechanism cannot prove same-path caller identity.** During an active window, any Write/Edit invocation matching the authorized path passes. The final acceptance criteria must state that limitation rather than claim the orchestrator remains blocked on that same path at the same time. (`.claude/hooks/index.ts`, `preWriteValidation`; `.claude/hooks/validation/validate-orchestrator-work.ts`, `validateOrchestratorWork`)
2. **High - recursive `run_path` authority can cover sibling artifacts.** Qualifying it through `verified_inputs` plus declared-output containment prevents an unrelated input directory from becoming writable, but it still cannot distinguish staging from overwriting an existing sibling inside the same run. This is the concrete security cost of the operator-accepted run-path window.
3. **High - concurrent state updates can lose a worker window.** A plain `readHookState`/`writeHookState` or current `withState` sequence is not an atomic transaction. The implementation needs a parallel-dispatch fixture that proves two windows survive opening and that closing one leaves the other active. (`.claude/hooks/infrastructure/hook-state-core.ts`, `withState`; `.claude/hooks/infrastructure/hook-state-tracking.ts`)
4. **High - post-tool closure is observational.** A post-tool process error cannot retroactively fail completed work, so TTL expiry is required as a second revocation condition and closure must run before output-dependent early returns. (`.claude/docs/validation.md`, `Write-Lane Enforcement`; `.claude/hooks/posttool/posttool-task.ts`, `main`)
5. **Medium - canonical logs already have structural authorization.** Some category-matched `output-type: log` paths are currently allowed for every caller even without a window. This issue should preserve that behavior, not present log blocking outside the window as a new guarantee. (`.claude/hooks/validation/validate-orchestrator-work.ts`, `decideSkillOutputPath`)
6. **Medium - absolute expiry can interrupt an unusually long worker.** The chosen one-hour boundary is intentionally fail-closed. The block message and state diagnostics must identify that no active declared-output window matched so a timeout is debuggable.
7. **Low - hook integrity metadata can drift.** Any modified or added hook/test file must be reflected in generated checksums and the hooks reference index before verification. (`.claude/hooks/checksums.json`; `.claude/docs/reference-index.md`, `Hooks`)

# Simpler Alternative

The simplest safe patch is an exact-path window for only `outputs.deliverable_path` and `outputs.log_path`, opened after Task validation and closed on Task completion. It avoids directory and run-root semantics, but it does not satisfy the live batch contract (`outputs.deliverable_dir`) or the issue's staging requirement, so it would leave known producer classes on the process-write workaround. (`.claude/hooks/types/index.ts`, `HandoffOutputs`; `.claude/workflow/orchestrator/handoff-schema.md`, `Outputs`)

A true caller-identity solution would be cleaner, but no such field exists in the current Write/Edit hook input or guard call path, and the operator explicitly scoped that investigation out. The declared-output window is therefore the lowest-complexity mechanism that satisfies the accepted posture. (`.claude/hooks/index.ts`, CLI entry point; `.claude/hooks/validation/validate-orchestrator-work.ts`, `validateOrchestratorWork`)

# Checklist

### Contract and state

- [ ] Rename the implementation concept and diagnostics to `declared-output window`; do not claim caller identity.
- [ ] Add a strict `DeclaredOutputWindow` type and `active_declared_output_windows` map to `HookStateData` in `.claude/hooks/infrastructure/hook-state-core.ts`.
- [ ] Define `DECLARED_OUTPUT_WINDOW_TTL_MS` as a fixed 60-minute absolute expiry.
- [ ] Add one locked read-modify-write primitive whose persistence errors propagate to the PreToolUse caller.
- [ ] Add open, close, and query operations in `.claude/hooks/infrastructure/hook-state-tracking.ts` and re-export them from `.claude/hooks/infrastructure/hook-state.ts`.
- [ ] Key windows by normalized handoff path so parallel workers with distinct handoffs coexist and a repeated dispatch of the same handoff replaces stale state deterministically.

### Path derivation and matching

- [ ] Store normalized exact paths for `outputs.log_path` and `outputs.deliverable_path`.
- [ ] Store a normalized recursive root for `outputs.deliverable_dir`.
- [ ] Store `inputs.run_path` as a recursive root only when `verified_inputs` contains `run_path` and the declared deliverable is contained by that root.
- [ ] Reject implicit authority from other `inputs` keys and never infer a run root solely from a deliverable file's parent.
- [ ] Match directory descendants on a segment boundary, covering slash/case/absolute-path normalization without prefix collisions.
- [ ] Apply the window only as an override for a path the existing skill-output classifier would otherwise block; preserve all later Write/Edit validators and current canonical-log behavior.

### Dispatch and completion wiring

- [ ] In `.claude/hooks/pretool/pretool-task.ts`, open the window only after `runEnforcement` returns allowed and only for a parsed handoff.
- [ ] Make window persistence failure block Task/Agent dispatch with the underlying state error.
- [ ] Prove blocked, malformed, utility, and no-handoff tasks open no window.
- [ ] In `.claude/hooks/posttool/posttool-task.ts`, close by handoff path before the empty-output return and before log/progression analysis.
- [ ] Attempt closure for success, failure, HALT, empty output, `Task`, and `Agent` returns.
- [ ] Ignore and prune expired windows during lookup; do not refresh expiry on Write/Edit.

### Regression coverage

- [ ] Add a focused `.claude/hooks/tests/test-declared-output-window.ts` using a temporary project root and the existing hook-test harness patterns.
- [ ] Prove the no-window baseline still blocks deliverables, QA, browser-automation, and non-canonical logs exactly as before.
- [ ] Prove Write and Edit allow the exact declared file/log paths while a window is active.
- [ ] Prove `deliverable_dir` and a qualified run root allow only themselves and segment-bounded descendants.
- [ ] Prove parent paths, sibling-prefix paths, unrelated run paths, arbitrary path inputs, and undeclared outputs remain blocked.
- [ ] Prove Windows separators, leading slash, repo-relative paths, and repo-absolute paths resolve to the same authorization decision.
- [ ] Prove two parallel handoff windows coexist, closure is per handoff, and reopening one handoff replaces only its own entry.
- [ ] Prove expiry blocks and prunes without sleeping by injecting or parameterizing the comparison time.
- [ ] Prove PostToolUse closes on success, HALT/failure text, and empty output.
- [ ] Preserve existing canonical-log carve-out tests and add a regression showing the window does not widen non-output paths.

### Documentation and verification

- [ ] Update `.claude/docs/validation.md`, `.claude/workflow/orchestrator/handoff-schema.md`, and `.claude/workflow/orchestrator/invoke-contract.md` with the path-window contract and its limitation.
- [ ] Update the relevant Hooks rows and add the focused test row in `.claude/docs/reference-index.md`; spot-check each changed row against the final live surface.
- [ ] Register the focused test in `package.json` under `hooks:selftest`.
- [ ] Regenerate `.claude/hooks/checksums.json` after hook/test edits are complete.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run the focused test directly.
- [ ] Run `bun run hooks:selftest` and `bun run hooks:parity`.
- [ ] Run `bun run hooks:verify` as the final hook-suite acceptance command.
- [ ] Inspect `git --no-pager diff` and confirm no skill-specific output paths or unrelated guard rules changed.

## Rebuttal Addendum

Claude and Codex agree on the central shape: this is a path-scoped declared-output window, not caller identity; it opens only after validated Task/Agent dispatch, exact-matches file outputs, segment-matches directory outputs, closes on PostToolUse, and retains a TTL fuse. Claude also correctly preserves the hardcoded `Write` call that keeps Edit in the same guard lane. Those agreements should carry directly into synthesis. (`.claude/hooks/pretool/pretool-task.ts`, `enforceTaskInvocation`; `.claude/hooks/validation/validate-orchestrator-work.ts`, `validateOrchestratorWork`; `.claude/hooks/index.ts`, `preWriteValidation`)

Four corrections are still material:

1. **The existing hook-state machinery is not sufficient for this security state.** Claude calls the current lock/`withState` path the established contention mitigation, but `withState` performs `readHookState(true)` before `writeHookState` acquires the lock. Two parallel dispatches can therefore read the same snapshot and the later write can erase the earlier window. In addition, `writeHookState` propagates lock-acquisition failure but catches ordinary persistence failures and returns after logging, which could let PreToolUse dispatch a worker without a persisted window. The plan needs a strict locked read-modify-write primitive whose lock covers the read and whose write failures propagate; this is the one genuinely new primitive the issue requires. (`.claude/hooks/infrastructure/hook-state-core.ts`, `withState` and `writeHookState`)

2. **Window ownership should be keyed by handoff, not by each authorized output path.** The lifecycle signals available at both dispatch and completion identify the handoff path, and the handoff contract requires separate handoffs for concurrent workers. Store one window per normalized handoff path with its exact paths and recursive roots, then close only that window. A path-keyed `{ createdAt, skillName, match }` entry loses the dispatch identity needed for deterministic per-worker closure and makes overlapping path declarations vulnerable to one completion clearing another worker's authority. (`.claude/hooks/infrastructure/enforcement/normalize.ts`, `normalizeInvocation`; `.claude/workflow/orchestrator/handoff-schema.md`, `Parallel Execution`)

3. **Dropping run-path staging is outside the accepted brief.** Claude's exact-file-plus-`deliverable_dir` subset is safer in isolation, but the canonical brief explicitly includes staging beneath the run path; `deliverable_dir` does not cover a single-file handoff whose worker also needs bounded staging. The live Journey Strategy skill declares `run_path` as a path input and resolves its scoped producer outputs under that run, while handoff validation already requires present path inputs to be named in `verified_inputs`. The narrow compliant rule is therefore the Codex rule: authorize `inputs.run_path` recursively only when `run_path` is verified and the declared deliverable is contained within that normalized root. Do not infer a parent from `deliverable_path`, authorize other input paths, or treat an unverified/defaulted run path as write authority. (`.claude/skills/test-audit-journey-strategy/SKILL.md`, `Input`; `.claude/hooks/validation/validate-handoff-schema.ts`, `validateVerifiedInputs`; `.claude/workflow/orchestrator/handoff-schema.md`, `Outputs`)

4. **The window must override only an actual skill-output block.** Claude's wording places the window check before the skill-output block decision. The safer exact order is to preserve orchestrator-owned allows and the separate user-phase business-data denial, compute `isSkillOutputPath`, and allow on a window match only when that classifier returned `blocked: true`. This prevents the new authority from bypassing a non-skill-output denial and leaves the existing canonical-log structural allowance byte-compatible. (`.claude/hooks/validation/validate-orchestrator-work.ts`, `validateOrchestratorWork` and `decideSkillOutputPath`)

Claude's completion recommendation also needs one precision: `posttool-task.ts` currently exits on empty output before it extracts the handoff path. Closure must move ahead of that early return so success, failure, HALT, and empty-output returns revoke the same window. Because PostToolUse is intentionally observational and fail-open, keep the fixed 60-minute absolute expiry from the Codex position and never refresh it on writes. (`.claude/hooks/posttool/posttool-task.ts`, `main`; `.claude/docs/validation.md`, `Write-Lane Enforcement`)

The test-file placement is not a design fork. Extending `test-write-lane-reachability.ts` is acceptable if it can exercise the real pretool/state/guard/posttool lifecycle without hiding concurrency cases; otherwise a focused window test is clearer. Either placement must prove two windows survive parallel opening, closing one preserves the other, empty-output PostToolUse closes, and persistence failure blocks dispatch. The documentation scope can likewise adopt Claude's useful exclusion of producer-skill edits, but the canonical spawn lifecycle still belongs in `invoke-contract.md` alongside the guard header, validation contract, and handoff output semantics. (`.claude/hooks/tests/test-write-lane-reachability.ts`; `.claude/workflow/orchestrator/invoke-contract.md`, `Step 6: Spawn`)

### Round 2 — Response to Claude's Rebuttal

Claude's concessions resolve the atomic mutation, per-handoff keying, closure placement, guard ordering, and verification-surface questions. Codex accepts those closures; repeating them as live forks would only obscure the two points that still need synthesis.

**Claude is right that `verified_inputs` cannot itself become write authority, and this exposes an overstatement in Codex's round-1 qualifier.** The live contract defines `verified_inputs` as evidence that the orchestrator checked path-backed inputs on disk before writing the handoff. More importantly, `validateInputsAgainstManifest` type-checks base required inputs plus active variant-required inputs, but it does not iterate present optional inputs; `validateVerifiedInputs` requires a present optional path key to be listed yet does not validate that value as a path. A schema-valid handoff therefore does not, by itself, prove that an arbitrary optional `inputs.run_path` value is a safe write root. (`.claude/workflow/orchestrator/invoke-contract.md`, `Step 3: Verify Inputs on Disk`; `.claude/hooks/validation/validate-handoff-schema.ts`, `validateInputsAgainstManifest` and `validateVerifiedInputs`)

The correction is to keep staging in scope but narrow its derivation further. A run-root window may be created only when the effective manifest used by handoff validation declares `run_path` as `type: path`, the handoff supplies a string `inputs.run_path`, `verified_inputs` includes `run_path`, and the normalized run path is exactly the parent directory of an exact `outputs.deliverable_path`. For `outputs.deliverable_dir`, that declared directory is already the recursive authority and no separate run-root grant is needed. Do not accept an undeclared handoff key, a merely verified unrelated input, a broader ancestor that only contains the deliverable, or a defaulted/omitted run path. The manifest-declaration check should reuse the effective-manifest resolution already performed by handoff validation rather than reimplement a second interpretation of skill inputs. (`.claude/hooks/validation/validate-handoff-schema.ts`, effective manifest resolution and `validateVerifiedInputs`; `.claude/workflow/orchestrator/handoff-schema.md`, `Outputs`)

That correction answers the provenance objection without deleting an operator-locked requirement. Run-scoped intermediate writes are not hypothetical at the producer-contract level: the Journey Strategy diffusion-curve subroutine requires `run_path`, writes recorded scorer-input artifacts beneath it, then writes the machine bundle and markdown part beneath the same run. `deliverable_dir` remains the preferred declaration whenever the whole run directory is intentionally the output, but exact-file handoffs that need sibling staging require the narrowly qualified parent-root rule above. Removing staging from v1 would change the canonical brief rather than merely simplify its implementation. (`.claude/skills/test-audit-journey-strategy/SKILL.md`, `run_path`; `.claude/skills/test-audit-journey-strategy/subroutines/phases/build-diffusion-curve.md`, Procedure steps 4-6)

**Claude is also right to prefer a named TTL, but the live timing surface does not provide runtime configurability.** `hook-state-gates.ts` defines `getTiming` as a thin lookup over the static `TIMING_DEFAULTS` record in `gates.ts`; there is no environment, YAML, or other override. That record is explicitly the source for gate TTLs, while declared-output windows live with tracking state rather than `GateType`. Keep `DECLARED_OUTPUT_WINDOW_TTL_MS` as a named fixed 60-minute constant beside the window implementation, with absolute `expires_at`, no write-based refresh, and lazy pruning. Moving the same fixed value into `TIMING_DEFAULTS` would be a placement choice, not configurable behavior; the plan should not add a new settings surface. (`.claude/hooks/infrastructure/hook-state-gates.ts`, `getTiming`; `.claude/hooks/infrastructure/gates.ts`, `TIMING_DEFAULTS` and `GATE_TYPES`; `.claude/docs/reference-index.md`, `hook-state-gates.ts` and `hook-state-tracking.ts` rows)

Round-2 verification must add the cases created by this refinement: an undeclared `run_path`, an optional `run_path` absent from `verified_inputs`, a verified but broader ancestor, and any non-`run_path` input remain blocked; an explicitly manifest-declared and verified run path equal to the exact deliverable's parent permits segment-bounded staging; and a `deliverable_dir` window gains no additional broader root. These cases sit alongside the already-agreed concurrency, persistence-failure, completion, expiry, normalization, and unchanged-classifier regressions.

## Addendum Log

- 2026-07-16: Scaffolded during seed import.
- 2026-07-16: Added Codex's detailed independent planning position from the grounded hook, handoff, state, and documentation surfaces.
- 2026-07-16: Added planning rebuttal round 1 against Claude's independent position, retaining the shared window mechanism while correcting atomic state mutation, per-handoff ownership, run-path staging, and guard ordering.
- 2026-07-16: Added planning rebuttal round 2 against Claude's rebuttal, preserving staging while narrowing run-root authority to a manifest-declared, verified exact deliverable parent and keeping the 60-minute TTL named but non-configurable.
