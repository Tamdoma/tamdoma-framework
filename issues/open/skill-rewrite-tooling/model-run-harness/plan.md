# Plan: model-run-harness

## Read first

1. `brief.md`, `design.md`, `readiness.yaml` (this leaf).
2. `.claude/workflow/scripts/lib/session-trace.ts` — `SkillLaunch`, `buildArgv`, `runSession`, `TraceReceipt`; extend, do not wrap `launchSkillSession` (it drops cost data, throws on nonzero exit, kills only the leader).
3. `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — `createAcceptanceConsumer`, `CONSUMER_ROOT`, `ConsumerTrustError`, `DirtyWorktreeError`; the builder archives, trusts, inits, installs. Consume exports by name; context-acceptance (f184f6b12) may still be repairing.
4. `.claude/workflow/scripts/run-context-acceptance.ts` — sibling driver that must take the same lock; `--print-plan`/`--help` stay lock-free.
5. `.claude/workflow/scripts/session-trace-argv.test.ts` — argv test shape.
6. `.claude/skills/write-batch/SKILL.md` + `.claude/skills/test-content-quality/scripts/run-test-content-quality.ts` — live-run skill and judge.
7. `issues/chart/skill-rewrite-tooling/forks/run-harness-proof.md`, `issues/chart/skill-model-rewrite/forks/conservation-proof.md` (5a eligibility and size convention).
8. `.claude/hooks/scripts/generate-checksums.ts` — hook checksums cover `.claude/hooks/**/*.ts` incl. `tests/`; regenerate after final test writes (surgical per learnings).
9. `learnings/LESSONS.md` — scratch repos outside git parents, chmod shims 0755, `./` prefix on bun test paths, attempt/persistence owner, deliberate-break for new behavior.

## Decisions

D1. **Launch.** Extend `SkillLaunch` with optional `maxBudgetUsd: number`. `buildArgv` emits `[claude, -p, --output-format, json, --model, m, --effort, e, prompt, --max-budget-usd, <b>]` then `--allowedTools Skill` when `skipPermissions === false`. Prompt stays the first positional (proof P2). Existing callers see identical argv when the field is absent. The runner always sets `skipPermissions: false`. Never claim tool isolation.

D2. **Runner.** New `.claude/workflow/scripts/run-skill-model.ts` owns raw spawn, capture, timing, termination, records. It does not call `launchSkillSession`. Flags per brief. `--rev` resolves to a full commit SHA via `git rev-parse` against the framework repo root (`__dirname`-derived, not caller cwd) before any consumer touch. `claude --version` probed once per invocation and recorded.

D3. **Timeout = own process group.** Spawn `claude` with `detached: true` so it leads a new pgid (verified: `process.kill(-pid, sig)` works under Bun 1.x). On deadline: SIGTERM to `-pgid`, grace 5 s, then SIGKILL to `-pgid`. Sweep: after the leader's exit (or after KILL), probe `kill(-pgid, 0)` until dead or a short grace elapses; a live remainder gets final SIGKILL. Timeout state is an explicit flag, never inferred from exit 124 or elapsed time. GNU `timeout -k` is rejected (live-verified: it orphans group children when the leader dies first; B reproduced a TERM-ignoring survivor). Limitation recorded: a `setsid` grandchild escapes the pgid; the harness does not claim deeper-tree kill.

D4. **Budget admission.** Before each launch: `recorded spend + --max-usd-run <= --max-usd-total` (equality allowed) else stop and print the stop. A killed run charges `--max-usd-run`; a completed run charges actual `total_cost_usd` including one-turn overshoot (proof P3). Every attempt is persisted to `--out/runs/<id>.record.json` before spawn so a crash cannot erase billed work. No automatic retry of live failures. `--runs N` means N distinct completed attempts, not N passes: finished judge failures count as finished and are not re-run.

D5. **Records.** Per run: `{id, revision, skill, model, effort, claude_version, argv, started_at, finished_at, duration_s, timed_out, exit, signal, subtype, cost_usd|null, judge_command, judge_exit, judge_output, cache_key, run_state}` where `run_state` ∈ `attempted | launched | killed | judged`. Cost `null` on kill; `subtype` from the JSON envelope (`success`, `error_max_budget_usd`, ...). A record is *completed* only when launch finished AND judge finished.

D6. **Lock.** New `.claude/workflow/scripts/lib/consumer-lock.ts`: `acquireConsumerLock(lockPath = LOCK_PATH)` where `LOCK_PATH = dirname(CONSUMER_ROOT) + '/consumer.lock'`; writes `{pid, started_at, command}` via `openSync(wx)`. Live pid → named refusal `consumer-lock-held`, immediately. Dead pid → serialized reclamation: `rename(lock, lock + '.stale-' + ownPid)`; only the reclaimer who won the rename unlinks and retries `wx`; renames that lose retry the whole read. `kill(pid,0)` ESRCH = dead; EPERM = live (refuse, never reclaim). `releaseConsumerLock` unlinks only when the recorded pid is ours. `run-context-acceptance.ts` takes the same lock around its live portion (after arg/print handling), `finally` release. Both drivers hold it for the whole command, so all runs on this machine are serial.

D7. **Consumer builder.** `AcceptanceConsumerOptions` gains `revision?: string` (archive that commit; keep `DirtyWorktreeError` for every build — compliant with "any commit" and refuses a tree whose edits could be mistaken for the archived source; B conceded) and `scratchAssets?: boolean` default `true` (harness passes `false`; skips `materializeScratchAssets` and the scratch-hook fixture). Trust check stays before deletion. Existing callers unchanged.

D8. **Input copy and output capture.** Contents of `--input` are copied into the consumer root after the build. Refuse `--input`, `--prompt`, `--out` paths inside `CONSUMER_ROOT` (rebuild deletes it); refuse symlink entries in `--input` that resolve outside the input dir. Output capture is a **filesystem diff**, not git status (root `.gitignore` excludes `.spec/` and `.temp/` — the deliverable and hook-capture locations): snapshot `(relpath, mtime, size, sha256)` after input copy; after the run, diff for added/changed/deleted under the consumer excluding `.git`, `node_modules`, and `.env*`; copy listed files to `--out/runs/<id>/files/` and record deletions in the record. Final capture runs after the judge, before lock release/rebuild, because judges may write.

D9. **Cache key and reuse.** `cache_key = sha256` over canonical JSON `[claude_tree_hash, sha256(prompt bytes), input_manifest, judge_command, model, effort, claude_version]` where `claude_tree_hash = git rev-parse <rev>:.claude` (covers parent/shared files and framework judges) and `input_manifest` lists `(relpath, mode, sha256)` in sorted order including empty dirs. Reuse reads records under `--out` only: an attempt counts toward N when its `cache_key` matches AND `skill == --skill` AND `run_state == judged` AND its `files/` still exists; distinct attempt ids only, no double-count. Killed, unfinished, and wrong-skill records never satisfy; they stay charged in spend accounting.

D10. **Judge.** `Bun.spawnSync(['bash','-c', judgeCommand], {cwd: consumer})` after output copy of launch artifacts; stdout+stderr → `--out/runs/<id>/judge.log`, exit → `judge_exit`. No adapters, no violation parsing, no judge timeout flag (named limitation).

D11. **Tests** under `.claude/hooks/tests/` (per design; `hooks:selftest` = `bun test --isolate ./.claude/hooks/tests`). Stand-in `claude`: an executable shim on `PATH` (chmod 0755 per learnings) that echoes argv and emits the JSON envelope shape the parser reads (`session_id`, `subtype`, `is_error`, `total_cost_usd`, `modelUsage`). Scratch git repos via `mkdtemp` outside any git parent (learnings 2026-09-30). Each new behavior shows one deliberate break.

D12. **Live run (criterion 7).** Eligibility = scripted judge exists per conservation 5a: write-content/write-batch (`run-test-content-quality.ts`), write-satellite-content/write-satellite-batch (`verify-network.ts`), dev-build-astro (`verify-*.js`). Committed sizes at e79e424 (tree bytes incl. files): write-batch 5,153 (1 file) < write-satellite-batch 9,697 (1 file) < write-content 423,645 (37) < write-satellite-content 907,748 (108) < dev-build-astro 2,773,968 (973). Under the 5a convention (each skill's own markdown+JS as its unit; shared/parent files counted once as their own unit and in the `.claude/` tree key) `write-batch` is the smallest eligible skill: a one-unit batch handoff over a frozen write-content prep output, judged by `bun .claude/skills/test-content-quality/scripts/run-test-content-quality.ts <handoff>`. Frozen input built once with the existing `run-batch-lane-trace` prep construction, recorded with source SHA and capture command. Live run under readiness grant (one run + two repair reruns, ~$5 bound, pinned model/effort from the handoff, `--allowedTools Skill`, login at `/home/ivan/.claude`). Report: skill, run dir, `--rev`, command, UTC date, cost, judge exit.

## Interfaces

- `session-trace.ts`: `SkillLaunch.maxBudgetUsd?: number`; `buildArgv` unchanged shape for absent field.
- `context-acceptance-consumer.ts`: `AcceptanceConsumerOptions.revision?: string`, `.scratchAssets?: boolean`.
- New `consumer-lock.ts`: `LOCK_PATH: string`, `acquireConsumerLock(lockPath?): {release(): void}`, throws `ConsumerLockHeldError`.
- `run-skill-model.ts` CLI: `--rev --skill --input --prompt --model --effort --runs --max-usd-run --max-usd-total --timeout-s --judge --out`.

## Units and waves

| Unit | Owned paths | Shared test resource | Needs first |
|---|---|---|---|
| U1 argv+records | `lib/session-trace.ts`, `run-skill-model.ts` (new), `hooks/tests/run-skill-model-argv.test.ts`, `hooks/tests/run-skill-model-records.test.ts`, `hooks/tests/fixtures/run-skill-model/` (shims) | — | — |
| U2 consumer revision | `lib/context-acceptance-consumer.ts`, `hooks/tests/context-acceptance-consumer-rev.test.ts` | scratch git repo | — |
| U3 lock | `lib/consumer-lock.ts` (new), `hooks/tests/consumer-lock.test.ts` | scratch lock dir | — |

Wave 2:

| U4 harness flow | `run-skill-model.ts` (shared file, U1 lands skeleton + argv first), `hooks/tests/run-skill-model-flow.test.ts` | shim + scratch repos | U1,U2,U3 |
| U5 sibling lock | `run-context-acceptance.ts` | consumer.lock path | U3 |

U4 and U5 own disjoint files; both need U3's lock module. U4 needs U1's skeleton and U2's revision option.

Wave 3:

| U6 live proof + checksums | run evidence under `--out`, `checksums.json` entries for new test files | trusted consumer, operator login, ~$5 grant | U4,U5 |

Per-unit notes:
- U1: flag parsing/validation, record writer (persist-before-spawn), budget admission, cache key + reuse reader, judge runner, timeout/group-kill module, output filesystem-diff copier, usage header. Tests: C1 argv, C3 record fields, C4 admission, C6 reuse. Deliberate break: prompt-after-`--allowedTools` or skip-flag reintroduced → red.
- U2: `revision` option archives `<rev>`; dirty refusal kept for all builds; `scratchAssets:false` skips fixture assets. Tests: two-commit scratch repo, non-HEAD contents, scratch-skip, trust refusal without deletion (fake `claudeJsonPath`).
- U3: `wx` acquire, dead-pid reclaim via serialized rename, EPERM=live, own-release only, concurrent-acquire test, live-held named error.
- U4: wire skeleton→full flow: lock, rev-resolve, rebuild loop, input copy, timeout spawn, capture, judge, records, admission stop, reuse. Tests: C2 group-kill (TERM-ignoring grandchild, leader-exits-first), C5 rev rebuild + lock refused + trust named error end-to-end on shims.
- U5: acquire/release around live portion; `--print-plan`/`--help` untouched; named refusal path only.
- U6: freeze input, rank record, one live run at leaf-final commit, report evidence, surgical `checksums.json` regen for new test files.

## Criterion → proof map

| # | Proof command | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun test ./.claude/hooks/tests/run-skill-model-argv.test.ts` | skip flag, prompt order, missing/misplaced budget flag | seconds | session-trace.ts or argv builder edits |
| 2 | `bun test ./.claude/hooks/tests/run-skill-model-flow.test.ts` (kill cases) | leader-only kill, TERM-ignore survivor, leader-exits-first orphan, missing timed_out state | seconds | spawn/kill code edits |
| 3 | `bun test ./.claude/hooks/tests/run-skill-model-records.test.ts` | dropped field, missing subtype/cost, killed-cost-as-0, absent judge fields | seconds | record schema/parser edits |
| 4 | `bun test ./.claude/hooks/tests/run-skill-model-records.test.ts` (admission cases) | admission skip, free killed run, equality rejection, uncharged resume attempt | seconds | budget code edits |
| 5 | `bun test ./.claude/hooks/tests/context-acceptance-consumer-rev.test.ts` + `./consumer-lock.test.ts` | HEAD-substitution, deletion before trust check, live-pid admit, dead-pid never reclaimed, release of foreign lock, probe assets in harness build | seconds | builder/lock edits |
| 6 | `bun test ./.claude/hooks/tests/run-skill-model-records.test.ts` (cache cases) | reuse of unfinished/killed/wrong-skill, double-count, key misses (input, prompt, judge, model, effort, version, `.claude/` tree) | seconds | cache key/reuse edits |
| 7 | live: `bun run-skill-model.ts --rev <final> --skill write-batch --input <frozen> --prompt <file> --model <pin> --effort <pin> --runs 1 --max-usd-run <n> --max-usd-total <n> --timeout-s <s> --judge "bun .claude/skills/test-content-quality/scripts/run-test-content-quality.ts <handoff>" --out <dir>` | the whole wiring no smaller test proves: real skill runs under these flags, writes deliverable through hooks, records cost + judge exit | minutes | any change to consumed source/input/judge before merge; restart boundary: each run is atomic — a crash after a persisted attempt resumes accounting, the interrupted attempt is never reused |
| checks | `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:selftest` | regressions in hook behavior and contracts | minutes | final |

