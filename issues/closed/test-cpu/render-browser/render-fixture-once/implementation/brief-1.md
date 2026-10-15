# Brief 1 (U1): fixture clone/activate helpers, runner --seed/--prepare-seed, merged record-expectations

Worktree: /home/ivan/.akrogon/worktrees/framework/render-fixture-once-u1

## 1. Goal

Plan decisions D1, D2, D4, D5: a built fixture network becomes immutable seed input cloned per run. You own `.claude/skills/dev-render-satellite/test/fixture-ctx.ts`, `.claude/skills/dev-render-satellite/test/render-fixture-run.ts`, `.claude/skills/dev-render-satellite/test/record-expectations.ts`, and the `test:renderer-expectations` line in `package.json`. No other files.

## 2. Acceptance criteria

1. `fixture-ctx.ts` exports `activateRunRoot(ctx: RunRoot): void` (the env pin + `resetRepoRootCache()` + `process.chdir(ctx.runRoot)` block currently inline in `buildFixtureSites`) and `cloneFixtureSites(ctx: RunRoot, seedDir: string): void` (copy `seedDir/seo` and `seedDir/.spec` trees into `ctx.runRoot` byte-identically, via existing `copyTree`). `buildFixtureSites` keeps its signature and calls `activateRunRoot` for the pin step instead of inline code.
2. `render-fixture-run.ts` accepts `--prepare-seed` (build the 4-site network at the positional root, then return without writing `render-result.json`) and `--seed <dir>` (call `cloneFixtureSites(ctx, dir)` then `activateRunRoot(ctx)` instead of `buildFixtureSites`; `buildIds` and `renderIds` semantics unchanged). `render-result.json` gains top-level `fixture_source: "built" | "cloned"`. `--prepare-seed` must be parsed as a flag, never as the positional root.
3. `record-expectations.ts` no-arg `main` builds the network ONCE into `runRoot/seed` (its own ctx, `linkOrSandboxClaude(ctx, REPO, null)` + `buildFixtureSites`), then runs all checks via existing `runAllChecks`: frozen-version checks + source-drift check on a `runRoot/default` mode root (symlink `.claude` as today), then `scenario old-pin` and `scenario removed-module` checks, each on its own mode root `runRoot/<name>` cloned from the seed with that scenario's current copied-skills list (`old-pin`: `["dev-render-satellite","design-create-design-system"]`, `removed-module`: `["dev-render-satellite"]`).
4. `record-expectations.ts` exports `SCENARIOS: Record<"old-pin"|"removed-module", (ctx: RunRoot) => Promise<void>>` mapping names to the refactored scenario functions. Each scenario drops its own `makeRunRoot`/`linkOrSandboxClaude`/`buildFixtureSites` head (caller prepares ctx) and uses `ctx.runRoot` where it used `runRoot`. A private helper (e.g. `prepareModeRoot(runRoot, seedDir, skills)`) does `makeRunRoot` + `mkdirSync` + `linkOrSandboxClaude` + `cloneFixtureSites` + `activateRunRoot`. `--scenario <name>` keeps working standalone: `main` prepares that ctx the same way but calls `buildFixtureSites` instead of cloning (no seed exists). `--record` unchanged.
5. `package.json` `test:renderer-expectations` becomes `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` (one invocation).
6. Planned test `test/fixture-once.test.ts` (already committed red on this branch) goes green: all 3 tests pass.

## 3. Read-first

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` — `buildFixtureSites` (~line 380), `copyTree`, `walk`, `makeRunRoot`, `linkOrSandboxClaude`
- `.claude/skills/dev-render-satellite/test/render-fixture-run.ts` — `args()` parser (note: unrecognized args currently land in `out.root`), `main()` build step and final `writeJson(render-result.json)`
- `.claude/skills/dev-render-satellite/test/record-expectations.ts` — `main()`, `scenarioOldPin`, `scenarioRemovedModule`, `recordExpectations`, `runAllChecks`, `reportCheckResults`
- `.claude/skills/dev-render-satellite/test/fixture-once.test.ts` — the committed test you must turn green; read it before editing
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resetRepoRootCache`

## 4. Change list and needed interfaces

- `fixture-ctx.ts`: extract activation; add `cloneFixtureSites`. Seed dirs contain only `seo/` and `.spec/` real files (no `.claude`, no `node_modules`, no `render-result.json`); copy exactly those two subtrees.
- `render-fixture-run.ts`: extend `Args` (`prepareSeed: boolean`, `seed: string | null`), parse both flags before the positional fallback. In `main`: after `linkOrSandboxClaude`, branch — `prepareSeed` → `buildFixtureSites(ctx, REPO, ALL_4_IDS)` and return early; `seed !== null` → `cloneFixtureSites` + `activateRunRoot`; else `buildFixtureSites` as today. Add `fixture_source` to the written result object (`"cloned"` iff `--seed`).
- `record-expectations.ts`: add `SCENARIOS`, mode-root prep helper, restructure `main` no-arg path per AC 3-4; keep `[PASS]/[FAIL]` output naming each check, e.g. `scenario old-pin`, `scenario removed-module`.
- `package.json`: single line change.

## 5. Do-not

- Do not edit any `.test.ts` file (fixture-once.test.ts is A's committed test; if it is wrong or stays red when your code is correct, return a mismatch).
- Do not touch `renderSites`, producers, `run-fixture-network.ts`, or product code.
- Do not add flags beyond `--prepare-seed`/`--seed`; no config files, no env vars.
- Do not weaken scenario semantics: `old-pin` still injects 0.9.0 from `1.2.0`, mutates sandboxed styles+token source, extends site-1, proves drift and live mutation; `removed-module` still filters hero-split and renders site-3 pinned.
- Do not change `--record` behavior (freeze-renderer.ts calls it).
- Return a mismatch instead of changing scope/interfaces; exception: a revised brief from A.

Reasons restated: tests are locked post-plan; scope changes break sibling leaves; standalone `--scenario`/`--record` callers must keep working.

## 6. Ordered steps

1. `fixture-ctx.ts`: extract `activateRunRoot`, add `cloneFixtureSites` (AC1). 
2. `render-fixture-run.ts`: args + build/clone branch + `fixture_source` (AC2).
3. `record-expectations.ts`: refactor scenarios to take ctx, add SCENARIOS + helper, merge no-arg run (AC3-4), doc comment update at file top.
4. `package.json` script line (AC5).
5. Run commands in section 7; all green (AC6).

Advisory size: ~4 files, ~80 changed lines, under 25 turns.

## 7. Commands

Run in your worktree after `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`:

```
bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/fixture-once.test.ts
bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/record-expectations.test.ts
bun .claude/skills/dev-render-satellite/test/record-expectations.ts
```

The last must print one PASS line per frozen version + source-drift + `scenario old-pin` + `scenario removed-module`, all green.

## 8. Done-when, evidence and report

All six ACs met; fixture-once.test.ts all green; the three commands above pass with pasted output. Commit your chunk on the detached HEAD (no branch needed); return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
