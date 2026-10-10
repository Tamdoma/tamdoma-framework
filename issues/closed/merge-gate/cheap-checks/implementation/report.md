# Implementation report: cheap-checks

Base: `5cb74c3c6002f12a5d463e5728dd5763cd828188` (AKROGON_BASE)
Head: `718f68bea` on branch `cheap-checks`, four commits:
- `c6055ae2` chore(verify): add framework:verify:cheap, scope lint, rewire fast (U1)
- `6007dd77` feat(verify): assert pinned bun runtime (U2)
- `861ae5eb` feat(schema-gate): resolve base from AKROGON_BASE or --base (U3)
- `06925821` test(verify-aliases): assert cheap composition and single schema-bump run (U4)
- `718f68be` test(root-state-guard): update fast script assertion for cheap+selftest (A lane fix)

## Changed files and reasons

- `package.json` — added `bun:verify-pin` and `framework:verify:cheap` (Bun assert first, then hooks:parity, contracts:verify, hooks:typecheck, hooks:typecheck:state-fixtures, skills:typecheck, fingerprint:typecheck, lint, test:schema-version-bumps, validators:verify-secret-env, validators:verify-secret-env-index); `framework:verify:fast` = `framework:verify:cheap hooks:selftest`; `lint` = `biome lint .claude integrations shared`; `test:schema-version-bumps` removed from `framework:verify:rest-a`.
- `.claude/hooks/scripts/verify-bun-pin.ts` (new) — pinned-runtime assert; named JSON errors `BunPinPackageMissing`, `BunPinMissingRevisionHash`, `BunPinMismatch`, `BunRuntimeRevisionMismatch`; repo root from `import.meta.dir`.
- `.claude/hooks/tests/verify-bun-pin.test.ts` (new) — 5 cases: pinned green + four named errors via temp consumer repos.
- `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts` — base from `--base <ref>` else `AKROGON_BASE` (flag wins), `UsageError` naming both when absent; `baseline` records `base_input`/`base_ref`; no fallback to `main`.
- `.claude/skills/admin-factory-update/test/schema-gate.fixtures.ts` — `runGate` strips inherited `AKROGON_BASE`, existing cases pass `--base main`; 4 new cases (env base, missing base, `--base HEAD` flag precedence over bogus env, baseline fields).
- `.claude/hooks/tests/verify-aliases.test.ts` — `fastBaseline` is the cheap list; fast-body test asserts cheap+selftest composition; new test asserts `test:schema-version-bumps` reached exactly once in the `framework:verify` closure.
- `.claude/hooks/tests/run-with-root-state-guard.test.ts` — stale flat fast-list assertion replaced with the cheap+selftest contract (cited: criterion 2 / design Taken 1a).

No docs touched: `.claude/skills/AREA.md:27` stays true (fixture tests remain in core); no other doc names these surfaces.

## Done-criteria proof

1. `AKROGON_BASE=<base> bun run framework:verify:cheap`:
   - clean tree → exit 0, 26.3 s (`/tmp/cc-cheap-clean.log`).
   - planted lint error (`zz-plant-lint.ts`, `debugger`+`any` under `.claude/hooks/scripts/`) → exit 1, `lint` step `Found 1 error` — sole error was the plant (verified via `--max-diagnostics=20000` naming `zz-plant-lint.ts:2:1 noDebugger`); reverted.
   - planted type error (`zz-plant-type.ts`, string→number) → exit 2, `hooks:typecheck` named `zz-plant-type.ts(1,14): error TS2322`; reverted.
   - planted unbumped schema (comment appended to `.claude/schemas/agent.schema.yaml`) → exit 1, `test:schema-version-bumps` named `SchemaVersionBumpRequired` + `unbumped_paths: [agent.schema.yaml]`; reverted.
   - `AKROGON_BASE` unset → exit 1, gate `UsageError` naming `AKROGON_BASE` and `--base` verbatim.
   Logs: `/tmp/cc-plant-lint.log`, `/tmp/cc-plant-type.log`, `/tmp/cc-plant-schema.log`.