Restart boundaries (slow run): one run = lock → rebuild → input → baseline → launch → capture → judge → record. Any failure before launch leaves a `attempted`/`launched` record charged at reservation; resume continues, never reuses unfinished. Rebuild per run is required (revision switch), not a retry.

## Docs

- `run-skill-model.ts` carries a usage header comment matching sibling runner style.
- `.claude/workflow/AREA.md` unchanged (scripts are not individually listed there; B's doc suggestion is omitted — no existing claim needs correction).
- No other agent or human doc is affected.

## Open limitations (recorded, not fixed)

- `setsid` grandchild escapes pgid kill (D3). Operator settings allow Bash; permission-safe = no skip flag + normal settings only.
- Cache key covers `.claude/` tree, not root manifests or user settings; no stronger equivalence claimed.
- Dead-pid lock recovery proves owner liveness, not that abandoned descendants died; normal interruption must kill the group before release.
- CLI budget cap can overshoot by one turn (P3); admission bounds future launches only.
- Reuse is `--out`-local by design.
- No judge timeout flag; judge runs under the lock without its own cap.

## Credentials

`akrogon status model-run-harness` reports no `Missing:` env names. The only credential is the operator's Claude Code login at `/home/ivan/.claude`, already granted in `readiness.yaml` (no `.env` reads; `~/.claude.json` read-only by the existing trust check). No blockers.
