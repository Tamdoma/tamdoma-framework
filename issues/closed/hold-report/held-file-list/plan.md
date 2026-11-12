# Plan: held-file-list

Scope: hook state gains `held_files`, a strict-owned top-level map of normalized path → held entry. Two writers feed it (the commit funnel and the phase-record sweep), one pruning reader computes the live list, four print points plus a reader command surface it. `printHolds` goes. What holds, what commits, progression and every block are unchanged.

## Decisions

- D1 — One state field. `HookStateData.held_files?: Record<string, HeldFileEntry>` in `hook-state-core.ts`, preserved by `preserveStrictOwnedState` (same clause shape as `step_commits`: copy when defined, delete when absent). `HeldFileEntry = { kind: 'file' | 'root'; reason: string; step: string; skill: string; commit_key: string; held_at: number; missing_at?: number }`. `kind: 'root'` covers both unproven roots and failed-enumeration facts (the reason distinguishes them); `missing_at` is the "shown once" flag.

- D2 — One pure transform `applyHeldFiles(state, entries, replace)` in `step-commit.ts`. `entries` carry `{ path, kind, reason, step, skill, commit_key }`; the transform normalizes each path, drops empty/blocklisted ones, creates `state.held_files` lazily, sets `held_at` only on first insert, and never deletes entries (the reader prunes). `replace: true` rewrites reason/step/skill/commit_key on a re-hold; `replace: false` skips paths already present. `recordHeldFiles(args)` is the impure wrapper (`mutateHookStateStrict` + `Date.now()`).

- D3 — Replace direction (resolves the ordering conflict the design leaves implicit): `commitStepOutputs` writes with `replace: true`; the sweep writes with `replace: false`. Rationale: at advance/checkpoint the sweep runs before the phase commit, so the commit's `replace` restores real hold reasons on paths it holds, while paths it does not hold (committed clean, or swept records of other phases) keep 'commit pending at phase close' as evidence until liveness drops them. At auto-advance the dispatch commit already ran at completion, so the sweep must not trample its reasons; add-if-absent gives exactly that. Design/brief conflict note for review: the design line "commitStepOutputs replaces that reason when it holds" reads the direction the same way; 'commit pending' is itself a reason, so the sweep is the writer that must not replace.

- D4 — `commitStepOutputs` keeps its signature and never-throws contract. The `enabled` check moves above `try` (early return cannot reach a `finally` write). `holds`/`heldPaths`/normalized `unproven` are hoisted above `try` and accumulated through the existing body; a `finally` calls `recordHeldFiles` only when holds or roots are non-empty, so every exit — `duplicate`, `nothing-changed`, `held`, `committed`, every `git-failure` including the outer catch — leaves its facts. A failed root enumeration records the root itself as kind `root` with reason `<caller reason>; enumeration failed: <git error>` before returning. The record write's own failure is caught and warned on stderr, never changing the outcome (a throw inside `finally` would falsify the result line and can wedge the posttool caller).

