# Implementation Brief

Status: Synthesized — awaiting approval to become execution-ready.

## Inherited Intent Snapshot

- Requested change: Implement the declared-output window decided in `planning/plan.md` — per-handoff hook-state windows opened at validated Task/Agent dispatch, consulted by the Write/Edit guard solely as an override of a `blocked: true` skill-output classification, closed at completion, with a fixed 60-minute absolute TTL.
- Execution outcome sought: A spawned producer worker's next artifact write lands through the normal `Write`/`Edit` tool lane under hook observation; outside any window, and for all undeclared paths, block behavior is byte-identical to today.
- Why this implementation matters now: Every producer worker currently rediscovers the unobserved bun-process connector-lane workaround on its next artifact write.
- Constraints and exclusions: Orchestrator block on skill output paths stays intact; path-scoped window, never a caller-identity claim; no TTL configurability; fixture-tests-only acceptance; `.claude/hooks/index.ts` untouched.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The one authorized new piece of machinery is the strict atomic state primitive the planning brief mandates.
- Execution trigger: Operator approval of this synthesized brief (`I-synth → I-ready`).

## Implementation Scope

- `.claude/hooks/infrastructure/hook-state-core.ts` — `DeclaredOutputWindow` type, `active_declared_output_windows` on `HookStateData`, extracted lock-free read/persist internals, new `mutateHookStateStrict`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `DECLARED_OUTPUT_WINDOW_TTL_MS`, open/close/query window operations over pre-normalized inputs; re-exported through `.claude/hooks/infrastructure/hook-state.ts`.
- `.claude/hooks/validation/validate-handoff-schema.ts` — extract and export the effective-manifest resolution and the variant-activation predicate for reuse by the authority builder.
- `.claude/hooks/pretool/pretool-task.ts` — path-authority builder consuming the validated invocation; window open after `runEnforcement` allows.
- `.claude/hooks/validation/validate-orchestrator-work.ts` — window consult inside the `skillCheck.blocked` branch only; `declared_output_window: 'none-matched'` emit meta on non-match.
- `.claude/hooks/posttool/posttool-task.ts` — hoist handoff-path extraction above the empty-output early return; fail-open close.
- `.claude/hooks/tests/test-declared-output-window.ts` — new focused test registered in `package.json` `hooks:selftest`.
- Docs: guard header, `.claude/docs/validation.md`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/docs/reference-index.md` Hooks rows; `.claude/hooks/checksums.json` regenerated last.

## Non-Goals

- No change to `.claude/hooks/index.ts`, including the load-bearing hardcoded `'Write'` at the `preWriteValidation` call site.
- No weakening of `isOrchestratorAllowedPath`, the user-phase business-root denial, or the canonical-log carve-out.
- No general capability registry, configurable TTL, caller-token protocol, new enforcement rule, or second manifest-interpretation path.
- No case-folding layer on top of the guard normalizer; matching semantics are exactly the normalizer's output semantics.
- No changes to legacy state writers (`withState`, `writeHookState` call sites) or their best-effort posture.
- No producer-skill doc changes; no live end-to-end worker run as an acceptance gate.

## Deliverables

- Strict atomic hook-state mutation primitive with lock-covered read, propagating persistence failures, and recovery behavior that cannot re-enter the lock.
- Declared-output window operations (open/close/query) with absolute TTL, lazy lock-checked pruning, and same-key replacement.
- Single authority builder deriving exact paths, directory roots, and the four-condition active-declaration run-root.
- Guard override wired at exactly one insertion point; pretool open with fail-closed dispatch; posttool close with fail-open narrow catch.
- Focused regression suite covering the full planning Workstream-4 matrix plus the synthesis-added cases (recovery no-deadlock, prune race, both concurrency proofs).
- Updated documentation, reference-index rows, and regenerated checksums; full verification ladder green.

## Judge Synthesis

Both consultants converged on the skeleton: strict primitive built from extracted lock-free internals rather than nesting `writeHookState`; open after `runEnforcement` returns allowed, guarded on `invocation.handoffPath && invocation.handoff` from the enforcement envelope; guard consult only inside the `skillCheck.blocked` branch; posttool hoist of handoff-path extraction above the empty-output return with a narrow fail-open catch around the close call only (Codex adopted Claude's narrow-catch shape in rebuttal); one exported effective-manifest resolution; guard-normalizer-everywhere with the tracking module accepting pre-normalized inputs; specific pretool diagnostic emitted then rethrown into the existing fail-closed catch, never converted to a success-shaped result; the focused test file, docs surfaces, and verification ladder from the planning brief.

**Fork 1 — concurrency proof shape (resolved: merged, both tests).** Claude argued two real child processes cannot deterministically prove the lost-update fix — the scheduler may serialize them and the test would pass even against plain `withState`. Codex argued sequential mutations plus a simulated stale snapshot never exercise the real cross-process lock. Both objections are correct about the other's single test; neither test alone satisfies the acceptance criterion. Merged: the suite carries both — a deterministic in-process interleaving case proving the strict primitive preserves both windows where a `withState`-style stale-snapshot write drops one (the semantic regression pin), and a two-child-process contention case against one temporary state file proving real lock coverage and liveness (both handoff keys survive; reuses the spawned-hook and temporary-`CLAUDE_PROJECT_DIR` fixture patterns).

**Fork 2 — case handling in window matching (resolved: Codex).** Claude inferred case-insensitive matching from the classifier's `i`-flagged patterns. Live code refutes the inference: the guard's `normalizePath` lowercases only for the repo-root prefix test and preserves case in its output, so the classifier's case tolerance is a property of its regexes, not of the normalizer. Adding lowercase comparison would widen write authority on case-sensitive filesystems (authorizing a genuinely different file) and would invent a second normalization policy. Merged: exact-path equality and segment-bounded directory comparison operate byte-for-byte on the normalizer's output; the normalization fixture pins slash direction, repo-absolute/relative, leading-slash, and case behavior to the live function. A case-variant write stays blocked — fail-safe, and debuggable via the none-matched diagnostic.

**Fork 3 — strict-read recovery (resolved: Claude's shape, satisfying Codex's requirement).** Both identified that `readHookState`'s corrupted-primary recovery calls the public locking writer, so a strict transaction invoking it while holding the lock self-deadlocks (stalls the 5s lock timeout, gets swallowed, returns `{}` — a silent state wipe). Codex required recovery through the unlocked persister; Claude required no recovery write at all inside the strict transaction, since the transaction's own persist writes the healed state under the same lock moments later. Claude's shape is adopted as simpler and equally lock-safe: the shared lock-free reader parses primary, falls back to backup parse, performs no recovery write; legacy `readHookState` keeps its current recovery behavior unchanged. A recovery-path no-deadlock test is mandatory.

**Fork 4 — expired-entry pruning race (resolved: Codex, adopted).** A query observing an expired key and a later strict mutation deleting it is a time-of-check/time-of-use race: a concurrent re-dispatch can replace the key with a fresh window between observation and deletion, and the stale prune would remove the live window. Merged: pruning re-reads and re-checks the entry's current `expires_at` under the strict lock before deleting; a deterministic transaction-level test covers the re-dispatch race.

**Fork 5 — manifest-resolution placement (resolved: Codex).** Claude offered a fallback of moving run-root derivation inside the validator if the resolution proved entangled. Rejected: exactly one placement — extract the inline effective-manifest selection from `validateHandoffSchema` into one exported helper, and reuse (or extract) the existing variant-condition predicate so the authority builder accepts base required/optional declarations plus only *active* variant declarations. Both consultants converged in rebuttal on active-variant qualification: a `run_path` declared only in a variant whose `when` clause does not match this handoff confers no write authority.

**Settled details from rebuttals:** the posttool close normalizes the extracted handoff path with the guard normalizer before calling close, so open and close address the same record; the pretool open emits a specific `declared-output-window` failure before rethrowing; window entries store original handoff path for diagnostics plus normalized `exact_paths`/`directory_roots`, `opened_at`, absolute `expires_at`.

## Ordered Execution Structure

Each step leaves `hooks:typecheck` and the existing suite green.

### Step 1 — State layer (`hook-state-core.ts`)

- [x] Add `DeclaredOutputWindow` (`handoff_path`, `exact_paths: string[]`, `directory_roots: string[]`, `opened_at: number`, `expires_at: number`) and optional `active_declared_output_windows?: Record<string, DeclaredOutputWindow>` to `HookStateData` (additive; the interface carries an index signature).
- [x] Extract the unlocked persist body from `writeHookState` (dir-ensure → backup → temp write → atomic rename, cache invalidation) into a private helper; `writeHookState` keeps its locking, best-effort catch, and behavior byte-identical.
- [x] Extract a lock-free disk reader: primary parse → backup parse fallback → empty; **no recovery write**; includes the `pending_log_read` migration and routing-key deletions so both read paths share one interpretation.
- [x] Add `mutateHookStateStrict(fn)`: `acquireLock()` (throw on failure) → lock-free read → `fn(state)` → unlocked persist that **propagates** failures → release in `finally`. Document explicitly that this departs from the file's best-effort posture and is scoped to declared-output-window operations.

### Step 2 — Window operations (`hook-state-tracking.ts`)

- [x] `DECLARED_OUTPUT_WINDOW_TTL_MS = 3_600_000` beside the operations; absolute expiry, never refreshed.
- [x] `openDeclaredOutputWindow(normalizedHandoffPath, entry, now?)` and `closeDeclaredOutputWindow(normalizedHandoffPath)` via `mutateHookStateStrict`; same-key open replaces only that entry.
- [x] `matchDeclaredOutputWindow(normalizedPath, now?)`: uncached read (`readHookState(true)`), ignores expired entries; exact paths by string equality, directory roots by `candidate === root || candidate.startsWith(root + '/')`; no case folding beyond the normalizer's own output.
- [x] Lazy pruning of observed-expired keys runs as a separate strict mutation that re-checks the entry's current `expires_at` under the lock before deleting (Fork 4).
- [x] All inputs pre-normalized by callers; the tracking module never imports the guard. Re-export the public operations and type through `hook-state.ts`; update its state-shape header once.
- [x] Optional `now` parameters exist so TTL tests inject time instead of sleeping.

### Step 3 — Authority builder and manifest export

- [x] Extract the inline effective-manifest selection (subroutine inputs, else parent skill manifest) from `validateHandoffSchema` into one exported `resolveEffectiveInputManifest`; call it from both schema validation and the builder — one interpretation, no fallback placement.
- [x] Reuse or extract the variant-condition predicate from `validateInputsAgainstManifest` so declaration checks accept base `required`/`optional` entries plus only active-variant entries.
- [x] Pure builder (beside the pretool adapter): exact `outputs.log_path` and `outputs.deliverable_path`; recursive root for `outputs.deliverable_dir`; run-root only when ALL four hold — active manifest declaration of `run_path` as `type: path`, string `inputs.run_path` present, `run_path` in `verified_inputs`, normalized run path exactly equals the parent of the exact `deliverable_path`. No run-root for `deliverable_dir` handoffs, no parent inference, no other input keys, no broader ancestors.
- [x] All paths normalized with the guard's exported `normalizePath` at this boundary.

### Step 4 — Dispatch open (`pretool-task.ts`)

- [x] In `enforceTaskInvocation`, after `if (!result.allowed) exitBlock(...)` and before `writeHookSpecificOutput`/`exitAllow`: when `invocation.handoffPath && invocation.handoff`, build authority and open the window.
- [x] On open failure: `emit` a specific `declared-output-window` error, then rethrow into the existing catch → `exitBlock` (fail-closed dispatch; never success-shaped).
- [x] Utility, no-handoff, blocked, and malformed dispatches open nothing; `Task` and `Agent` share the normalized lane.

### Step 5 — Guard consult (`validate-orchestrator-work.ts`)

- [x] Single insertion inside the existing `if (skillCheck.blocked)` branch of `validateOrchestratorWork`: `matchDeclaredOutputWindow(normalizePath(filePath))`; on match `return { allowed: true }` (downstream `preWriteValidation` validators still run).
- [x] `isOrchestratorAllowedPath`, the user-phase business-root denial, and the canonical-log carve-out evaluate first, untouched.
- [x] On non-match, existing `formatBlockMessage` fires unchanged; extend emit meta with `declared_output_window: 'none-matched'` (message text unchanged). Diagnostics never claim caller identity.

### Step 6 — Completion close (`posttool-task.ts`)

- [x] Hoist `taskPrompt`/`extractHandoffPathFromText` above the empty-`toolOutput` early return; normalize the extracted path with the guard normalizer; call `closeDeclaredOutputWindow` inside a narrow log-only try/catch around the close call alone, then continue the existing analysis flow unchanged (fail-open closure; absolute TTL is the recovery fuse).
- [x] Closure covers success, failure/HALT text, and empty output, for both `Task` and `Agent`.

### Step 7 — Tests, docs, checksums, verification

- [x] `.claude/hooks/tests/test-declared-output-window.ts` on the existing harness with a temporary project root; register in `package.json` `hooks:selftest` without reordering unrelated tests. Full matrix in `## Regression Checklist`.
- [x] Docs: guard header (declared-output window, path-scoped limitation); `.claude/docs/validation.md` Write-Lane Enforcement; `.claude/workflow/orchestrator/handoff-schema.md` (exact/recursive output semantics plus the explicit `verified_inputs` write-authority overload note); `.claude/workflow/orchestrator/invoke-contract.md` Step 6 Spawn (normal worker Write/Edit lane; process writes remain outside PreToolUse observability).
- [x] `.claude/docs/reference-index.md` Hooks rows for the five changed hook surfaces plus the new test; spot-check each changed row against the final live surface.
- [x] Regenerate `.claude/hooks/checksums.json` after the final TypeScript edit.
- [x] Ladder: `bun run hooks:typecheck` → focused test directly → `bun run hooks:selftest` → `bun run hooks:parity` → `bun run hooks:verify`; finish with `git --no-pager diff` and `git --no-pager diff --check` inspecting scope discipline (no `index.ts` change, no unrelated guard rules).

