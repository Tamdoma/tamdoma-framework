# test-isolation fork notes: slot C (blind)

Date: 2026-12-02. Bun 1.4.5, git 2.56.1, node 26.13.1. Every probe ran in the session scratch folder outside the checkout, with synthetic files and no window. No framework test was run.

## Probe results used below

- P1 (leak matrix, two synthetic files): plain `bun test a b` leaks `process.env`, `globalThis`, module state and a removed cwd (`uv_cwd` ENOENT) from file a into file b. `--isolate` resets all four. `--parallel=1` and `--parallel=2` reset all four. `--parallel=2 --no-isolate` leaks all four.
- P2 (bunfig): `[test] isolate = true`, `isolation = true`, `parallel = 2` and `parallel = true` are ignored without an error. The run still leaks.
- P3 (env): `BUN_OPTIONS=--isolate` in the process environment isolates the run and did not break `bun x.ts` or `bun run x.ts`. The same line in `.env` or `.env.test` is ignored.
- P4 (what a preload can see): `process.argv` and `process.execArgv` do not carry CLI flags. `/proc/self/cmdline` does (Linux only). Under `--isolate` and `--parallel` the preload runs again for every file. Without them it runs once. `Bun.main` is the path of the file now running in every mode.
- P5 (refusal detector): a preload `beforeEach` that remembers the first `Bun.main` and stops when it sees a second one stopped the plain two-file run (exit 1) and stayed silent for `--isolate`, `--parallel=2` and a single-file run.
- P6 (git): fixture repo inside an outer repo, `.git` renamed away. Without a ceiling `git status` exits 0 and reads the outer repo. With `GIT_CEILING_DIRECTORIES=<temp parent>` it exits 128 with `not a git repository`. The ceiling changes nothing for the restored fixture, a fixture subfolder or the outer repo. An invalid gitfile exits 128 with a different message: `gitfile does not point to a valid repository`.
- P7 (env reach): a variable set after startup reaches `node:child_process.execFileSync` children. It does not reach default `Bun.spawnSync` children.
- P8 (cleanup forms): with `using green = mk(); using red = mk()` and a throwing second create, green is disposed, under bun test and under node. With create-before-`try`, green leaks. An async test that times out runs neither `using` nor `finally` disposal. `afterAll` registered inside a test body registers and fires. `process.on('exit')` fires under node and not under bun test.

## Q1: where isolation for ad-hoc multi-file runs lives

### Pick: a refusal in the existing preload, with no script and no doc line (new option, b without a)

The preload `beforeEach` stops the run when a second test file appears in the same context and prints the rerun form, `bun test --isolate <same paths>`.

Reason: nothing in the repo can change the runner's default (P2, P3), so the choice is between instruction text and a refusal. Instruction text does not reach the seats: `akrogon config` `slots` runs seat a and the consultant on pi and seat b on codex, the repo has `CLAUDE.md` and no `AGENTS.md`, and the reports show seats typing raw `bun test` for three months with the lesson files already written. The refusal reaches every harness, needs no reading and corrects itself in one rerun. It is a deterministic invariant (signpost 2a), and by signpost 3a a multi-file run without isolation is never valid work, so it blocks nothing legal. The runner default is the cause here, not repo complexity, so the operator's rule permits the added code.

Cost: about 6 lines in `spec-sandbox-preload.ts`. A refused run wastes the first file's run time.

### Rejected