- D5 — The sweep lives in `deleteBlueprintPhaseRecords` (covers `decide`, `resolveGateTransition`, posttool `checkedProgression`). Inside the same state the callback already holds — no second lock, no git — for each deleted dispatch record it computes `commitSourcesFor(record, resolveStepOutputs(blueprintHandoffForRecord(record)))` and applies the transform with `replace: false`, reason 'commit pending at phase close', step = `record.work_identity?.phase ?? handoff.phase`, skill = `record.skill`, commit_key = `dispatch:${key}:${record.opened_at}` (the record's own commit key; the phase-close key does not exist inside the sweep and the phase commit replaces it where it holds). Frozen files become `file` entries, unproven roots become `root` entries. Guard: `loadGitConfig().enabled` (no git call). The deleted-keys return and every other deletion are unchanged.

- D6 — Reader `readLiveHeldFiles(): { entries: HeldFileEntry[]; lines: string[] }` in `step-commit.ts`, exported through the `hook-state` facade. It snapshots `held_files`, runs two batched git calls outside the lock (`gitStatusPorcelain` over all paths + new `gitLsFilesTracked` in `git-ops.ts`: `git ls-files -- <paths>`), computes a verdict per entry, applies drops/marks inside one strict mutation guarded on entry identity (reason, commit_key, held_at unchanged), and returns lines for kept entries. Verdicts: file — exists && tracked && clean → drop; !exists && untracked && no porcelain line → missing-once (first read marks `missing_at`, second drops); everything else keeps. Root — !exists → missing-once; exists && no reported path under it → drop; else keeps. `exists` uses `fs.existsSync(resolveRepoPathField)`-equivalent resolution. Line format: `held: <reason> — <path> (step <step>, skill <skill>, commit <key>)` plus ` (missing)` when `missing_at` set; roots print identically (kind stays in the entry). Git failure → keep entries unpruned, still returned. Runnable command: `bun .claude/hooks/scripts/held-files.ts` prints `lines` to stdout, nothing when empty, exit 0.

- D7 — Print points. (a) `advance-phase.ts` `main()`: in the `advanced` case after the commit tail, `for (const line of readLiveHeldFiles().lines) process.stdout.write(line + '\n')`. (b) `takeCompletionNotices` appends `readLiveHeldFiles().lines` only when pending notices exist (a bare call stays `[]`, so notices-only drains and prompt routing are untouched); the reader is lazy-`require`d inside the function since step-commit already imports hook-state-tracking. (c) `userprompt-controls.ts`: `handleCheckpoint` and `handleCheckpointOverride` read `controls.readLiveHeldFiles().lines` after a resolved transition and fold the lines into the single `additionalContext` write. (d) `admin-project-status/SKILL.md` Process names the reader command for restart checks.

- D8 — Orchestrator doc: `.claude/workflow/orchestrator/invoke-contract.md` gains one line naming the held-list relay points (advance-phase stdout, the completion notice, the checkpoint resolution output) and the reader command. `printHolds` and its stderr `held:` lines are deleted; kept `[step-commit]` stderr lines (committed, nothing changed, already committed, git failure) are untouched — `effort-evidence-reconcile.test.ts` and `phase-advance-replays.test.ts` `[step-commit]` assertions still hold.

## Read-first paths

- `.claude/hooks/infrastructure/step-commit.ts` — commit funnel, `printHolds`, transform + reader home.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `HookStateData`, `preserveStrictOwnedState`, `mutateHookStateStrict`, `writeHookState`.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `deleteBlueprintPhaseRecords`, `resolveGateTransition`, `withProgression`, `latestCompletedPhaseRecord`.
- `.claude/hooks/infrastructure/step-baseline.ts` — `commitSourcesFor`, `classifyFrozen`, `normalizeDeclared`, `literal`, `isBlocklisted`, `isUnderRoots`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `takeCompletionNotices`, `tryMarkStepCommitted`, `completionNoticeRecords`.
- `.claude/hooks/infrastructure/git-ops.ts` — `GitResult`, `gitStatusPorcelain`, `gitStageFiles`, `gitCommitOnly`.
- `.claude/hooks/infrastructure/git-config.ts` — `loadGitConfig`, `invalidateGitConfigCache`.
- `.claude/workflow/scripts/advance-phase.ts` — `decide` sweep call site, `main` stdout, commit tail.
- `.claude/hooks/posttool/posttool-core.ts` — `checkedProgression` sweep call site.
- `.claude/hooks/posttool/skill-completion.ts` — `commitVerifiedStepOutputs` fail-open boundary, call order (commit before `processProgression`).
- `.claude/hooks/userprompt/userprompt-controls.ts` — `handleCheckpoint`, `handleCheckpointOverride`, `drainCompletionNotices`, `writeHookSpecificOutput` usage.
- `.claude/hooks/tests/step-commit-baseline.test.ts` — admission/completion/checkpoint/advance fixture harness; stderr `held:` assertions move to reader output.
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — in-process `decide` + `seedRecord` harness.
- `.claude/hooks/tests/checkpoint-skip.test.ts` — spawned-hook harness reading `hookSpecificOutput.additionalContext` from stdout.
- `.claude/hooks/tests/step-commit-disposition.test.ts` — lightweight `createTempProjectRoot` isolation pattern the new test file follows.
- `.claude/hooks/tests/harness/temp-project-root.ts`, `harness/index.ts`, `spec-sandbox-preload.ts` — env/spec-root isolation.
- `.claude/skills/admin-project-status/SKILL.md`, `.claude/workflow/orchestrator/invoke-contract.md` — doc surfaces.
- `learnings/LESSONS.md` — no lesson binds this leaf; closest (env-vs-cwd root pinning, stash shared refs) already encoded in the fixtures.

## Needed interfaces (new or changed)

- `interface HeldFileEntry { kind: 'file' | 'root'; reason: string; step: string; skill: string; commit_key: string; held_at: number; missing_at?: number }` — `hook-state-core.ts`; `HookStateData.held_files?: Record<string, HeldFileEntry>`.
- `applyHeldFiles(state: HookStateData, entries: HeldEntryInput[], replace: boolean): void` — `step-commit.ts`, pure.
- `recordHeldFiles(args: { step: string; skill: string; commitKey: string; holds: StepCommitHold[]; unprovenRoots: { roots: string[]; reason: string }[] }): void` — `step-commit.ts`, wraps `mutateHookStateStrict`.
- `readLiveHeldFiles(): { entries: HeldFileEntry[]; lines: string[] }` — `step-commit.ts`, re-exported from `hook-state.ts`.
- `gitLsFilesTracked(pathspecs: string[]): GitResult<string[]>` — `git-ops.ts`, one `git ls-files --` call.
- `takeCompletionNotices(sessionId)` — same `string[]` signature; appends held lines only when pending notices exist.
- Unchanged: `StepCommitArgs`, `StepCommitResult`, `StepCommitOutcome`, `commitSourcesFor`, `deleteBlueprintPhaseRecords` signature, `classifyFrozen`, every refusal of advance-phase/checkpoint.

## Work units

### Wave 1

- U1 — Held-list core: state field + preserve clause, transform, funnel write (hoisted holds + finally), `printHolds` removal, reader + `gitLsFilesTracked`, reader script, facade export.
  Owns: `.claude/hooks/infrastructure/hook-state-core.ts`, `.claude/hooks/infrastructure/step-commit.ts`, `.claude/hooks/infrastructure/git-ops.ts`, `.claude/hooks/infrastructure/hook-state.ts`, `.claude/hooks/scripts/held-files.ts` (new), `.claude/hooks/tests/held-files.test.ts` (new).
  Prerequisite: none.

### Wave 2

- U2 — Sweep writer + print points: `deleteBlueprintPhaseRecords` sweep write with `loadGitConfig().enabled` guard, advance-phase stdout, `takeCompletionNotices` held lines, checkpoint hook output.
  Owns: `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts`, `.claude/workflow/scripts/advance-phase.ts`, `.claude/hooks/userprompt/userprompt-controls.ts`, `.claude/hooks/tests/step-commit-baseline.test.ts`, `.claude/hooks/tests/phase-advance-decisions.test.ts`, `.claude/hooks/tests/checkpoint-skip.test.ts`.
  Prerequisite: U1 (consumes `applyHeldFiles`, `readLiveHeldFiles`, `commitSourcesFor` shape).
- U3 — Docs.
  Owns: `.claude/skills/admin-project-status/SKILL.md`, `.claude/workflow/orchestrator/invoke-contract.md`.
  Prerequisite: U1 (names the reader command).

## Criterion → proof

All criterion commands run from the worktree root through `akrogon run-check`. Each new test is shown red on the leaf's base for the missing behavior and committed before product code; deliberate-break reds named in the standing design (strict-owned registration removed, liveness reduced to "exists on disk", disabled check removed) are shown at implementation time, not plan — the product does not exist to break at plan.synthesis.

### C1 — each hold reason class leaves the path in the list (C,D)

- Observation: after each fixture `commitStepOutputs`, `readHookState(true).held_files[path]` exists with the entry's reason, step, skill, commit_key, first `held_at`; `git show --name-only HEAD` and the returned outcome show what commits is unchanged.
- Tests (new file `.claude/hooks/tests/held-files.test.ts`):
  - `C1: every hold reason class lands in the held list` — files frozen-hold 'overlapping dispatch', drift hold, deleted-file drift, one commit candidate; unproven root 'baseline-missing'; outcome `held`, proven remainder commits; second call with a different commitKey replaces reason and keeps `held_at` and the other path's entry.
  - `C1: unproven-root enumeration failure lists the root as a failed-enumeration fact` — `.git` renamed away (porcelain needs no lock, so `index.lock` cannot fake this); outcome `git-failure`; the root entry exists with an enumeration-failure reason and earlier-computed file holds are written too.
  - `C1: git failure mid-commit still lists computed holds` — `index.lock` over the status/stage calls; outcome `git-failure`; holds written.
- Command: `akrogon run-check --name c1-held-fixtures -- bun test ./.claude/hooks/tests/held-files.test.ts -t "C1"` — size minutes; rerun when the writer, transform or entry shape changes.
- Conditions checked (decision → reach → case or traced reason):
  - D4 writes on every exit: duplicate/nothing-changed have no computed facts to write (`recordHeldFiles` no-ops on empty input — traced, no write needed); 'held'/'committed'/git-failure/outer-catch all reach `finally` — the C1 fixtures cover held, committed-with-holds, git-failure at unproven-enumeration and at status/stage; outer-catch shares the same `finally` (single code path, traced).
  - "First time held" preserved: `held_at` set only on insert — covered by the second-call assertion in fixture 1; deliberate break = always-stamp (implement-time).
  - "A later hold replaces the reason": second-call assertion; break = never-replace.
  - "Updating one commit never clears other paths": transform has no delete path; different-key second call asserts sibling entry intact; deletion exists only in the reader — a reader-delete in the writer would fail the C1 fixtures immediately after the liveness reads.

### C2 — swept records' evidence survives record deletion (C)

- Observation: `readHookState(true).held_files` between the sweep and the commit contains entries for every deleted record's frozen files and unproven roots; after the full transition the state file on disk still lists them.
- Tests:
  - `held-files.test.ts` `C2: the record sweep lists every deleted record's evidence` — seeded state with records in two different swept phases (one frozen-with-holds, one unfrozen-with-baseline) passed through `deleteBlueprintPhaseRecords` directly; held_files lists both records' evidence with reason 'commit pending at phase close'; step taken from handoff phase.
  - `held-files.test.ts` `C2: auto-advance keeps the completion's own hold reason through the sweep` — real admit + `completeDispatch` on a non-checkpoint phase; the held file keeps its real reason (`replace:false`), and the committed file enters as 'commit pending' evidence.
  - `step-commit-baseline.test.ts` `C2b: a checkpoint phase with two completed records lists both records' holds` — second dispatch admitted after the first completes on the checkpoint phase, earlier record unfrozen (`frozen` deleted, baseline kept); `resolveCheckpointGate(approve)`; held_files lists the earlier record's unproven root ('commit pending at phase close') and the later record's hold files.
  - `phase-advance-decisions.test.ts` `C2: decide's sweep lists records of every swept phase` — `test-adv-basic` (a1 → ax leaves a2/a3/a4 swept too): seeded records in a1 and a3; `runDecide` returns 'advanced'; held_files lists both phases' evidence; the in-process call ends before the commit tail, so the reload-between is direct.
- Commands: `akrogon run-check --name c2-sweep-held -- bun test ./.claude/hooks/tests/held-files.test.ts -t "C2"`; `akrogon run-check --name c2-baseline -- bun test ./.claude/hooks/tests/step-commit-baseline.test.ts -t "C2b|C3"`; `akrogon run-check --name c2-decide -- bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts -t "C2:"` — minutes each; rerun when sweep, `commitSourcesFor`, or slot retention changes.
- Conditions checked:
  - Sweep covers every deleted record incl. other phases and unfrozen records: asserted above (D5 `commitSourcesFor` per record; the `latestCompletedPhaseRecord`-only variant is the deliberate break B proposed at the fork — the two-record checkpoint test catches it).
  - No git inside the progression lock: `commitSourcesFor` reads only record/handoff fields; the enabled check is `loadGitConfig()` (YAML read, matching the existing callback's own file IO) — traced.
  - Reason direction (D3): auto-advance test asserts `replace:false` semantics; break = sweep replace:true tramples the dispatch reason.

### C3 — stale snapshot write racing a hold write keeps the entry (D1 strict-owned)

- Observation: `stale = readHookState()`; `commitStepOutputs` writes a hold; `writeHookState(stale)`; `readHookState(true).held_files` still has the entry.
- Test: `held-files.test.ts` `C3: a stale snapshot write racing a hold write keeps the entry`.
- Command: `akrogon run-check --name c3-stale-race -- bun test ./.claude/hooks/tests/held-files.test.ts -t "C3"` — seconds.
- Condition checked: the entry survives only through `preserveStrictOwnedState` — implement-time deliberate break removes the `held_files` clause and the entry drops.

### C4 — liveness exits and stays (H4/H5)

- Observation: `readLiveHeldFiles()` return value and `readHookState().held_files` after each manipulation.
- Test: `held-files.test.ts` `C4: the reader prunes committed entries, keeps open ones, shows missing once` — seed entries via `commitStepOutputs` holds, then: manual commit → dropped; staged-only → kept; untracked-then-ignored → kept and not missing; bytes changed while held → kept; untracked deleted → line carries `missing` once, next read gone; root with an untracked file inside kept → file removed → dropped; root dir deleted → missing once → gone; file committed through the list then edited → stays out (entry was pruned, not merely hidden — H4); tracked-deleted file → kept without a missing mark.
- Command: `akrogon run-check --name c4-liveness -- bun test ./.claude/hooks/tests/held-files.test.ts -t "C4"` — minutes; rerun when git plumbing or verdicts change.
- Conditions checked: tracked-in-HEAD-and-clean per the file's own three signals (exists, `gitLsFilesTracked`, porcelain); ignored-untouched-by-porcelain stays listed (readiness proof: plain porcelain prints nothing for ignored); porcelain-empty root drops only when the root still exists on disk (missing-once order prevents instant-drop of deleted roots); prune mutates stored state (H4) rather than filtering output — asserted by the edit-after-commit case.
- Implement-time deliberate breaks: liveness reduced to exists-on-disk (committed file reappears → red).

### C5 — disabled step commit, no writer adds an entry

- Observation: `git-config.yaml enabled:false` → `commitStepOutputs` returns `disabled` and `held_files` stays absent; `deleteBlueprintPhaseRecords` still deletes records but writes no entries.
- Test: `held-files.test.ts` `C5: disabled config writes no entries from either writer`.
- Command: `akrogon run-check --name c5-disabled -- bun test ./.claude/hooks/tests/held-files.test.ts -t "C5"` — seconds.
- Condition checked: the enabled guard sits before `try` (early return bypasses `finally`) and inside the sweep — break = guard removed → entries appear.
- Note: at base this test is vacuously green on the disabled half; its red at plan comes from the enabled-side assertions (entries exist when enabled). The implement-time deliberate break is the disabled-check removal the standing design names.

### C6 — four print points emit the live list; empty list is silent (D,H6,H7)

- Observation: `advance-phase.ts` stdout; `takeCompletionNotices` return; `hookSpecificOutput.additionalContext` on UserPromptSubmit stdout; reader command stdout.
- Tests:
  - `step-commit-baseline.test.ts` (moved assertions): C2/C3a/C3b/C3c/C4/C5/C6 read `held_files`/`readLiveHeldFiles` instead of stderr `held:` lines; C3b's spawned advance-phase asserts the held line in `result.stdout` — proving the advance stdout print point.
  - `checkpoint-skip.test.ts` `C6: the checkpoint hook output carries the live held list` — dispatch completing at `worker_gate` arms the gate (the writer is covered in held-files.test.ts, so the hold is seeded by an in-process `commitStepOutputs`); `APPROVE` output's `additionalContext` contains the path; commit the file, `CHECKPOINT OVERRIDE: SKIP` the armed manual gate → output has no held line (empty-list silence).
  - `held-files.test.ts` `C6: the completion notice carries the live list at drain` — pending notice + held entry → lines include both; no pending + held → `[]` (drain stays notices-scoped); empty list → `[notice]` only.
  - `held-files.test.ts` `C6: the reader command prints and prunes the live list` — spawn `bun <checkout>/.claude/hooks/scripts/held-files.ts` against the fixture root → held lines on stdout; after a manual commit the re-spawn drops the entry; empty list → empty stdout. At base the script does not exist so the positive half is red (the silence half is vacuously green — noted, not a proof).
- Commands: `akrogon run-check --name c6-print -- bun test ./.claude/hooks/tests/held-files.test.ts -t "C6"`; `akrogon run-check --name c6-baseline -- bun test ./.claude/hooks/tests/step-commit-baseline.test.ts`; `akrogon run-check --name c6-checkpoint -- bun test ./.claude/hooks/tests/checkpoint-skip.test.ts -t "C6"` — minutes.
- Conditions checked: notice appends only inside a real drain (no hijack of prompt routing); checkpoint lines read post-resolution so committed files already dropped read live; every point reads the same helper (one format).

## Affected docs (one line each)

- `.claude/skills/admin-project-status/SKILL.md` — Process names `bun .claude/hooks/scripts/held-files.ts` as the restart check for open holds (U3).
- `.claude/workflow/orchestrator/invoke-contract.md` — names where the held list surfaces (advance-phase stdout, completion notice, checkpoint resolution output) and the reader command (U3).
- `.claude/hooks/tests/held-files.test.ts` — new test file (U1).
- `.claude/hooks/tests/step-commit-baseline.test.ts` — moved assertions + C2b test (U2).
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — C2 sweep test added (U2).
- `.claude/hooks/tests/checkpoint-skip.test.ts` — C6 checkpoint-output test added (U2).
- No other agent or human doc is affected; `interaction-checkpoints.md` describes the A/B/C/D mechanism, not output plumbing, so it is untouched.

## Red evidence (plan-time runs)

All run through `akrogon run-check` at base; logs under `implementation/`.

- `c1-held-fixtures` — `bun test held-files.test.ts -t C1` → 3/3 fail: `held_files` never written (`held[...]` undefined for every reason class); enumeration-failure and mid-commit-failure entries absent.
- `c2-sweep-held` — `bun test held-files.test.ts -t C2` → 2/2 fail: swept records' evidence and unproven roots absent from `held_files`; auto-advance hold reason absent.
- `c2-decide` — `bun test phase-advance-decisions.test.ts -t "C2:"` → 1/1 fail: `held_files` empty at the `decide` reload point; records deleted correctly.
- `c3-c4-c5` — `bun test held-files.test.ts -t "C3|C4|C5"` → C3 fail (strict-owned entries absent), C4 fail (no `readLiveHeldFiles`, `held_files` unwritten). `c5-disabled` re-run → fail on enabled control (writes nothing today).
- `c6-print` — `bun test held-files.test.ts -t C6` → 2/2 fail: notice drain has no held line; reader script missing (`Module not found`).
- `c6-checkpoint` — `bun test checkpoint-skip.test.ts -t C6` → 1/1 fail: APPROVE output is the plain decision message, no held line.
- `c6-baseline` — `bun test step-commit-baseline.test.ts` (full) → 9/13 fail, each on the moved/new `held_files` or stdout assertions; the four untouched tests pass — no accidental regression.
- `checkpoint-skip-full` — 15/16 pass, only the new C6 fails.
- `decisions-full` — 125/126 pass, only the new C2 fails.
- `held-files-full` — all 10 fail, each on a missing-product assertion; `bun run hooks:typecheck` clean.

Post-write rerun (after implementation) re-runs the same commands green, plus `bun test .claude/hooks/tests/step-commit*.test.ts` for the D7 contract break and `bun run hooks:typecheck`.

## Named limits and exclusions

- `clean:state` deletes the list with all hook state (standing design named limit).
- Committing held files after overlap ends stays the operator's question (chart Off route); this leaf changes no hold and no commit.
- Consumer repos read-only.
- No paid call, no model launch, no grants consumed.
- `recordHeldFiles`'s own state-write failure warns on stderr and never changes the commit outcome — the one permitted degradation, because throwing inside `finally` would falsify the result and wedge the posttool caller.