## Risks

1. **Critical — lock recursion / silent state wipe in strict recovery.** A strict read via public `readHookState(true)` on a corrupted primary re-enters the lock through the recovery write, stalls the 5s timeout, and falls through to empty state. Mitigation: the no-recovery-write lock-free reader (Fork 3) plus a mandatory corrupted-primary no-deadlock test.
2. **Critical — stale-cache authorization after close.** An ordinary cached read in the guard could honor a closed window for up to `CACHE_TTL_MS`. Mitigation: `readHookState(true)` in the query plus an open→match→close→immediate-block test.
3. **High — prune deleting a live re-dispatched window.** Mitigation: lock-covered `expires_at` re-check before deletion (Fork 4) plus the race test.
4. **High — authority widening via inactive manifest variants or case folding.** Mitigation: active-variant predicate reuse (Fork 5) with a dedicated negative fixture; byte-exact matching on normalizer output (Fork 2) with the normalization fixture.
5. **High — sibling-prefix authorization.** `run-a` must not authorize `run-ab`: slash-bounded root comparison with equal-root, descendant, sibling-prefix, parent, and mixed-separator cases.
6. **Medium — posttool hoist regressing progression analysis.** The hoist moves live code; `test-write-lane-reachability.ts` and the parity suite prove no drift.
7. **Medium — checksum/index staleness.** Regenerate checksums only after the final TypeScript edit; spot-check reference-index rows last.
8. **Medium — diagnostics overclaim.** All comments, docs, and messages say "declared-output window"; never caller identity.

