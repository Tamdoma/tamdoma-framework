# Implementation report: root-influence

Base: `35bd4ce02db82187c70f687f8e65d9fcc378eecf` (merge-base with origin/main, == lane HEAD before work); rebased onto refreshed base `caa617ec986c15fe9d79fe1a427bdf2fd21bb8a7` during check.fix.
Head: `9d2927f9f` (8 commits on `root-influence`: A's 3, B's check.repair 2, A's check.fix 3).

## Commits

| Commit | Scope | Source |
|---|---|---|
| `36e6ebfd1` | optimizer binary boundary + C8/boundary tests | worker U1 (brief-1.md, cherry-picked `8f7f975`) |
| `f63debbea` | `detectRepoRoot` env/cwd checkout refusal + repo-paths.test.ts + git-ops/step-commit chdir | worker U2 (brief-2.md, cherry-picked `13a660b`) |
| `fcf7a70ff` | `setRepoRootOverride` for `withRepoRootOverride`; `pinCopyEnv` + client-voice-spine chdir; hermeticity-safe test shape | A repairs after lane selftest |

## Changed files and reasons

- `.claude/skills/_shared/scripts/video-intake-optimizer.ts` — `binaryPath` keeps the exact `<checkout>/node_modules/<pkg>` load and existsSync check, then two ordered realpath containments (package inside canonical `node_modules`, binary inside canonical package dir); header comment states the enforced rule. Criteria 1–5, 7.
- `.claude/hooks/tests/video-intake-optimizer.test.ts` — C8 rewritten to a copied-closure test root (never renames real installs; bunfig `auto="disable"`, `--no-install` spawn, PATH shims with sentinels, ancestor `node_modules` holding usable packages); added NODE_PATH, FFMPEG_BIN, outside-symlink refusal, `.bun` acceptance and outside-checkout success cases.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `detectRepoRoot` refuses when `CLAUDE_PROJECT_DIR` and cwd realpath to different git checkouts, naming both; added `setRepoRootOverride` binding consulted before env and exempt from the guard.
- `.claude/hooks/tests/repo-paths.test.ts` (new) — 7 child-process cases over the env/cwd matrix plus the override binding.
- `.claude/hooks/tests/git-ops.test.ts`, `.claude/hooks/tests/step-commit.test.ts` — `process.chdir(tmpDir)` after the env pin so cwd matches their git-inited fixture.
- `.claude/hooks/infrastructure/phase-actor.ts` — `withRepoRootOverride` uses `setRepoRootOverride` instead of `CLAUDE_PROJECT_DIR` juggling; required because `resolveHandoffPhaseDetailed({ repoRoot })` legitimately reads a foreign checkout (proven by inject-context's decoy test).
- `.claude/hooks/tests/fixtures/size-fit/size-fit-copy.ts` — `pinCopyEnv` chdirs into the copy and restores on unpin.
- `.claude/hooks/tests/client-voice-spine.test.ts` — the in-process `normalizeRepoRelative` test chdirs into its pinned temp repo.

## Commands run and results

| Command | Result | Wall time |
|---|---|---|
| `bun test --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts` | 23 pass / 0 fail | ~6s |
| `bun test --isolate ./.claude/hooks/tests/repo-paths.test.ts` | 7 pass / 0 fail | <1s |
| `bun test --isolate ./.claude/hooks/tests/git-ops.test.ts ./.claude/hooks/tests/step-commit.test.ts` | 31 pass / 0 fail (incl. others) | <1s |
| `bun test --isolate ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/slot-render-fit.test.ts ./.claude/hooks/tests/hooks-selftest-hermeticity.test.ts` | 52 pass / 0 fail | ~3s |
| `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts` | 135 pass / 0 fail | ~4s |
| `bun test --timeout=30000 --isolate ./.claude/hooks/tests` (whole suite, unpinned bun — wrong invocation) | 7 fails | ~188s |
| `bun run hooks:selftest` (whole suite, pinned bun, post-repair) | **3515 pass / 0 fail**, SELFTEST_EXIT=0 | ~212s |
| `bun run hooks:parity` | 23 pass / 0 fail | ~1s |
| `bun run contracts:verify` | ok (pre-existing warnings on test-audit-backlink-portfolio only) | seconds |
| `test_changed` gate (frozen install + parity + contracts) | exit 0 | seconds |

Logs: `/tmp/selftest2.log` (final green run), `/tmp/selftest.log` (first run; the two `bun-runtime-pin` fails were an invocation artifact — direct `bun test` bypassed the pinned `node_modules/.bin/bun`; the other 5 had causes in this diff and were repaired).

Fail-before evidence (worker reports): FFMPEG_BIN-outside and outside-symlink were red against the unmodified optimizer (foreign binary really encoded the source); env-mismatch refusal cases were red against unmodified repo-paths (env dir returned verbatim). C8-missing/NODE_PATH/criterion-1 were already green at HEAD because `binaryPath` already loads the exact package path — plan note N1 anticipated this.

Worker reports: `implementation/worker-report-u1.md`, `implementation/worker-report-u2.md`.

## Criterion coverage

1. Outside-checkout CLI success — new `C8: the CLI succeeds with cwd and spec-root outside the checkout` + `.bun` acceptance run.
2. NODE_PATH/missing package — new C8 matrix (4 cases: missing × NODE_PATH on/off), package named in output.
3. FFMPEG_BIN outside — refused naming `fs.realpathSync(FFMPEG)`.
4. Outside package symlink refused naming resolved path; `.bun`-store symlink accepted end-to-end.
5. Test-owned root: missing package named, ancestor copy present but ignored, PATH sentinels never created, parent fully removed, no rename outside it.
6. `repo-paths.test.ts` — refusal names both paths across all matrix cells; equal/unset/non-git/subdir unchanged.
7. Header comment rewritten to state the enforced boundary.

## check.fix — 2026-10-10 (after red merge attempt `36ba8b51`)

Review B's merge verification at tested top `923cdfd3f` on refreshed base `caa617ec986c15fe9d79fe1a427bdf2fd21bb8a7` ran `framework:verify` and found three suites outside `hooks:selftest` that pin `CLAUDE_PROJECT_DIR` to a git-inited fixture root without matching cwd, each refused by the new env/cwd guard (review-B F2–F4). Repaired with the same scoped `process.chdir` pattern as the earlier fixture adaptations; the guard itself was not weakened.

Repair commits (lane rebased onto `caa617ec986c15fe9d79fe1a427bdf2fd21bb8a7`; head `9d2927f9f`):

| Commit | Fix | File |
|---|---|---|
| `7af0a16bf` | F2 — `ensureRunRoot` chdirs into the git-inited run root, restored in `afterAll` | `.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` |
| `d30bb8780` | F3 — same scoped chdir in `ensureRunRoot` | `.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts` |
| `9d2927f9f` | F4 — `recordOutcomes` chdirs into `repo.root` during the env pin, restored in `finally` | `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` |

Fail-before/pass-after evidence (reproduced B's exact signatures at `95e12cebe`, then re-ran after the repairs):

- F2: `bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts -t 'pool build'` — before: exit 1, `detectRepoRoot` refusal at repo-paths/index.ts:78 via `runPlan → generatePersona`; after: 1 pass. Second scenario `15-site` also passes (1 pass, 48 assertions).
- F3: `bun test --timeout=30000 ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts -t 'real generator'` — before: same refusal, exit 1; after: 1 pass, 489 assertions.
- F4: `bun test --isolate --timeout=30000 ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'request.json match resumes'` — before: `seeded outcome not complete` (unresolved disposition), exit 1; after: 1 pass. The other three failing scenarios (`canonical manifest style`, `byte-identical assignments`, `NO_UNITS`) each pass post-repair.

Replay evidence for the rejected merge command:

- Exact command replayed: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && bun run framework:verify`
- Rejected run: base `caa617ec986c15fe9d79fe1a427bdf2fd21bb8a7`, tested top `923cdfd3fdf0c6b2df61e850404575e02422913f` (== `95e12cebe` content on that base), exit 1, seven failures attributed to F2–F4 (B's `verify.log`).
- Rerun: base `caa617ec986c15fe9d79fe1a427bdf2fd21bb8a7`, head `9d2927f9f` — `verify-stage framework:verify:fast exit_code=0` (268.2s, includes hooks:selftest), `verify-stage framework:verify:core exit_code=0` (363.0s). Log: `$TMPDIR/root-influence-checkfix/verify-replay.log`.
- `test_changed` rerun with `AKROGON_BASE=caa617ec…`: exit 0 (parity 23/0, contracts ok).
- Verification residue cleaned per B's precedent: `context-loading-coverage.md` and `test-bsf-scripts-batch/SKILL.md` restored from HEAD, generated `__pycache__` removed; tree clean.

## Known limitations and unverified criteria

- `gitToplevel` runs at most twice per process (result cached); on case-insensitive filesystems a case-only path difference still counts as different checkouts (worker U2 limitation, accepted).
- Test-root package copies are minimal (package.json, index.js, platform binary); hardlink escapes are undetectable by realpath (worker U1 limitation, out of scope).
- No unverified done-criteria. No `merge_checks` run (merge-time only per plan).
