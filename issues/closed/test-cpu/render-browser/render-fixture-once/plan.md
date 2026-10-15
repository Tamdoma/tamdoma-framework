# Plan: render-fixture-once

Debate off (`debate: "no"` in state.yaml): synthesized directly from brief and design.

## What the brief demands, mapped

Four done-criteria, all local to `dev-render-satellite/test/` plus one package.json script line. Design rules that bind: built fixture network is immutable input, a test that writes into a site copies it first, no new machinery (no runner/pool/cache service), real boundaries kept, cost proven by before/after `bash time` under design.md's cost-proof rule.

## Decisions

- D1: One seed network per file, cloned per run. `fixture-ctx.ts` gains `activateRunRoot(ctx)` (factored out of `buildFixtureSites`: pin `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT`, `resetRepoRootCache`, `process.chdir`) and `cloneFixtureSites(ctx, seedDir)` (copy `seo/` and `.spec/` verbatim; `.claude` and `node_modules` are symlinks/hybrids the caller builds). `buildFixtureSites` keeps its signature and internally calls `activateRunRoot`. Seed build stays a child process (`--prepare-seed`) so test processes keep unpolluted cwd/env.
- D2: `render-fixture-run.ts` gains `--prepare-seed` (build + exit, writes no `render-result.json`) and `--seed <dir>` (clone instead of `buildFixtureSites`, then `activateRunRoot`). `--sites` semantics unchanged (build list + render list). `render-result.json` gains `fixture_source: "built" | "cloned"`.
- D3: Each of the three test files gets a `beforeAll` that spawns `bun RUNNER --prepare-seed <fileSeedDir>` once; `runChild`/`runPhoto` pass `--seed <fileSeedDir>` to every child. Children each get a fresh `mkdtemp` run root today, so criterion 2 holds mechanically: every child sees pristine cloned bytes.
- D4: `record-expectations.ts` no-arg mode becomes a single process running all three modes in order: build the network once in `runRoot/seed`, then prepare `runRoot/<mode>/` roots via `cloneFixtureSites` + `activateRunRoot`, each mode's `linkOrSandboxClaude` hybrid exactly as today (default: symlink; old-pin: `[dev-render-satellite, design-create-design-system]`; removed-module: `[dev-render-satellite]`). Checks enter `runAllChecks` so every mode runs and reports even after a failure. `SCENARIOS: Record<string, (runRoot: string) => Promise<void>>` is exported; `mainChecks(ctx) => NamedCheck[]` is exported for composition proof.
- D5: `test:renderer-expectations` script becomes one invocation: `bun .claude/skills/dev-render-satellite/test/record-expectations.ts`. `--record` and `--scenario <name>` keep working for freeze-renderer.ts (`--record`) and standalone debugging (`--scenario` builds its own network as today).
- D6: Mode order in the merged run is default checks, old-pin, removed-module. Per-mode roots make order irrelevant; the fixed order preserves today's output sequence.
- D7: A child run with `--seed` builds a full 4-site network (all sites reconciled) even when `--sites` narrows the render; today's per-build `buildFixtureSites` reconciles only `opts.sites`. The extra reconciled bytes are inputs only, and unrendered sites are archived before audit, so no assertion depends on unreconciled state. Recorded as a deliberate narrowing-vs-reconcile difference for review.
- D8: Criterion 4 target is doubtful under the operator rule (any load, better of two complete runs). Measured now (load ~10): `run-render-sites` 30.7 CPU-s, `favicon-e2e` 33.2 CPU-s, `operator-photos` 16.4 CPU-s (sum ~80 vs brief baseline 48); `record-expectations` single run: default 16.4, old-pin 2.2, removed-module ~2.2 (sum ~20.8 vs brief baseline 13.6). A `buildFixtureSites` call costs ~0.9 CPU-s. Cloning saves ~21 CPU-s on the three files (~77 projected) and ~1.2 on expectations (~19.6 projected). If implement-measured CPU stays over the ceilings, the failure is recorded against criterion 4 with before/after numbers; the leaf does not cut render work or assertion coverage to reach the ceiling (no scope in design for it; sibling leaves own render/browser cuts).

## Read-first

- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` — `buildFixtureSites`, `makeRunRoot`, `linkOrSandboxClaude`, `copyTree`, `walk`; env pin + chdir at lines ~390-397.
- `.claude/skills/dev-render-satellite/test/render-fixture-run.ts` — `args()` parser (positional = root), `main()` build step, `result` assembly.
- `.claude/skills/dev-render-satellite/test/record-expectations.ts` — `main()` modes, `scenarioOldPin`/`scenarioRemovedModule`, `runAllChecks`/`reportCheckResults`.
- `.claude/skills/dev-render-satellite/test/{favicon-e2e,run-render-sites,operator-photos-e2e}.test.ts` — `runChild`/`runPhoto` spawn sites.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resetRepoRootCache`.
- `package.json:206` — `test:renderer-expectations` line.
- Lessons used: `2026-09-28-operator-photos-repo-root-cache` (reset cache on env reassignment), `2026-09-26-fixture-serve-worker-thread` (fixture builds must not touch shared env in-process — seed build is spawned), `2026-09-13-bun-test-path-needs-dot-slash` (`./` prefix on bun test paths).

## Interfaces