## Review Addendum

### QA Findings

1. **Resolved blocking — checksum staleness.** The first independent checksum recomputation found stale entries for `infrastructure/hook-state.ts` and `pretool/declared-output-window.ts`. The implementation pass regenerated `.claude/hooks/checksums.json`; a second independent SHA-256 pass confirmed all 201 manifest-listed hook TypeScript files match and no in-scope runtime/test file is omitted.
2. **Non-blocking verification gap — unrelated aggregate baseline failure.** The current `hooks:selftest`/`hooks:verify` rerun reaches five failures in `.claude/hooks/tests/test-merge-docs-scripts.ts` because stamped `issues/.scripts/classify-merged-issue-roots.ts` now requires `input.deliverableProof`. The same five cases fail in the control root, and neither that script nor its test is in this issue's diff. The pre-regeneration aggregate ladder passed, checksum regeneration changed no TypeScript, and the fresh issue-scoped evidence remains green: typecheck, focused 16-case suite, write-lane reachability, hook runtime/syntax, parity 32/32, libraries, mojibake, and image checks.
3. **Advisory evidence correction — function-size surface.** The Babel AST rerun reproduced `posttool-task.ts` `main` at 183 lines, but the 54-line new test callback is the user-phase/business-browser test, not the persistence-failure test. `AQ-SIZE-01` is corrected below; the advisory exceedance and smallest remedy are otherwise unchanged.

