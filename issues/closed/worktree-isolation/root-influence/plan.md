# Plan: root-influence

Debate off (`debate: "no"`): synthesized directly from brief.md and the locked design (binary-boundary 1a/2a, outside-inputs 1a detectRepoRoot part). No credentials are named anywhere in the design; `akrogon status` shows no `Missing:` lines, so no human-only blockers.

## Read first

- `.claude/skills/_shared/scripts/video-intake-optimizer.ts` — `binaryPath` (:178-196), header (:1-8, :173-177), `PROJECT_ROOT` (:175).
- `.claude/hooks/tests/video-intake-optimizer.test.ts` — C8 (:~600-645), `NODE_MODULES` (:37), spawn patterns.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `detectRepoRoot` (:40-64), env-first branch.
- `.claude/hooks/tests/git-ops.test.ts`, `.claude/hooks/tests/step-commit.test.ts` — the two in-process `CLAUDE_PROJECT_DIR`-to-git-repo callers.
- `.claude/hooks/tests/harness/temp-project-root.ts`, `.claude/hooks/tests/harness/run-hook.ts` — fixture-root conventions the new semantics must keep green.
- `issues/chart/worktree-isolation/forks/binary-boundary.md` (leak evidence, Taken block), `forks/proofs.md` (P8 toplevel probe, P11 `--no-install`).
- `learnings/LESSONS.md`: 2026-09-13 fixture-shim-exec-bit (chmod 0755 for executable shims), 2026-09-13 bun-test-path-needs-dot-slash, 2026-09-30 git-fixture-temp-parent (Git-negative fixtures need scratch outside repositories).

## Decisions

- D1 — binary boundary (design 1a). `binaryPath` keeps loading `require_(path.join(PROJECT_ROOT, 'node_modules', pkg))` — no bare-name walk, so ancestors and NODE_PATH cannot satisfy it — keeps the existsSync "no usable binary" message, then applies two ordered realpath checks: (1) `realpathSync(pkgDir)` must sit inside `realpathSync(PROJECT_ROOT/node_modules)`; (2) `realpathSync(candidate)` must sit inside the canonical package dir from (1). Refusal messages name the package, the resolved path and the expected root. Isolated-linker symlinks (`node_modules/<pkg>` → `<root>/node_modules/.bun/<pkg>`) pass both checks. `FFMPEG_BIN` pointing outside the package resolves outside and is refused. The package export is used, never a copy of ffmpeg-static's platform table. Header comment (:6-8) and the D4 comment above `binaryPath` are corrected in the same change to state what the code enforces (criterion 7). Containment helper: `child === parent || child.startsWith(parent + path.sep)` on realpaths.
- D2 — C8 form (design 2a). One helper builds a fresh test-owned root per run: `mkdtemp` under a test-created parent (never `os.tmpdir` directly), copies `video-intake-optimizer.ts`, `photo-intake-optimizer.ts`, `integrations/lens/mockup-types.ts` at original relative layout, writes `bunfig.toml` with `[install] auto = "disable"`, and links `sharp`, `@img` and each needed binary package into `root/node_modules`. The parent itself holds a usable `ffmpeg-static` in `parent/node_modules` so a bare-name walk would resolve. Spawns use `bun --no-install <copied script> --spec-root <root>`; PATH carries a marker-executable dir whose `ffmpeg`/`ffprobe` shims (chmod 0755) write a sentinefile — asserted absent. The whole parent is removed recursively after the run; nothing outside it is renamed or removed.
- D3 — `detectRepoRoot` semantics. When `CLAUDE_PROJECT_DIR` is set: `cwdTop = realpath(git rev-parse --show-toplevel, cwd=process.cwd())`, `envTop = realpath(git rev-parse --show-toplevel, cwd=<env value>)`. Refuse iff both resolve and differ, throwing an error that names the `CLAUDE_PROJECT_DIR` value and the cwd toplevel. Env unset, env inside the same checkout (subdir → same toplevel), env outside every checkout (fixture temp roots), or cwd outside every checkout: today's behavior unchanged. Two `spawnSync('git', ...)` calls, cached with the root. Review note N2 records why this is narrower than the design's literal wording.
- D4 — fail-first order. New boundary tests land before the source changes and are shown red where discriminating (D5 of the standing design): FFMPEG_BIN-outside, outside-package-symlink and env-mismatch refuse cases are red against the pre-change code. C8 missing-package and NODE_PATH cases stay green on both sides (see N1) but stay in the suite as the regression lock.
- D5 — forced adaptations. `git-ops.test.ts` and `step-commit.test.ts` set `CLAUDE_PROJECT_DIR` to a git-inited temp repo and call `repoRoot()` in-process with cwd in the checkout; under D3 that is exactly the refused case. Each file gains `process.chdir(tmpDir)` before its env pin (both files are run under `bun test --isolate`, so the chdir cannot leak). No production code changes, no other test file is touched.
- D6 — test placement. `detectRepoRoot` cases go in a new `.claude/hooks/tests/repo-paths.test.ts` (inside the `hooks:selftest` glob), using `spawnSync(process.execPath, ['-e', <detectRepoRoot snippet>], { cwd, env })` over the cwd/env matrix: foreign git root env + checkout cwd (refused, both paths named), env equal to cwd toplevel (accepted), env unset (accepted), env = non-git temp root (accepted), env subdirectory of cwd's checkout (accepted).

## Interfaces

- `binaryPath(pkg, exportName): string` — signature unchanged; new throws name `pkg`, the resolved realpath and `PROJECT_ROOT/node_modules` as the expected root.
- `detectRepoRoot(): string` — signature unchanged; new throw names `CLAUDE_PROJECT_DIR` and the cwd git toplevel.
- Test helpers (local to the two test files): `makeOptimizerRoot(pkgs)` closure copier, `gitInitDir()` fixture init, `runDetect(cwd, env)` child runner.