```ts
// fixture-ctx.ts (new exports)
export function activateRunRoot(ctx: RunRoot): void;
export function cloneFixtureSites(ctx: RunRoot, seedDir: string): void;

// render-fixture-run.ts
// args: --prepare-seed, --seed <dir>
// render-result.json: { fixture_source: "built" | "cloned", ... }

// record-expectations.ts (new exports)
export const SCENARIOS: Record<"old-pin" | "removed-module", (runRoot: string) => Promise<void>>;
export function mainChecks(ctx: RunRoot): NamedCheck[];
```

## File checklist and waves

- Wave 1 (1 unit): U1 `fixture-ctx.ts` (`activateRunRoot`, `cloneFixtureSites`) + `render-fixture-run.ts` (`--prepare-seed`, `--seed`, `fixture_source`) + `record-expectations.ts` (`SCENARIOS`, `mainChecks`, merged `main`, seed+mode roots) + `package.json` `test:renderer-expectations` line.
- Wave 2 (3 units, all depend on U1, disjoint paths, no shared test resource — each file's seed is file-local):
  - U2 `favicon-e2e.test.ts`: `beforeAll` seed spawn + `--seed` in `runChild`.
  - U3 `run-render-sites.test.ts`: same change.
  - U4 `operator-photos-e2e.test.ts`: seed spawn with normal `env` (seed build needs only bun+files); children keep the stripped `PATH` and gain `--seed`.

Docs: no agent or human doc is affected (SKILL.md has no test-runner contract; the script line's behavior contract is package.json itself).

## Criterion proofs

| Criterion | Test/check | Proof command | Catches | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 (build once per file) | `fixture-once.test.ts` T2 + every `runChild` result carrying `fixture_source:"cloned"` | `bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/fixture-once.test.ts` via `akrogon run-check` | child that rebuilds instead of cloning | seconds | any change to runner seed path |
| 1+3 (record-expectations once + modes kept) | T3 (`SCENARIOS` keys) + implementation report shows one `[PASS]/[FAIL]` row per check incl. both scenarios from a single run | `bun run test:renderer-expectations` via `akrogon run-check` | mode dropped; per-mode rebuild costs surface in criterion-4 numbers | seconds | script line or scenario map change |
| 2 (mutation isolation) | T1 clone-integrity + T2 seed-unchanged, then `--randomize` ×3 per file green | `for i in 1 2 3; do bun test --timeout=30000 --randomize --parallel=4 ./.claude/skills/dev-render-satellite/test/<file>.test.ts || break; done` per file via `akrogon run-check` | leaked mutation between tests | minutes | any fixture-clone change |
| 3 (fails on its own break) | implementation-time break runs, each reverted after recording: (a) default — corrupt one expectation entry in `fixtures/renderer-expectations/1.7.0.json` and run `mainChecks` path via the script; (b) old-pin — inject the 0.9.0 renderer with `.hero { padding: 2rem 0; }` → `9rem` applied to the injected copy (same mutation the live check guards) or skip `renderWithVersion` restore; simplest: patch seed clone's copied `generate-satellite-tokens.ts` before the check so pinned bytes must differ; (c) removed-module — blank `renderers/0.9.0` copy's hero-split emission | same single `bun run test:renderer-expectations` invocation per break | mode goes green when its guarded behavior is broken | minutes | new scenario added |
| 4 (CPU vs main) | alternating main/head `bash time` runs at the same load, recorded | the three files `time bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/{favicon-e2e,run-render-sites,operator-photos-e2e}.test.ts` and `time bun run test:renderer-expectations`; the operator's 2026-10-14 runs in brief criterion 4 count | regression above main | minutes | any edit to the owned files |

Leaf checks: `cheap` (per leaf config) plus the criterion commands above. No whole-suite requirement — merge runs `verify` once per design D10.

## New test proof status

`fixture-once.test.ts` committed red this pass: `Export named 'cloneFixtureSites' not found` (run `68548a72`, name `fixture-once-red`). Two further reds under `--seed`-unaware runner are recorded as the same file failure (import error precedes them).

## Risks

- R1: `bun test --parallel=4` runs files in separate processes; per-file seeds are already process-local. `--randomize` shuffles test order within a file; `beforeAll` still runs first, so the seed exists before any child spawn. If bun ever runs `beforeAll` lazily, T2 catches it.
- R2: `operator-photos` children strip `PATH`; the seed spawn must not (it needs real `bun` resolution and runs before/without `binDir`). Plan pins that explicitly.
- R3: D7 widens reconciled input coverage for `--sites`-narrowed runs. If a hidden assertion depends on unreconciled bytes on a non-rendered site, the `--randomize` ×3 proof exposes it.
- R4: criterion-4 ceilings may not be met by build-once alone (D8). The fix for that is upstream scope, not this leaf's diff.

## Implementation notes

- 2026-10-14: Seed dirs hold only `seo/` + `.spec/` real files; `cloneFixtureSites` copies exactly those two subtrees. Each test file's seed lives under that file's existing `RUNS` temp root (operator-photos: a `mkdtempSync` sibling since it has no shared RUNS root) and its `beforeAll` asserts the `--prepare-seed` spawn exited 0. The seed spawn runs with default env — never the stripped `PATH` runPhoto builds for render children. The merged record-expectations run roots modes at `runRoot/seed`, `runRoot/default`, `runRoot/old-pin`, `runRoot/removed-module` under the caller-owned or mkdtemp runRoot.
