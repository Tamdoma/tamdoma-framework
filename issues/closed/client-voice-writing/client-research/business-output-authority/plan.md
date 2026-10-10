# Plan: business-output-authority

Debate: no. Synthesized directly from brief.md, design.md and the live checkout at `b2a54c474`.

## Read first

1. `docs/reference-index.md`, then `.claude/hooks/AREA.md` (temp-root rule: never spawn real hooks against the checkout cwd; `bun test` from repo root; `--isolate` selftest is authoritative).
2. `.claude/docs/validation.md` "Write-Lane Enforcement" (:63-71): windows authorize paths, not a caller identity; business denial runs before windows.
3. `.claude/workflow/orchestrator/handoff-schema.md` Outputs (:229-240).
4. `.claude/hooks/validation/business-write-gate.ts` `decideBusinessWrite` (:267-312), `resolveBusinessRealPath` (:127-228).
5. `.claude/hooks/validation/validate-orchestrator-work.ts` `resolveBusinessPathAccess` (:143-152), `validateWritePath` (:331-352, existing window lane needs `caller.agentId` at :342).
6. `.claude/hooks/pretool/declared-output-window.ts` (:18-34), `.claude/hooks/pretool/pretool-skill.ts` (:349-370, window opens only after enforcement allows).
7. `.claude/hooks/infrastructure/hook-state-core.ts` `DeclaredOutputWindow` (:89-95), `.claude/hooks/infrastructure/hook-state-tracking.ts` (:36, :45-75, :607-633).
8. `.claude/hooks/validation/validate-handoff-schema.ts` `validateHandoffEnvelope` (:1252-1291), `validateHandoffOutputs` (:1346-1356).
9. `.claude/hooks/validation/validate-write-lane-reachability.ts` (:64-124), `.claude/hooks/validation/validate-spec-path.ts` business catalog entry (:361-364).
10. Tests to copy patterns from: `.claude/hooks/tests/declared-output-window.test.ts` (temp root, fixture SKILL.md, `runPretool`, `runWriteLane` with `agent_id`, :180-268, :375-389, :493-546), `.claude/hooks/tests/business-write-process.test.ts`, `.claude/hooks/tests/write-lane-reachability.test.ts` (:157-175, :222-226), `.claude/hooks/tests/composition-spine.test.ts` (spine layout).
11. Lessons: `learnings/LESSONS.md` lines 52 (allowlist before `produces`), 75 (log_path needs `YYYY-MM-DD-` prefix in fixture handoffs), 85 (file-scoped `bun test` order leaks, trust `--isolate`), 166 (seed contract: workspace sentinel and conforming handoff paths before the code under test runs).

## Live facts the plan rests on

- F1. Today a business Write in any non-user phase is refused at `business-write-gate.ts:310-311` before any window is consulted (`validate-orchestrator-work.ts:336-339`).
- F2. `decideSpecPath('.spec/shared/business/voc/research.md')` already returns allowed (catalog `shared/business/.+`, `validate-spec-path.ts:361-364`). `checkSkillWriteLanes` with a fixture contract producing that path already returns zero violations, so reachability reports a lane runtime refuses. Probed with `bun -e` at `b2a54c474`.
- F3. No skill declares a `produces` path under `/.spec/shared/business/` today, so the live reachability scan is unaffected.
- F4. Bash PreToolUse runs only `pretool-bash-lease.ts`, which has no business logic. Bash business gating was removed in `79465165d` (2026-10-07, "Remove Bash PreToolUse enforcement surface"). `getBusinessOperation` returns null for Bash.
- F5. Dispatch-to-agent binding happens at PostToolUse (`posttool-skill.ts:112-130`), after a forked child has written, so a write cannot be tied to one specific agent at PreToolUse. The existing window lane uses "non-empty `agent_id` plus live window".
- F6. `.claude/hooks/tests/client-voice-spine.test.ts` does not exist on this branch, on `origin/main`, or in any sibling worktree. This leaf owns stage 1 and has no dependencies, so it creates the file.
- F7. `.claude/hooks/checksums.json` pins every changed hook and test file.

## Decisions