## Units and waves

Debate off; `implement: subagents`. Disjoint owned paths, no shared test resource.

Wave 1 (2 units, independent):

- U1 — owns `.claude/skills/_shared/scripts/video-intake-optimizer.ts` and `.claude/hooks/tests/video-intake-optimizer.test.ts`. Criteria 1-5, 7. Steps: (a) write new boundary tests + rewritten C8, run them against the unmodified optimizer and record which are red (D4/N1); (b) implement D1 checks + header correction; (c) green run of the file. Shared resources: none outside its owned files; all fixtures are per-test temp roots it creates and deletes.
- U2 — owns `.claude/skills/_shared/libraries/repo-paths/index.ts`, new `.claude/hooks/tests/repo-paths.test.ts`, `.claude/hooks/tests/git-ops.test.ts`, `.claude/hooks/tests/step-commit.test.ts`. Criterion 6. Steps: (a) write repo-paths.test.ts, show the mismatch case red against unmodified repo-paths; (b) implement D3; (c) apply the D5 `process.chdir` adaptation; (d) green run of its three test files. Shared resources: none.

## Criterion → proof

| # | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun test --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts -t 'outside'` (CLI two-run success with cwd + specRoot in a temp dir) | binary resolution binding to cwd or specRoot | minutes (real encodes) | optimizer or test change |
| 2 | same file `-t 'C8'` + `-t 'NODE_PATH'` | ancestor/NODE_PATH package leaking into resolution; missing-package misattribution | seconds–minutes | same |
| 3 | same file `-t 'FFMPEG_BIN'` | env-supplied binary outside the package running | seconds | same |
| 4 | same file `-t 'symlink'` (outside refuse + `.bun` accept) | outside package realpath accepted; or isolated-linker installs rejected | seconds–minutes | same |
| 5 | same file `-t 'C8'` (asserts: names pkg, PATH marker file absent, test root removed, nothing renamed) | install mutation, PATH lookup, fixture leak | seconds | same |
| 6 | `bun test --isolate ./.claude/hooks/tests/repo-paths.test.ts` plus green `bun test --isolate ./.claude/hooks/tests/git-ops.test.ts ./.claude/hooks/tests/step-commit.test.ts` | foreign-checkout env accepted; or valid fixture roots refused | seconds | repo-paths or test change |
| 7 | `grep -n 'project-local\|node_modules' .claude/skills/_shared/scripts/video-intake-optimizer.ts` header region vs. the D1 checks the tests prove | stale header claim | seconds | optimizer change |

Leaf checks per repo config: `bun run hooks:parity` and `bun run contracts:verify` (`checks.test`); both must be green at the end. No `merge_checks` requirement is added. Not a live-run leaf: no restart boundaries needed.

## Doc checklist

- No agent or human doc is affected. The only doc claiming the old behavior is the optimizer's own header comment (:6-8, :175), corrected in place per criterion 7. Blueprint prose (`local-business-website.md` et al.) says "the project ffmpeg", consistent with the change.

## Implementation notes

- 2026-10-10 — `detectRepoRoot` gained `setRepoRootOverride(root)`, an explicit in-process binding consulted before `CLAUDE_PROJECT_DIR` and exempt from the env/cwd checkout guard (cleared by `resetRepoRootCache`). `phase-actor.withRepoRootOverride` now uses it instead of env juggling. Reason: `resolveHandoffPhaseDetailed({ repoRoot })` deliberately reads another checkout while cwd is foreign — exactly the pattern the env guard refuses — and the inject-context decoy test proved it must keep working. The guard guards ambient env, not a named code option. Covered by a new case in `repo-paths.test.ts`.
- 2026-10-10 — `pinCopyEnv` (size-fit-copy) and one `client-voice-spine` test needed the same `process.chdir` adaptation as git-ops/step-commit: they pin `CLAUDE_PROJECT_DIR` to a git-inited fixture while calling `repoRoot()` in-process. `pinCopyEnv` now chdirs into the copy and restores on unpin; the client-voice-spine test chdirs around its `normalizeRepoRelative` calls.

## Notes for review

- N1 — The design's standing rule expects C8's new form "shown red against the pre-1a optimizer (an ancestor copy resolves)". At HEAD `binaryPath` already loads the exact `<checkout>/node_modules/<pkg>` path, so an ancestor copy does not resolve and the missing-package case is green before and after. The discriminating red cases are FFMPEG_BIN, outside-symlink and env-mismatch. The ancestor-usable parent is still built (it proves no walk is introduced later), but the red-before claim is only partially demonstrable.
- N2 — D3 is narrower than the design's literal "differs from cwd's git toplevel": a literal reading refuses `env=/tmp/x` whenever cwd sits in a checkout, which is how ~25 existing tests isolate themselves (`createTempProjectRoot`, `run-hook` spawns with `cwd=tempRoot`, enforcement-parity). The refusal fires only when both sides are real git checkouts — exactly the "inherited CLAUDE_PROJECT_DIR points hooks at the wrong repo" failure in the brief ("different checkout"), while "equal or unset" behavior and every fake-root fixture stay unchanged.
- N3 — `.claude/hooks/tests/repo-paths.test.ts` is added to the design's owned-surface list so criterion 6 has a test inside the `hooks:selftest` glob.
- N4 — `process.chdir` in git-ops/step-commit is the smallest adaptation that keeps their git-inited temp repos legitimate under D3; the alternative (rewriting them as spawned children) is a larger rewrite of unrelated assertions.