### QA Checklist

- [x] Contract compliance, target-file coverage, non-goals, and execution order checked against the live worktree.
- [x] Strict recovery, cache bypass, stale-prune recheck, same-key replacement, and both concurrency proofs verified.
- [x] Active-variant authority, exact/root boundaries, normalizer case semantics, business-root precedence, and no caller-identity claim verified.
- [x] PostToolUse success/failure/HALT/empty closure and unchanged downstream progression behavior verified.
- [x] Documentation, reference-index rows, package registration, final checksums, and `.claude/hooks/index.ts` diff-empty constraint verified.
- [x] Quality Self-Check inventory, dependency edges, reported exceedances, non-applicable/not-measured bases, and below-threshold function samples reviewed.
- [x] No missed implementation file, overscoped behavior, new redundant path, naming/placement drift, or unresolved issue-scoped regression found.
- [ ] Repository-wide aggregate rerun is fully green; the five reproduced `test-merge-docs-scripts.ts` baseline failures above remain outside this issue's scope.

## Regression Checklist

- [x] No-window baseline: deliverables, QA, browser-automation, and non-canonical logs block exactly as today.
- [x] In-window allows: Write and Edit on exact declared file/log paths; segment-bounded descendants of `deliverable_dir`; qualified run-root staging siblings.
- [x] In-window blocks: undeclared siblings, parents, sibling-prefix paths, arbitrary path-valued inputs, unrelated run paths, declared paths under `.spec/shared/business/` (business-root denial preserved).
- [x] Run-root negative fixtures, one per qualifier: manifest-undeclared `run_path`; declared only in an inactive variant; absent from `verified_inputs`; broader-ancestor run path; deliverable outside the run root; non-`run_path` verified input; `deliverable_dir` handoff gains no extra root.
- [x] Lifecycle: closure after success, failure/HALT text, empty output, on both `Task` and `Agent`; TTL expiry blocks and prunes with injected time; no refresh on writes; re-dispatch replaces only its own entry.
- [x] Concurrency (both proofs, Fork 1): deterministic in-process stale-snapshot interleaving showing strict preserves both windows where `withState`-style write drops one; two child processes contending on one temp state file with both handoff keys surviving.
- [x] Strict-primitive safety: open-then-close in one process (no self-deadlock); corrupted-primary recovery under strict lock (no deadlock, no state wipe, backup honored); deterministic persistence failure via a directory occupying the fixed `<statePath>.tmp` path → dispatch blocked; prune re-check race.
- [x] Normalization: Windows separators, leading slash, repo-relative and repo-absolute spellings resolve to one decision; case behavior matches the live normalizer exactly (no folding).
- [x] Preservation: canonical-log carve-out unchanged; Edit-lane coercion unchanged; `.claude/hooks/index.ts` diff-empty; `test-write-lane-reachability.ts` and full parity suite green.