- D1. New handoff field `outputs.business_paths: string[]`, stored on the window as its own field `business_paths`. It is never merged into `exact_paths` or `directory_roots`. Result: a `log_path` or `deliverable_dir` that points into the business folder still grants nothing (the existing test at `declared-output-window.test.ts:493-546` stays green as proof), and the business root can never be a window root.
- D2. The `produces` check runs once, at Skill admission, inside handoff validation (`validate-handoff-schema.ts`). Each `business_paths` entry must classify as `declared` for `handoff.skill` (the worker for slot dispatches), or the handoff is refused with `handoff-business-path-invalid` or `handoff-business-path-undeclared`. A refused handoff opens no window (`pretool-skill.ts:349-356`). Write time trusts the window: it only holds admitted paths.
- D3. The allowance sits in `decideBusinessWrite` after the `rejected` (symlink, parent segment, lookalike, realpath escape) and `inside-from-client` denials and before the info-gathering branch. It allows when the caller has a non-empty `agentId` and a live window's `business_paths` contains the normalized path. New allowed reason `declared-business-output`. No phase name appears. Refusals keep the existing `user-phase-write` code and message text, so the existing process tests stay valid.
- D4. One shared pure helper in `business-write-gate.ts`, `classifyDeclaredBusinessPath(rawPath, produces)`, returns `declared`, `invalid` or `undeclared`. `invalid` means the path is not a file strictly inside the business root: the root itself, a trailing slash, `from-client/`, or any `resolveBusinessRealPath` status other than `inside-root`. `declared` means an exact match after `normalizeRepoRelative` with some `produces[].output_path_pattern`. Admission (D2) and reachability (D5) both call it.
- D5. Reachability gets the business lane in `evaluateLiveWriteLaneProbe`: a `declared-output` probe under the business root is allowed only when `classifyDeclaredBusinessPath(probe.path, probe.contract.produces)` is `declared`, otherwise `path-rejected` (`PATH_ALLOWLIST_REJECTED`). This one edit covers both research paths (fact-pool Taken). A directory pattern materializes to `<dir>/fixture.md`, which no `produces` entry matches, so it is rejected too.
- D6. The spec-path catalog entry stays unchanged. `decideSpecPath` has no skill input and already accepts every business path (F2). Skill-aware acceptance and rejection live in the D4 helper, used by reachability. Criterion 5 for `validate-spec-path.ts` is proved by a test that pins acceptance of `voc/research.md` and `facts/local.md`. The "reject undeclared" half is proved through the reachability evaluator. See note N2.
- D7. `DeclaredOutputWindow.business_paths` is optional in the persisted type, because a window opened before this change can still be live for up to 60 minutes after an update. A missing field means no business authority. `buildDeclaredOutputAuthority` always writes the field, `[]` when the handoff has none.
- D8. The two window matchers share one private live-window loop. `matchDeclaredOutputWindow` keeps its behavior. `matchDeclaredBusinessOutput(normalizedPath, now)` is new. Both prune expired windows the same way.
- D9. The spine file is created with stage 1 real and stages 2-6 as `test.todo` entries naming their owner leaves ("blocked: <leaf> unmerged"), so they report as todo, never as passed. No diagnostic stand-in exists for stage 1 (F6), so there is none to delete. If a sibling leaf lands the spine first with a stage-1 stand-in, the implementer deletes that stand-in on rebase.
- D10. `checksums.json` is regenerated once, in the last unit, with `.claude/hooks/scripts/generate-checksums.ts`.

## Notes for review

- N1. Brief line numbers have drifted from the live checkout (`validate-spec-path.ts:354-355` is now the partner.yaml entry, the business entry is :361-364). Design and intent are unaffected.
- N2. Brief criterion 5 expects `validate-spec-path.ts` to reject an undeclared business `produces` entry. A path-only validator cannot tell declared from undeclared. D6 puts that rejection in the skill-aware reachability lane instead of copying the gate's authority into spec-path.
- N3. Open limitation (brief criterion 3, Bash clause): no live surface refuses Bash writes or deletes to the business folder (F4). This leaf adds no Bash lane, because the allowance is reachable only through the Write/Edit adapter. Rebuilding Bash enforcement would mean restoring a surface `79465165d` removed on purpose, outside this leaf's owned surfaces and the locked design. Owner: operator or check, who decides whether a separate leaf restores it. The leaf records this. It does not claim the clause is proven.
- N4. Open limitation (identity): like the existing lane, the window authorizes paths for any forked caller (`agent_id` present), not one specific agent (F5). While a window is live, a concurrent forked worker could write that exact declared path. Other business paths stay refused.

## Interfaces

