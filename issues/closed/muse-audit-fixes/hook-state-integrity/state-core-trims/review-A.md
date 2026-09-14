# Review A: state-core-trims

Base: e29d584ffbb395ad83ed6921bfbd87a60024363c
Reviewed head: 0d213d631
Diff: 4 files — hook-state-checkpoint.ts, hook-state-core.ts, hook-state.ts, checksums.json

## Findings

None. No Fix, no Nit.

## Verification evidence

- D1 / criterion 1: `PENDING_CHECKPOINT_PATTERN` hoisted at line 45; both replace paths use the constant; `## Next Action` regex left inline. One regex literal confirmed by grep.
- D2 / criterion 2: `ENFORCEMENT_DEFAULTS`, `getEnforcement`, exported `STATE_PATH` absent from hook-state-core.ts and hook-state.ts (grep exit 1). `LOCK_STALE_THRESHOLD_MS = 10000` replaces the getter chain; dead `|| 10000` gone.
- D3: `STATE_PATH` dropped from hook-state.ts re-export. Repo-wide grep shows no importer — remaining `STATE_PATH` identifiers are test-local constants and unrelated patterns, as plan claimed. `path` import kept, `path.dirname` still used at lines 325/355/391.
- D4 / criterion 3: `waitBuf` allocated once above the `while` loop; `Atomics.wait` call unchanged. Timing values unchanged: LOCK_TIMEOUT 5000, LOCK_RETRY_INTERVAL 50, stale threshold 10000.
- D5 / criterion 6: reran `bun .claude/hooks/scripts/generate-checksums.ts` — only `_generated` timestamp differs; committed checksums match all touched files. Worktree restored clean.
- Tests: `bun test ./.claude/hooks/tests/hook-state.test.ts` — 41 pass including all 4 lock-ownership cases. `bun test ./.claude/hooks/tests/declared-output-window.test.ts` — 24 pass.
- Blocking checks: `bun run hooks:parity` — 13 pass. `bun run contracts:verify` — ok (pre-existing warnings only). `bun run hooks:typecheck` — clean.
- Exclusions respected: no test files touched, no mutation routing or gate helpers touched, no files outside the three named plus checksums.
- No AREA.md files in diff. Docs/reference-index and orchestrator.md carry no references to removed symbols.

## Verdict

ready

## Merge-phase checks

Rebase onto `origin/main` (e29d584ff) was a no-op — remote already at our base. AKROGON_BASE unchanged.

- `bun run hooks:parity` — 13 pass, 0 fail.
- `bun run contracts:verify` — ok (pre-existing warnings only).
- `bun run hooks:selftest` — 1349 pass, 1 fail: `write-lane-reachability.test.ts` spawned-Bash test timed out at 5000ms under suite load. Reruns: same timeout twice under `--isolate`, passes standalone at 4.77s, and full suite passes 1350/1350 with `--timeout 15000`. The spawned hook (`pretool-bash-astro-init.ts`) imports no hook-state module — our diff cannot affect it. Timing flake, not a defect.
- `test` and `test_changed` are the same parity+contracts commands — covered above.