## Rollout Notes

- Single-repo hook change; no migration. The optional `active_declared_output_windows` field is additive — existing state files parse unchanged, and stale windows self-expire via the absolute TTL even if a close is missed.
- If a defect ships, reverting the guard-consult insertion (Step 5) restores today's block behavior instantly while leaving inert state entries to expire.

## Done Means

A producer worker's next artifact write lands through the normal `Write` tool under hook observation, the full focused matrix plus the existing suites pass under `bun run hooks:verify`, and outside its window the orchestrator remains blocked from skill output paths exactly as today.

### Quality Self-Check

Assessed inventory: TypeScript/cross-language band — `.claude/hooks/infrastructure/hook-state-core.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts`, `.claude/hooks/infrastructure/hook-state.ts`, `.claude/hooks/pretool/declared-output-window.ts`, `.claude/hooks/pretool/pretool-task.ts`, `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/validation/validate-orchestrator-work.ts`, `.claude/hooks/posttool/posttool-task.ts`, and `.claude/hooks/tests/test-declared-output-window.ts`; structured generated/config band — `.claude/hooks/checksums.json` and `package.json`; Agent Markdown band — `.claude/docs/reference-index.md`, `.claude/docs/validation.md`, `.claude/workflow/orchestrator/handoff-schema.md`, and `.claude/workflow/orchestrator/invoke-contract.md`. Measurement used `git diff --numstat`, direct line counts for the two untracked files (81 and 470 lines), a Babel TypeScript AST decision/depth/size/parameter scan, `rg` reference enumeration for every new export, the focused fixture wall time, and manual diff/clone/Markdown contradiction review. Direct dependency edges created by the diff are tracking → strict state core, authority builder → shared manifest/normalizer/state APIs, guard and PostToolUse → window facade operations, `package.json` → focused test, and reference/docs rows → those live surfaces; no clone family was intentionally created.