- a (script plus doc line): depends on a seat reading a file two of three harnesses do not load, and adds a second way to run tests (`bun run test` beside `bun test`). The same failure returns the first time a seat skips the line.
- b as written (a plus refusal): the refusal alone already prints the fix. The script and doc line are then two extra parts with no job.
- c (preload makes the run isolated): a preload cannot switch the mode. The only route is to read `/proc/self/cmdline` and start a second `bun test --isolate` from inside the first. That is Linux-only, hides a nested runner (see the 2026-10-08 zombie-stall lesson on nested runs) and guards the fragile part instead of removing it.
- Fixing each leak (35 module-top env files, module caches, `chdir`): this is the loop the reports describe. Each new leak became its own report (#446, #974, #988).

### Evidence

- practitioner, own probes P1 to P5, 2026-12-02.
- practitioner, `bun test --help` on 1.4.5, 2026-12-02: "`--parallel` ... Implies `--isolate`".
- better-than-training, Context7 `/oven-sh/bun`, 2026-12-02: `docs/test/parallel.mdx` ("`--parallel` implies `--isolate`", "Without `--isolate` (the default), all files share one global and one module registry"), `src/bunfig/bunfig.rs` (no isolate key in `[test]`), `src/bun_core/util.rs` (`BUN_OPTIONS` is spliced into argv for every command).
- practitioner, `akrogon config` `slots` and `harnesses`, and the repo root listing (no `AGENTS.md`), 2026-12-02.
- practitioner, `package.json`: the only `bun test` script without `--isolate` is `test:render-satellite`, and it passes `--parallel=4`. So #988's script claim does not hold on 1.4.5 and that script needs no change.

### Pitfalls

- False refusal of valid runs. Removed by detecting the invariant itself (two files in one context, P5), not flags. Single-file runs, `--isolate` and `--parallel` never trip it.
- `Bun.main` behaviour changes in a later bun. The detector then stops firing and blocks nothing. `bun-runtime-pin.test.ts` already pins the version.
- Tests that start a nested `bun test` at the repo root over several files without isolation would be refused. The leaf must check the nested callers (`rerun-named-failures.ts`, `parallel-selftest-exit.test.ts`, `spec-root-exit-probe.test.ts`, `fixture-dispose.test.ts`).
- `process.exit` inside the hook skips the preload's `afterAll` and leaks the spec root. Removed by throwing from the hook, or by removing the spec root before exit.
- The preload also loads under plain `bun --preload`, where `bun:test` hooks throw. The existing `try` block already covers that mode. Put the hook inside it.
- A run started from a subfolder does not load `bunfig.toml`, so it gets neither the refusal nor the spec sandbox. This gap exists today and no option here closes it.

### Question the fork does not ask

Should seat processes carry `BUN_OPTIONS=--isolate`? It makes every `bun test` isolated with zero repo code (P3) and would replace the refusal. It lives in akrogon's seat launch, not in this repo, so it falls under signpost 5. I would file it there and keep the refusal until it lands.

## Q2: where the git ceiling lives

### Pick: b, one line in the preload

`process.env.GIT_CEILING_DIRECTORIES = fs.realpathSync(os.tmpdir())`.

Reason: I held a in the map. The count changed my pick. There are three rename sites, not one: `step-commit.test.ts` (forced git failure) and `held-files.test.ts` (two `C1` enumeration-failure cases). One line covers all three and every later fixture. The preload already owns the same concern ("git automation must stay inert"). It removes the dependency on where `TMPDIR` points instead of patching each test.

Cost: one line. Every git child of every test gets the ceiling.

### Rejected

- a (in the one step-commit fixture): leaves the two held-files cases open, and a module-top env assignment in a test file is the #974 pattern.
- c (invalid gitfile per fixture): three edits, each about the same size as the rename it replaces, plus an assertion change, because the message becomes `gitfile does not point to a valid repository` (P6). It also tests a different failure than "no repository".

### Evidence

- practitioner, own probe P6 and P7, 2026-12-02.
- practitioner, source read 2026-12-02: `held-files.test.ts` rename sites, `git-ops.ts` `gitRun` uses `node:child_process.execFileSync` with no `env` option, so it inherits the preload's value.
- practitioner, lesson `2026-09-30-git-fixture-temp-parent.md` (one occurrence, cause was `/tmp` at 77 free inodes) and `2026-11-25-bun-spawn-sync-env-snapshot.md`.

### Pitfalls

- A git child started with default `Bun.spawnSync` does not see the value (P7). The three known sites go through `git-ops.ts` and are covered. A later fixture using `Bun.spawnSync` must pass `env`.
- Leaf worktrees live under `/tmp/akr-run`, so the ceiling `/tmp` sits above the checkout. Git still finds the checkout because discovery stops at the first `.git` below the ceiling (P6, subfolder case).
- A symlinked temp path makes git ignore the ceiling. Removed by `realpathSync`.
- `createFixtureRoot` still throws when `TMPDIR` is inside a repo (`assertOutsideGitRepo`). That is a clear error naming the root, which meets #984's expected behaviour, so it needs no change.

### Question the fork does not ask

Why did `/tmp` run out of inodes? Leaked fixture roots with full install trees (#987) are one source. Leaks fill `/tmp`, a seat moves `TMPDIR` into the worktree, and #984 fires. Q3 feeds Q2.

## Q3: how fixture roots stop leaking under bun test

### Pick: a, with the caller fix done by `using`

Add `[Symbol.dispose]: dispose` to the object `createFixtureRoot` returns. At the traced before-`try` site (`emdash-build-site.test.ts`, the `green` and `red` roots) replace the two creates and the `finally` with two `using` lines. Keep the exit handler and correct its comment: it serves node and plain-bun callers, and bun test never runs it.

Reason: the defect is a root created outside its cleanup scope. `using` ties cleanup to the create line, so that mistake cannot be written (P8). The change removes a `try/finally` and adds one property. The exit handler stays because it works for the node `run.js` callers (P8).

Cost: one library line, one comment, about minus four lines at the site. It is the first `using` in the repo. Hook-tree tests are under `tsconfig.hooks.json` with `lib: ES2023`, so a hook-tree caller would need `esnext.disposable`. Keep the change to the skills-tree site, which that config does not include. If review refuses the keyword, nest the second create inside the first root's `try`.

### Rejected

- b (library registers `afterAll` under bun test): the library is also imported by node and Playwright callers, so it would need runner detection and a guarded `bun:test` import. That is two behaviours in one function, and the preload already shows the cost (a `try/catch` around hook registration). Its one advantage is real: only `afterAll` cleans a root after an async test timeout (P8).
- Deleting the exit handler: it is the only cleanup for throw paths in the node scripts.

### Evidence

- practitioner, own probe P8, 2026-12-02.
- practitioner, source read 2026-12-02: `fixture-install/index.mjs`, `emdash-build-site.test.ts` (both creates before `try`), 34 files import the library, 26 `createFixtureRoot(` calls in test files.
- practitioner, lesson `2026-10-15-bun-test-never-runs-exit-handlers.md` (bun 1.4.3). P8 confirms it on 1.4.5.

### Pitfalls

- Async timeout leak stays (P8). Nothing in this pick removes it. Most roots are built by sync `spawnSync` installs, which a timeout cannot interrupt, so the exposed window is the awaited part of each test.
- Other before-`try` sites may exist. #987 says not every caller was traced. The leaf should list the 26 call sites once and fix only those that create outside a cleanup scope.
- `.mjs` returns are untyped and callers cast them (`as { fixtureDir: string; dispose(): void }`). A `using` site must add `[Symbol.dispose]` to its cast.

### Question the fork does not ask

Is a leaked root after a timeout worth any code? If yes, the cheapest cover is a per-run temp parent that the runner wrapper removes, and signpost 3a's correction rules that out as a new primitive. I would accept the residue.

## Q4: one leaf or several

### Pick: a, one leaf with three outcomes

Reason: under the picks above Q1 and Q2 both edit `spec-sandbox-preload.ts`, so parallel leaves would conflict at merge. The whole change is about 15 lines in three files. Three leaves cost three plan, check and merge cycles for that.

Cost: a Fix on one outcome holds the other two.

### Rejected

- b (three leaves): merge conflict on the preload and three times the lifecycle cost. It would fit only if Q1 picked a (script and doc) and Q2 picked a (fixture), where no file is shared.

### Evidence

- practitioner, file overlap from the picks above, 2026-12-02.
- model-knowledge: lifecycle cost per leaf is roughly fixed and does not shrink with diff size.

### Pitfalls

- The three outcomes get one verdict. Removed by writing three separately checkable observations in the leaf contract: a refused plain two-file run, a green step-commit and held-files run with `TMPDIR` inside a repo, and no leftover root when the second create fails.

### Question the fork does not ask

Do #974, #988 and #997 close on this leaf without touching the 35 module-top env files? I say yes. With the refusal, no run can observe those leaks.