```ts
// types/index.ts and types/contracts.ts
interface HandoffOutputs { log_path: string; deliverable_dir?: string; business_paths?: string[] }
// HandoffObject.outputs gains business_paths?: string[]

// hook-state-core.ts
interface DeclaredOutputWindow { handoff_path; exact_paths; directory_roots; business_paths?: string[]; opened_at; expires_at }

// hook-state-tracking.ts
type DeclaredOutputAuthority = Pick<DeclaredOutputWindow, 'handoff_path' | 'exact_paths' | 'directory_roots' | 'business_paths'>;
export function matchDeclaredBusinessOutput(normalizedPath: string, now?: number): boolean;

// business-write-gate.ts
export type DeclaredBusinessPathClass = 'declared' | 'invalid' | 'undeclared';
export function classifyDeclaredBusinessPath(rawPath: string, produces: ProducesEntry[] | null): DeclaredBusinessPathClass;
interface DecideBusinessWriteInput { filePath; operation; agentId: string | null; targetExists?; content? }
// DecideBusinessWriteResult allowed reasons gain 'declared-business-output'

// validate-handoff-schema.ts error codes
// handoff-business-path-invalid: outputs.business_paths[i] <path> is not a file inside /.spec/shared/business/ (from-client, root, directory and symlink paths are refused)
// handoff-business-path-undeclared: outputs.business_paths[i] <path> is not in <skill> produces
```

## Units

### Wave 1

- U1. Window and handoff type.
  - Owns: `.claude/hooks/types/index.ts`, `.claude/hooks/types/contracts.ts`, `.claude/hooks/infrastructure/hook-state-core.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts`, `.claude/hooks/pretool/declared-output-window.ts`, `.claude/hooks/tests/declared-output-window.test.ts`.
  - Does: D1, D7, D8. The builder copies `outputs.business_paths` normalized into `business_paths`. `matchDeclaredBusinessOutput` is added.
  - Tests: real `pretool-skill.ts` dispatch with a fixture skill whose `produces` lists `/.spec/shared/business/voc/research.md` and `/.spec/shared/business/facts/local.md`. A handoff listing one path opens `business_paths == [that path]`. A handoff listing two opens both. In both cases `exact_paths` holds only the log path, and neither `directory_roots` nor `business_paths` contains `.spec/shared/business`. The builder unit test asserts `business_paths: []` when the handoff has none. `matchDeclaredBusinessOutput` matches only a live, exact entry and ignores `exact_paths`.
  - Shared test resource: none (own temp root). Prerequisites: none.

### Wave 2

- U2. Gate allowance and shared helper.
  - Owns: `.claude/hooks/validation/business-write-gate.ts`, `.claude/hooks/validation/validate-orchestrator-work.ts` (pass `caller.agentId` into `decideBusinessWrite`, nothing else), `.claude/hooks/tests/business-write-process.test.ts`.
  - Does: D3, D4.
  - Fail-first: write the allowed-case test first and run it at base, where it is refused with `user-phase-write`. Record that output in the worker log, then implement.
  - Tests, all through real hooks in the temp root, with phase set to `information-architecture` to show no phase name is needed:
    - Real Skill dispatch, then a Write with `agent_id` to the declared path: allowed.
    - Same skill writing `brand/voice.md`: refused with `user-phase-write`.
    - The declared path with no `agent_id`: refused.
    - The declared path after `closeDeclaredOutputWindow`: refused.
    - A symlinked `voc/` component created after dispatch: refused before the allowance (`symlink-component`).
    - A window opened directly with a `from-client/` path in `business_paths`: refused (ordering proof).
    - Existing AC2 and AC4 tests unchanged and green.
    - `classifyDeclaredBusinessPath` cases for declared, undeclared, root, trailing slash, from-client and parent segment.
  - Shared test resource: none. Prerequisites: U1.

### Wave 3

- U3. Admission refusal.
  - Owns: `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/tests/validate-handoff-schema.test.ts`.
  - Does: D2. Validation runs inside `validateHandoffOutputs`.
  - Tests:
    - A handoff whose skill `produces` lacks the listed business path fails with `handoff-business-path-undeclared`.
    - `from-client/x`, the bare root, a trailing-slash dir and a non-string entry fail with `handoff-business-path-invalid`.
    - A declared path passes.
    - A handoff without `business_paths` is unchanged.
  - Shared test resource: none. Prerequisites: U2 (helper), U1 (type).
