# Planning Brief

Imported seed: `issues/open/identity-blind-artifact-write-guard.md`
Status: Synthesized — awaiting approval to advance to implementation planning.

## User Intent Snapshot

- Requested change: Make the `orchestrator-write` guard identity-aware so spawned producer workers can write their own declared deliverable/log paths with the normal `Write`/`Edit` tools, while the orchestrator stays blocked from skill output paths.
- Outcome sought: Workers executing a validated handoff write `outputs.deliverable_path`/`log_path` (and staging beneath their run path) through the hook-observed tool lane instead of the process-write workaround.
- Why this matters now: Since the `mandated-artifact-lanes` update (2026-07-15), every producer worker in every consumer repo hits the block on its next artifact write and independently rediscovers the connector-lane workaround, which bypasses PreToolUse observability entirely.
- Constraints and exclusions: The orchestrator block on skill output paths must remain intact. No weakening of the guard for the orchestrator half. The accepted mechanism posture is a declared-handoff-path allowlist with a dispatch-to-completion window recorded in hook state — operator-accepted with the known caveat that the window is path-scoped, not true caller identity.
- Decision trigger: Two consecutive real runs (diffusion-curve phase 2026-07-16 and the curve re-issue amendment) had to land every markdown artifact through bun process writes.

## Observed Symptom

Since the `mandated-artifact-lanes` framework update (2026-07-15), the guard blocks the `Write` tool on workspace deliverable and log paths for ALL callers — including the spawned producer workers its own header names as the intended writers. Pre-update the guard never actually fired on hook stdin due to a `tool_name`/`toolName` field mismatch; the update fixed the plumbing and exposed the identity-blindness.

## Expected Behavior

The guard consults a **declared-output window**: while a validated handoff's dispatch-to-completion window is active, writes to that handoff's declared output paths (exact `outputs.deliverable_path`/`log_path`, descendants of `outputs.deliverable_dir`, and qualified staging beneath the run path) pass through the normal `Write`/`Edit` tool lane. Outside any window, and for all undeclared paths at all times, the block is byte-identical to today. The mechanism is path-scoped, not caller identity: during an active window, an orchestrator write to the same declared path is indistinguishable from the worker's and also passes — an operator-accepted limitation, stated plainly, never claimed otherwise.

## Violated Intent

The hook enforces the opposite of its documented ownership model for the worker half: the party that owns the write lane is blocked from it, and the sanctioned workaround (spawning bun processes to write markdown) bypasses the very hook layer that is supposed to observe artifact writes.

## Broken Systemic Contract

`validate-orchestrator-work.ts` (and the PreToolUse wiring in `.claude/hooks/index.ts` that invokes it) evaluates only the target path, not the caller identity (orchestrator vs spawned worker with a validated handoff naming that path in `outputs`). Repair: record the validated handoff's declared output paths as a hook-state window at Task dispatch, consult that window in the guard as an override of the skill-output block only, and close it at Task completion with a TTL backstop.

## Scope