- AQ-COMPLEXITY-01 — medium — Complexity — `buildDeclaredOutputAuthority` measured cyclomatic 11 by the AST/manual decision-point rules versus the advisory 10 soft band (McCabe/NIST): four value-selection ternaries, the run-root branch, and its five required short-circuit qualifiers. The score is justified by the contract's explicit four-condition authority gate; the smallest promoted remedy would split manifest declaration resolution from run-root path qualification.
- AQ-COMPLEXITY-02 — high — Complexity — `posttool-task.ts` `main` measured cyclomatic 39 versus the hard band above 15; this is pre-existing orchestration complexity, but the diff adds the handoff-close `if` plus its narrow `catch`. The smallest promoted remedy would extract the completion-close operation, while preserving dynamic-import and fail-open behavior; no automatic refactor was made because the item is advisory and the plan requires a narrow insertion.
- AQ-NESTING-01 — medium — Nesting — `posttool-task.ts` `main` measured maximum lexical control-flow depth 7 versus 4; the new close block is at depth 2 and did not increase the existing maximum. The smallest promoted remedy is the same close-operation extraction, with the rest of the pre-existing nesting left outside this issue.
- AQ-SIZE-01 — medium — Function size — `posttool-task.ts` `main` measured 183 physical lines and the new user-phase/business-browser test callback measured 54 versus the 50-line advisory threshold; all other new/changed standalone functions were at most 50 lines. The smallest promoted remedies are extracting completion close and splitting the combined user-phase/browser fixture.
- AQ-COGNITIVE-01 — low — Readability — Sonar cognitive complexity was not measured because no compatible analyzer is installed; the smallest optional analyzer is `eslint-plugin-sonarjs`. Manual review found no new multi-mode flag API or ambiguous state transition.
- AQ-DUPLICATION-01 — low — DRY — numeric duplicate-line density was not measured because no clone analyzer is installed; `jscpd` is the smallest optional analyzer. Manual diff review found no clone family meeting 100 tokens and 10 lines and no re-inlined single-source constant.
- AQ-MAINTAINABILITY-01 — low — Maintainability — Visual Studio rebased MI was not measured because Halstead Volume inputs were not produced; the smallest optional analyzer is a TypeScript Halstead/MI metrics tool. Typecheck, focused fixtures, full selftest, parity, and aggregate verification all passed.
- AQ-DEADCODE-01 — low — Dead code — `rg` reference enumeration found zero unused new files, dependencies, state members, or exports: every window operation/type/helper is consumed by live code, the focused suite, or the facade's intentional public contract. No package dependency was added.
- AQ-CHURN-01 — low — Churn/elegance — no qualifying copied block, information-free comment, or unsupported representable state was found. The one-call `openDeclaredOutputAuthority` boundary is retained because it owns the required specific diagnostic and propagation contract; the design otherwise uses the fewest new state and authority elements required by the plan.
- AQ-MARKDOWN-01 — low — Agent Markdown — always-loaded context and skill-body size limits are not applicable to this diff because no always-loaded context file or `SKILL.md` changed. The four edited contract/index documents keep existing heading structure and use one authoritative detail at each owning surface; the full verification suite found no machine-parsed text or lifecycle drift.
- AQ-SPEED-01 — low — Execution speed — no implementation timing budget was declared. The focused 16-case suite completed in about 2.2 seconds and aggregate `hooks:verify` completed in about 30 seconds; qualitative hot-loop review found only bounded active-window/root scans and no repeated parsing or I/O inside a new unbounded nested loop.
- AQ-SIGNATURE-01 — low — Signature width — all new functions declare at most three parameters, meeting the advisory threshold; dimension not otherwise applicable to this diff.