2. `framework:verify:fast` ran cheap then `hooks:selftest` (observed member order in `/tmp/cc-fast.log`); `bun test ./.claude/hooks/tests/verify-aliases.test.ts` 13/13 pass, asserting the composition and single schema-bump run. The fast run exited 1 only on the base-red C8 below.
3. `bun run lint` with `.temp/lint-scope-check/` holding a nested `biome.json` + a `debugger`/`any` file → exit 0 (1375 files, only pre-existing infos/warnings); a planted error under `.claude` → exit 1 (same lint plant above).
4. `bun .claude/skills/admin-factory-update/test/schema-gate.fixtures.ts` → 13/13 `-ok` lines (committed, staged, worktree, untracked, renamed, bumped, deleted, added, missing-version, env base, missing base, flag base, baseline fields). Missing base exits 1 naming `AKROGON_BASE` and `--base`; resolved base recorded as `base_input`/`base_ref` in `baseline`.
5. `node_modules/.bin/bun .claude/hooks/scripts/verify-bun-pin.ts` → `running pinned Bun (revision 620b50f6a…)` exit 0. `/usr/bin/bun` (1.4.2, rev 744846f…) → `BunRuntimeRevisionMismatch` exit 1. Temp repo with pin `9.9.9` → `BunPinMismatch`; installed version with no `+` → `BunPinMissingRevisionHash`; no `node_modules/bun` → `BunPinPackageMissing`.
6. Wall time, one run each: `framework:verify:cheap` 26.3 s (clean); `hooks:selftest` 200.1 s (`/tmp/cc-selftest.log`). `framework:verify:fast` end-to-end 7m0s (`/tmp/cc-fast.log`).

## Checks run

All `checks` entries green: `parity` 23/23; `contracts` `contracts: ok` (pre-existing `outputs_written` warnings only); `test` = parity+contracts green; `test_changed` (flocked install + AKROGON_BASE guard + parity + contracts) green in every worker worktree and lane; `selftest` 3497 pass / 1 fail — see below.

## Known limitations and unverified criteria

- `video-intake-optimizer.test.ts` C8 ("missing ffmpeg-static fails the run") fails on this leaf AND on base under identical material conditions: the test hides `node_modules/ffmpeg-static` but `createRequire` walks up to the main checkout's `framework/node_modules`, so the spawned optimizer still resolves a binary and exits 0. Verified: same command red at detached base `5cb74c3c6` in a worktree at the same `issues/worktrees/` depth (`/tmp/cc-base2-c8.log`, exit 1, same assertion line 635); green at base only when placed outside the checkout tree (`/tmp/cc-base-c8.log`), which is not the leaf's material condition. A leaf under `issues/worktrees/` cannot make this test meaningful without changing its mechanism — pre-existing defect, not this diff (diff touches no file on the test's path). Not fixed here: out of leaf scope; recommend a seed-issue intake.
- Bun test invocations used bare `bun test <file>` for targeted runs (host 1.4.2) — consistent with worker usage; the full `hooks:selftest` runs under the pinned binary via `bun run`.
- During `hooks:selftest` a `D .claude/skills/test-bsf-scripts-batch/SKILL.md` transiently appeared and was restored with `git checkout` — no diff contribution; suggests a selftest touches the worktree (worth an intake alongside C8).
- `UsageError` message retains the shared class's "Expected 2 arguments, received 0" prefix; the usage string names `AKROGON_BASE` and `--base` verbatim, satisfying criterion 4.

## Worker returns (folded)

U1 `ce5048ea` / U2 `eb748ced` / U3 `2c515c1d` / U4 `353b3178` — all reports complete; changed-tests green in each worker worktree; commits cherry-picked as listed above; all four worker worktrees removed.