- U4. Reachability and spec-path lane.
  - Owns: `.claude/hooks/validation/validate-write-lane-reachability.ts`, `.claude/hooks/tests/write-lane-reachability.test.ts`, `.claude/hooks/tests/validate-spec-path.test.ts`.
  - Does: D5, D6.
  - Fail-first: the from-client `produces` case passes reachability at base (F2) and must turn red to green.
  - Tests:
    - A fixture contract producing `voc/research.md` and `facts/local.md` has no violations.
    - A contract producing `from-client/x.md` or a business directory gets `PATH_ALLOWLIST_REJECTED`.
    - `evaluateLiveWriteLaneProbe` on a business path missing from the contract's `produces` returns `path-rejected`.
    - `decideSpecPath` accepts both research paths.
    - The live scan stays clean.
  - Shared test resource: none. Prerequisites: U2.

### Wave 4

- U5. Spine stage 1, docs, checksums.
  - Owns: `.claude/hooks/tests/client-voice-spine.test.ts` (new), `.claude/docs/validation.md`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/hooks/checksums.json`.
  - Does: D9, D10.
  - Stage 1 runs real `pretool-skill.ts` then real `index.ts` in its own temp root, with a fixture skill and handoff declaring `voc/research.md`. One Write is allowed. A Write to `brand/voice.md` is refused, as is a dispatch whose handoff declares an undeclared path. Stages 2-6 are `test.todo` with owners from the design table.
  - Shared test resource: none. Prerequisites: U1-U4.

## Docs checklist

- `.claude/docs/validation.md` "Write-Lane Enforcement": add one sentence saying admitted `outputs.business_paths` grant exact business-file authority to forked callers after the from-client and symlink denials. Update the reachability sentence to say business `produces` entries are reachable only when declared exactly.
- `.claude/workflow/orchestrator/handoff-schema.md` Outputs table and :240: add a `business_paths` row (exact files under `/.spec/shared/business/`, each in the skill's `produces`, never a directory). Add one line on exact-file authority.
- No other agent or human doc is affected. Skill `produces` entries belong to voc-research-step and local-area-facts.

## Done-criteria proof

Run every command from the worktree root.

| # | Proof command | Failure it catches | Size | Rerun when |
|---|---|---|---|---|
| 1 | `bun test --isolate .claude/hooks/tests/business-write-process.test.ts` | allowance missing, placed after a phase branch, or ignoring the window | seconds | business-write-gate, validate-orchestrator-work, hook-state-tracking or declared-output-window changes |
| 2 | same file plus `bun test --isolate .claude/hooks/tests/validate-handoff-schema.test.ts` | voice.md or a closed/no-agent write allowed, undeclared handoff admitted | seconds | U2 or U3 files change |
| 3 | `bun test --isolate .claude/hooks/tests/business-write-process.test.ts .claude/hooks/tests/declared-output-window.test.ts` | from-client or symlink checked after the allowance, info-gathering or project-init regression, log_path/deliverable_dir granting business authority. Bash clause: not provable, see N3 | seconds | U1 or U2 files change |
| 4 | `bun test --isolate .claude/hooks/tests/declared-output-window.test.ts` | window missing a declared path, extra path, or business root as root | seconds | U1 files change |
| 5 | `bun test --isolate .claude/hooks/tests/write-lane-reachability.test.ts .claude/hooks/tests/validate-spec-path.test.ts` | false-green reachability for from-client, directory or undeclared business entries, spec-path regression | seconds | U4 files or any SKILL.md `produces` change |
| 6 | `bun run hooks:selftest` | stage 1 not real, stage 2-6 counted as passed, cross-file regressions | minutes | any unit lands, before handoff to check |
| all | `bun run hooks:typecheck`, then configured checks `parity`, `contracts`, `test` | type drift from the new fields, stale checksums, contract or parity breaks | minutes | after U5 and after any repair |

No live model run and no outside call is needed. This leaf is not slow-run. Restart boundary: each wave ends green on its own unit tests. A failed later wave restarts at that wave, not at U1.

## Credentials

None. The design names no variable, and `akrogon status business-output-authority` reports no `Missing:` lines.

## Implementation notes (2026-10-08)

- I1. The configured `test_changed` command runs only `hooks:parity` and `contracts:verify`. Workers also run their own unit's test file with `bun test --isolate <file>` from their worktree root, for red and green evidence. A runs the criterion proofs and `checks`. Refines the proof table.
- I2. `checksums.json` is checked by no configured check (only `generate-checksums.ts` writes it). Units U1-U4 leave it alone, and U5 regenerates it once. Refines D10.
- I3. Fixture `log_path` values in new tests use the `YYYY-MM-DD-` filename prefix (LESSONS line 75). Refines U1, U2 and U5 tests.