## Grounding Anchors

- `.claude/hooks/infrastructure/hook-state-core.ts` — `HookStateData`, `acquireLock`/`writeHookState`/`readHookState`/`withState` contracts, recovery-write hazard, fixed temp path.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — tracker placement and API style for the window operations.
- `.claude/hooks/validation/validate-orchestrator-work.ts` — classification order, exported `normalizePath` case semantics, `decideSkillOutputPath`, insertion point.
- `.claude/hooks/validation/validate-handoff-schema.ts` — inline effective-manifest selection, `validateInputsAgainstManifest` variant-activation predicate.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` — `normalizeInvocation` populating `handoffPath`/`handoff`.
- `.claude/hooks/pretool/pretool-task.ts` — `enforceTaskInvocation` fail-closed catch, open insertion point.
- `.claude/hooks/posttool/posttool-task.ts` — empty-output early return, hoist target.
- `.claude/hooks/types/index.ts` — `NormalizedInvocation.handoffPath`/`handoff`.
- `.claude/hooks/tests/harness/` and `.claude/hooks/tests/test-hook-runtime-overhead.ts` — spawned-hook and temporary-project fixture patterns.
- `package.json` — `hooks:selftest` registration point, `hooks:verify` ladder.
- `.claude/hooks/scripts/generate-checksums.ts` — checksum regeneration.
- `issues/.scripts/lifecycle.ts` — phase resolution for this synthesis pass.

## Doc/Code Tensions

- Claude's rebuttal-era claim that window matching should be case-insensitive (inferred from the classifier's `i`-flagged regexes) diverged from live code: the guard's `normalizePath` preserves case in its output, lowercasing only the repo-root prefix comparison. Resolved: matching is byte-exact on normalizer output (Fork 2); the classifier's case tolerance belongs to its regexes, not the normalizer.
- `readHookState`'s corrupted-primary recovery path writes through the public locking writer — safe standalone, self-deadlocking under an already-held lock. Live behavior confirmed this synthesis: the failed recovery is swallowed and returns empty state. Resolved by the no-recovery-write strict reader (Fork 3); legacy behavior intentionally unchanged.
- Inherited from planning (still binding): the `verified_inputs` write-authority overload must be documented in `handoff-schema.md` and `validation.md`; the guard header's ownership-model claim is resolved by documenting the window honestly; the window is path-scoped, never caller identity.

## Addendum Log

- 2026-07-16: Scaffolded during seed import.
- 2026-07-16: Implementation synthesis — merged both independent positions and rebuttals; resolved concurrency proof as both deterministic and cross-process tests, case handling to live normalizer semantics (Codex), strict-read recovery as no-recovery-write (Claude), lock-checked prune re-validation (Codex), and single exported manifest resolution with active-variant qualification (Codex). No forks remain; awaiting approval.
- 2026-07-16: Implementation pass — completed the declared-output-window code, focused/full verification ladder, documentation/index updates, checksum regeneration, and advisory Quality Self-Check; awaiting mandatory QA reviewer bookkeeping.
- 2026-07-16: Mandatory QA reviewer pass — verified the implementation and regression matrix, repaired and independently rechecked stale checksums, corrected `AQ-SIZE-01` evidence, and recorded the unrelated five-case aggregate baseline failure; no issue-scoped blocking finding remains.