- `.claude/hooks/infrastructure/hook-state-core.ts` — new `DeclaredOutputWindow` type, `active_declared_output_windows` map on `HookStateData`, and one new strict atomic locked read-modify-write primitive.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — open/close/query window operations, re-exported via `hook-state.ts`.
- `.claude/hooks/pretool/pretool-task.ts` — open the window after `runEnforcement` returns allowed for a parsed handoff.
- `.claude/hooks/validation/validate-orchestrator-work.ts` — consult the window as an override of a `blocked: true` result from `isSkillOutputPath` only.
- `.claude/hooks/posttool/posttool-task.ts` — close the window by handoff path before the empty-output early return.
- `.claude/hooks/index.ts` — NO change; the `preWriteValidation` hardcoded `'Write'` call site (line 146) is load-bearing (it routes Edit through the same lane) and stays untouched.
- Regression coverage in `.claude/hooks/tests/` plus checksum/index/verification surfaces.
- Documentation: guard header comment, `.claude/docs/validation.md`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/docs/reference-index.md`.

## Non-Goals

- No weakening of the orchestrator block on deliverables/logs/qa/browser-automation paths.
- Open item 16 (registry category log segments `logs/administration/...` vs legacy `logs/admin/...`) is explicitly out of scope; it stays an open item and gets its own issue if needed.
- No pursuit of a true host-supplied caller-identity signal; the operator accepted the window-allowlist posture instead.
- No live end-to-end worker proof as an acceptance gate; fixture tests close the issue.
- No general configurability surface for the window TTL; no new settings mechanism.
- No changes to producer skill docs (they never documented the connector-lane workaround) and no changes to unrelated guard rules or skill-specific output paths.

## Deliverables

- Declared-output window mechanism: hook-state map keyed by normalized handoff path, opened at validated Task/Agent dispatch, consulted by the Write/Edit guard, closed at Task completion, with a fixed 60-minute absolute TTL fuse.
- One new strict atomic hook-state mutation primitive whose lock covers the read and whose persistence failures propagate (window open failure blocks dispatch).
- Regression tests covering the full allow/block matrix, concurrency, closure, expiry, and normalization cases.
- Documentation updates retiring the connector-lane workaround and documenting the declared-path allow rule, its path-scoped (not identity) limitation, and the `verified_inputs` write-authority overload.
- Regenerated `.claude/hooks/checksums.json` and updated `.claude/docs/reference-index.md` Hooks rows.

## Inputs Reviewed

- Seed report: `issues/open/identity-blind-artifact-write-guard.md`.
- Worker-side evidence cited by the seed: lane notes in `.spec/workspaces/strategy/logs/test/test-audit-journey-strategy/2026-07-16-diffusion-curve.md` and `2026-07-16-curve-reissue-amendment.md` (not re-read; workspace runtime artifacts).
- Both consultant positions plus two rebuttal rounds each in `planning/claude.md` and `planning/codex.md`.

## Findings

- `validateOrchestratorWork` early-returns `{ allowed: true }` for any `toolName !== 'Write'` (`validate-orchestrator-work.ts`), but the wiring in `.claude/hooks/index.ts` `preWriteValidation` invokes it with the literal `'Write'` for every routed call, so Edit is governed through the same lane.
- The guard's own comment concedes the gap: "This grants structural contract authority only; hook input carries no caller identity." (`validate-orchestrator-work.ts`, inside `decideSkillOutputPath`).
- The live guard order is: `isOrchestratorAllowedPath` → a separate `user-phase-write` denial on the `.spec/shared/business/` root → `isSkillOutputPath` classification. The window must override only a `blocked: true` skill-output result, or a declared output under the business root would bypass an unrelated denial (`validate-orchestrator-work.ts`, `validateOrchestratorWork`).
- `withState` is not an atomic transaction: it calls `readHookState(true)` before `writeHookState` acquires the exclusive lock, so two concurrent dispatches can read the same snapshot and the later write discards the earlier window. `writeHookState` additionally swallows ordinary persistence failures as best-effort after lock acquisition (`hook-state-core.ts`, `withState` / `writeHookState`).
- `posttool-task.ts` `main` drains and exits before any handoff parsing when `toolOutput` is empty; window closure must be attempted ahead of that early return (`posttool-task.ts`, `main`).
- Every valid handoff carries `outputs.log_path` plus exactly one of `outputs.deliverable_path` or `outputs.deliverable_dir`; batch `work.items` requires the directory form (`validate-handoff-schema.ts`; `types/index.ts`, `HandoffOutputs`).
- `verified_inputs` is read-verification provenance by its own error text ("orchestrator must verify inputs before writing handoff (Step 1.5)"); `validateInputsAgainstManifest` type-checks required inputs but does not validate present optional inputs as paths, so a schema-valid handoff does not by itself prove an optional `inputs.run_path` is a safe write root. Handoff validation resolves the effective manifest once (line ~1185) — the run-root qualifier reuses that resolution rather than reimplementing input interpretation (`validate-handoff-schema.ts`).
- `getTiming` in `hook-state-gates.ts` is a plain lookup over the static `TIMING_DEFAULTS` record in `gates.ts` with no environment/YAML override; a named timing key adds placement, not configurability (`gates.ts:19-28`, `hook-state-gates.ts:19`).
- The Journey Strategy diffusion-curve subroutine requires `run_path`, writes scorer-input artifacts beneath it, then the bundle and markdown part beneath the same run — run-scoped staging is real at the producer-contract level (`.claude/skills/test-audit-journey-strategy/subroutines/phases/build-diffusion-curve.md`).

## Judge Synthesis

Both consultants converged through two rebuttal rounds on the mechanism's entire skeleton; each conceded real defects to the other on live-code evidence. What follows merges the surviving positions.

**Settled by convergence (no forks):** per-handoff window keying (`active_declared_output_windows` keyed by normalized handoff path, entries carrying original path, normalized `exact_paths`, `directory_roots`, `opened_at`, `expires_at`); a new strict atomic locked read-modify-write primitive in `hook-state-core.ts` scoped to window operations, with propagating persistence failures that block dispatch; opening only after `runEnforcement` returns allowed for a parsed handoff (utility/no-handoff/blocked/malformed dispatches open nothing); guard override only of a `blocked: true` `isSkillOutputPath` result, preserving the user-phase business-root denial, all downstream validators, and the canonical-log carve-out byte-compatibly; closure in posttool by handoff path before the empty-output early return, covering success/failure/HALT/empty for both `Task` and `Agent`; segment-bounded directory matching through the guard's single `normalizePath`; absolute never-refreshed expiry with lazy pruning; the untouched hardcoded `'Write'` call site; docs on four surfaces plus reference-index and checksum regeneration; `hooks:selftest`/`hooks:parity`/`hooks:verify` as the verification ladder.

**Fork 1 — run-path staging (resolved: Codex's round-2 narrowed rule, plus Claude's documentation and negative-fixture requirements).** Claude's round-1 attempt to defer staging was an unauthorized scope reduction — staging is in the brief's own outcome, expected behavior, and deliverables. Codex's round-2 self-correction answers Claude's provenance objection: `verified_inputs` alone is insufficient because optional inputs are not validated as paths. Merged rule: a run-root window is created only when ALL hold — the effective manifest used by handoff validation declares `run_path` as `type: path`; the handoff supplies a string `inputs.run_path`; `verified_inputs` includes `run_path`; and the normalized run path is exactly the parent directory of an exact `outputs.deliverable_path`. For `deliverable_dir` handoffs the declared directory is already the recursive authority; no separate run-root grant. No parent inference from `deliverable_path`, no authority from other input keys, no broader ancestors, no unverified/defaulted run path. The `verified_inputs` write-authority overload must be documented explicitly in the handoff-schema and validation docs, and each qualifier gets a dedicated negative fixture.

**Fork 2 — TTL constant shape (resolved: Codex).** Claude proposed a `getTiming('declared_output_window_ttl_ms') || 60-min` named timing for host-convention fit. Live code shows `getTiming` is a static-record lookup with no runtime override, and `TIMING_DEFAULTS` is documented as the gate-TTL source while windows are tracking state, not a `GateType`. A timing key would add no configurability — placement only. Merged: `DECLARED_OUTPUT_WINDOW_TTL_MS` as a named fixed 60-minute constant beside the window implementation in `hook-state-tracking.ts`, absolute `expires_at`, no write-based refresh, lazy prune on lookup. Claude's convention concern is honored by the constant being named and colocated with its consumers.

**Test placement (capability criterion, both agreed):** a focused `.claude/hooks/tests/test-declared-output-window.ts` is elected, because the matrix requires the full pretool/state/guard/posttool lifecycle plus concurrency and persistence-failure cases that would bloat `test-write-lane-reachability.ts` beyond its classification focus. Registered in `package.json` under `hooks:selftest`; existing reachability tests stay as the unchanged-classifier regression proof.

**Rejected alternative (named by both):** pure structural authority extending the canonical-log carve-out to deliverables for all callers at all times — simpler, but deletes the orchestrator block in all but name, which the constraints forbid.

## Decision

Implement the declared-output window exactly as merged above: per-handoff hook-state windows opened at validated dispatch through a new strict atomic mutation primitive, consulted in the guard solely as an override of a `blocked: true` skill-output classification, closed at posttool ahead of the empty-output return, with a fixed named 60-minute absolute TTL. Path authority: exact `log_path`/`deliverable_path`, segment-bounded descendants of `deliverable_dir`, and the four-condition qualified run-root for exact-file handoffs needing staging. All forks are resolved; no user choice remains. The phase awaits operator approval to advance to implementation planning.

## Detailed Checklist

### Workstream 1 — State contract and atomic primitive

- [ ] Add `DeclaredOutputWindow` type and `active_declared_output_windows: Record<string, DeclaredOutputWindow>` (keyed by normalized handoff path) to `HookStateData` in `.claude/hooks/infrastructure/hook-state-core.ts`; entries carry original handoff path (diagnostics), normalized `exact_paths`, normalized `directory_roots`, `opened_at`, `expires_at`.
- [ ] Add one strict atomic locked read-modify-write primitive in `hook-state-core.ts` whose lock covers the read and whose persistence errors propagate; document explicitly that this departs from the file's best-effort write posture and is scoped to window open/close only.
- [ ] Define `DECLARED_OUTPUT_WINDOW_TTL_MS` as a named fixed 3,600,000 ms constant beside the window operations; absolute expiry, never refreshed on writes.
- [ ] Add open/close/query operations in `.claude/hooks/infrastructure/hook-state-tracking.ts`, re-exported through `.claude/hooks/infrastructure/hook-state.ts`, matching existing tracker placement.
- [ ] Re-dispatch of the same handoff path replaces only its own entry; lookup ignores and prunes expired entries.

### Workstream 2 — Path derivation and matching

- [ ] Store normalized exact paths for `outputs.log_path` and `outputs.deliverable_path`; a normalized recursive root for `outputs.deliverable_dir`.
- [ ] Run-root qualification (all four required): manifest-declared `run_path` of `type: path` via the effective-manifest resolution already performed by handoff validation; string `inputs.run_path` present; `run_path` listed in `verified_inputs`; normalized run path exactly equals the parent directory of the exact `outputs.deliverable_path`. No run-root grant for `deliverable_dir` handoffs.
- [ ] Reject authority from any other input key, parent inference from `deliverable_path`, broader ancestors, and unverified/defaulted run paths.
- [ ] Match directory descendants only on a `/`-delimited segment boundary (`run-a` must not authorize `run-ab`); reuse the guard's own `normalizePath` — one normalizer, imported, covering slash direction, repo-absolute vs relative, leading slash, and case.

### Workstream 3 — Dispatch and completion wiring

- [ ] In `.claude/hooks/pretool/pretool-task.ts`, open the window after `runEnforcement` returns `allowed: true` and only when `invocation.handoffPath` and `invocation.handoff` are both present; before `writeHookSpecificOutput`/`exitAllow`.
- [ ] Window persistence failure blocks Task/Agent dispatch with the underlying state error.
- [ ] Blocked, malformed, utility, and no-handoff dispatches open no window; `Task` and `Agent` share one code path via existing normalization.
- [ ] In `.claude/hooks/validation/validate-orchestrator-work.ts`, compute the existing classification unchanged; apply the window only when `isSkillOutputPath` returned `blocked: true`; all downstream Write/Edit validators still run after an override.
- [ ] In `.claude/hooks/posttool/posttool-task.ts`, extract the handoff path and close its window immediately after the Task/Agent tool-name check, before the empty-`toolOutput` early return and before log/progression analysis.
- [ ] Leave `preWriteValidation`'s hardcoded `'Write'` call site untouched (`.claude/hooks/index.ts:146`).
- [ ] Block messages/diagnostics say "no active declared-output window matched" so TTL expiry is debuggable; never claim caller identity.

### Workstream 4 — Regression coverage

- [ ] New focused `.claude/hooks/tests/test-declared-output-window.ts` on the existing hook-test harness with a temporary project root; register in `package.json` under `hooks:selftest`.
- [ ] No-window baseline: deliverables, QA, browser-automation, and non-canonical logs block exactly as today.
- [ ] In-window allows: Write and Edit on exact declared file/log paths; segment-bounded descendants of `deliverable_dir`; qualified run-root staging siblings.
- [ ] In-window blocks: undeclared sibling paths, parent paths, sibling-prefix paths (`run-a` vs `run-ab`), arbitrary path-valued inputs, unrelated run paths.
- [ ] Run-root negative fixtures (one per qualifier): manifest-undeclared `run_path`; `run_path` absent from `verified_inputs`; verified run path that is a broader ancestor (not exact parent) of the deliverable; deliverable outside the run root; non-`run_path` verified input; `deliverable_dir` handoff gains no extra root.
- [ ] Lifecycle: window cleared after posttool (success, failure/HALT text, empty output, `Task` and `Agent`); TTL expiry blocks and prunes with injected/parameterized comparison time (no sleeps); no refresh on writes.
- [ ] Concurrency: two parallel handoff windows both survive opening; closing one preserves the other; re-dispatch replaces only its own entry; persistence failure blocks dispatch.
- [ ] Normalization: Windows separators, leading slash, repo-relative and repo-absolute spellings resolve to one authorization decision.
- [ ] Preservation: canonical-log structural carve-out unchanged; user-phase business-root denial unchanged (a declared output under `.spec/shared/business/` still blocks); Edit-lane coercion unchanged; existing `test-write-lane-reachability.ts` still green.

### Workstream 5 — Documentation and verification

- [ ] Update the guard's header comment to describe the declared-output window and its path-scoped (not identity) limitation.
- [ ] Update `.claude/docs/validation.md` (Write-Lane Enforcement), `.claude/workflow/orchestrator/handoff-schema.md` (Outputs — exact/recursive semantics plus the explicit `verified_inputs` write-authority overload note), and `.claude/workflow/orchestrator/invoke-contract.md` (Step 6: Spawn — normal worker Write/Edit lane); state that process writes remain outside PreToolUse observability.
- [ ] Update `.claude/docs/reference-index.md` Hooks rows for changed state/guard surfaces and the new test; spot-check each changed row against the final live surface.
- [ ] Regenerate `.claude/hooks/checksums.json` via `.claude/hooks/scripts/generate-checksums.ts` after all hook/test edits are final.
- [ ] Verify: `bun run hooks:typecheck`, the focused test directly, `bun run hooks:selftest`, `bun run hooks:parity`, `bun run hooks:verify`; inspect `git --no-pager diff` for no skill-specific output paths or unrelated guard-rule changes.

## Acceptance Criteria

- A spawned worker with a validated handoff can `Write`/`Edit` its declared `outputs.deliverable_path`/`log_path`, segment-bounded descendants of `outputs.deliverable_dir`, and (when all four run-root qualifiers hold) staging beneath its run path, without the `orchestrator-write` block firing, for the duration of the dispatch-to-completion window.
- Outside any active window, and for all undeclared paths at all times, the block behavior is byte-identical to today — including the canonical-log carve-out, the user-phase business-root denial, and the Edit-lane coercion.
- No claim of same-path orchestrator isolation during an active window is made anywhere (code comments, docs, diagnostics); the path-scoped limitation is stated plainly.
- Window open failure blocks dispatch; window closure occurs for success, failure, HALT, and empty-output returns; expired windows are ignored and pruned.
- The connector-lane (bun process) workaround is no longer required for producer markdown artifacts, and the four documentation surfaces name the declared-path Write lane instead.
- Hook fixture tests cover the full matrix above and pass under `bun run hooks:verify`; checksums and reference-index rows reflect the final surfaces; no live end-to-end worker run is required to close.

## Done Means

A producer worker's next artifact write lands through the normal `Write` tool under hook observation; outside its window the orchestrator remains blocked from skill output paths exactly as today.

## Grounding Anchors

- `.claude/docs/reference-index.md` — index lookup for hooks surfaces (read, partial: Skills and Hooks sections; other sections not relevant).
- `.claude/hooks/validation/validate-orchestrator-work.ts` — live guard; classification order, `normalizePath`, canonical-log carve-out, "no caller identity" comment.
- `.claude/hooks/index.ts` — `preWriteValidation` wiring, hardcoded `'Write'` call site, hook stdin contract.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `HookStateData`, `withState`/`writeHookState` non-atomicity and best-effort write posture.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — tracker placement precedent (`pending_log_reads`, `setLastTaskArtifact`).
- `.claude/hooks/infrastructure/hook-state-gates.ts` / `.claude/hooks/infrastructure/gates.ts` — `getTiming`/`TIMING_DEFAULTS` static-lookup contract and gate TTL precedent.
- `.claude/hooks/pretool/pretool-task.ts` — dispatch enforcement point (`enforceTaskInvocation`/`runEnforcement`).
- `.claude/hooks/posttool/posttool-task.ts` — completion hook, empty-`toolOutput` early return.
- `.claude/hooks/validation/validate-handoff-schema.ts` — outputs XOR contract, `verified_inputs` provenance semantics, effective-manifest resolution.
- `.claude/hooks/tests/test-write-lane-reachability.ts`, `.claude/hooks/scripts/generate-checksums.ts`, `.claude/hooks/checksums.json` — verification surfaces.
- `issues/.scripts/lifecycle.ts` — `parseIssuesConfig` / phase resolution used across this planning phase.
- `issues/config.yaml` — grounding configuration.

## Doc/Code Tensions

- The guard's header documents an ownership model ("paths that should only be written by Task subagents") that its implementation cannot enforce directionally — it blocks all callers. This is the issue itself and a live doc-vs-code tension inside `validate-orchestrator-work.ts`; the docs workstream resolves it by documenting the window honestly.
- The seed says the guard is invoked "for Write/Edit"; live `validateOrchestratorWork` early-returns for non-`Write` tool names, but `.claude/hooks/index.ts` hardcodes `'Write'` at the call site, so Edit is governed anyway. Resolved vocabulary: the guard governs the Write/Edit hook lane via a coerced tool name, not per-tool dispatch. The call site is load-bearing and stays.
- The brief's earlier expected behavior described same-path orchestrator blocking during worker execution; the accepted mechanism has no caller signal and cannot deliver it. Resolved vocabulary: this issue provides a `declared-output window`, not caller identity; same-path isolation inside an active window is not an enforceable acceptance claim, and the brief now says so.
- The brief names `outputs.deliverable_path` and `log_path`, while the live handoff contract also supports the mutually exclusive `outputs.deliverable_dir` form. The path matrix covers exact files plus segment-bounded directory descendants.
- `verified_inputs` is defined by live code and `invoke-contract.md` as read-verification provenance; this plan gives it a second, narrowly qualified write-authority meaning for `run_path` only. The overload must be documented in `handoff-schema.md` and `validation.md`, and optional inputs are not path-validated by `validateInputsAgainstManifest`, which is why the four-condition qualifier (manifest declaration, presence, verification, exact-parent containment) is required rather than verification alone.
- `TIMING_DEFAULTS` is a static record with no runtime override; a named timing key would signal configurability that does not exist. The window TTL is therefore a named constant colocated with the window implementation, not a `TIMING_DEFAULTS` entry.
- `.claude/docs/reference-index.md` row for `validate-orchestrator-work.ts` matches live behavior; no index drift observed this phase.

## Addendum Log

- 2026-07-16: Imported from seed `issues/open/identity-blind-artifact-write-guard.md`; slug shortened to `guard-caller-identity` per the three-word slug rule.
- 2026-07-16: Planning grill round 1 — operator locked the window-allowlist mechanism posture, scoped item 16 out, scoped docs updates in, and set fixture-tests-only acceptance.
- 2026-07-16: Planning synthesis — merged both consultant positions plus two rebuttal rounds each; resolved run-path staging via Codex's four-condition qualified run-root with Claude's documentation and negative-fixture requirements, and the TTL as a named fixed constant per the live `TIMING_DEFAULTS` evidence; elected a focused window test file. No forks remain; awaiting approval.
