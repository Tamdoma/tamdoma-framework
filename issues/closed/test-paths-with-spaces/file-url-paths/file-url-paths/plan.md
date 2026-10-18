# Plan: file-url-paths

Debate is off (`debate: "no"` in state.yaml); synthesized directly from brief.md and design.md.

## Decisions

- **D1.** All 34 maintained `new URL(..., import.meta.url).pathname` sites become `fileURLToPath(new URL(..., import.meta.url))`. Sites already wrapped in `decodeURIComponent(...)` lose the whole wrapper; the replacement is `fileURLToPath(new URL(...))`, never `fileURLToPath(decodeURIComponent(...))`, because a literal `%` in the real path would otherwise be decoded twice (map B R1).
- **D2.** Each touched file gains `import { fileURLToPath } from "node:url";` where it lacks it. No other import or code changes.
- **D3.** One diagnostic-only GritQL plugin at `.claude/scripts/file-url-pathname.grit`, registered in `biome.json` as `"plugins": ["./.claude/scripts/file-url-pathname.grit"]` (answers the design's open question: plugins resolve relative to the config file's directory, and `.claude/scripts/` is the existing repo tooling home; the plugin path is pinned verbatim by `file-url-lint.test.ts` so any relocation updates both together). Rule body, proven on the pinned Biome 2.5.13 (design P2):

  ```grit
  or {
    `new URL(import.meta.url).pathname`,
    `new URL($relative, import.meta.url).pathname`
  } as $bad where {
    register_diagnostic(
      span = $bad,
      message = "Use fileURLToPath for filesystem paths",
      severity = "error"
    )
  }
  ```

- **D4.** Exclusions per the locked design: HTTP `.pathname` stays allowed (rule matches only `import.meta.url` bases); aliased URL variables are not traced (stated limit); the three probes under `issues/chart/workers-deploy-run/slots/` are outside lint scope and untouched.
- **D5.** `run-fixtures.ts` plus the gates, fixture, helpers and upgrade EmDash suites are the spaced-copy consumer proof; `run-gates.test.ts` and `write-profile.test.ts` are excluded because they are already red on base `4df23a3` (verified: `run-gates exits 0 on the test crawl dir` and 19 `write-profile` tests fail on unrelated kit/crawl drift). Decoded sites under those files still resolve on Linux (design F2), and D3/D4 cover the construction.
- **D6.** `replay-consumer.ts` is excluded from the spaced run: its entry requires a `<consumer-path>` clone and 10-minute baselines, and its two raw constants duplicate the `RUNNER_PATH`/`WORKTREE_ROOT` shapes already exercised by `run-fixtures.ts` through `fixture-harness.ts`. Recorded as an open limitation.
- **D7.** Tests land before product code and are committed first. Migration is serial-solo (single unit, see waves).

## Read-first

- `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts` (4 raw sites; `playwrightPin` falls back silently, so only the path proves the read)
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` (module-load `existsSync` on both runner paths — the cleanest failure surface)
- `.claude/skills/dev-build-emdash/test/upgrade.test.ts` (existing `newRunHarness`; the new test deletes the three stub deps and wraps `spawn`/`readFile`)
- `.claude/skills/test-verify/test/spaced-checkout.test.ts`, `file-url-lint.test.ts` (new criterion proofs)
- `biome.json`, `node_modules/@biomejs/biome/configuration_schema.json` (`plugins` is a top-level array of paths)
- `.claude/skills/admin-factory-update/test/{replay-consumer.ts,root-meta.fixtures.ts,schema-gate.fixtures.ts,transition-five.fixtures.ts,transition-single.fixtures.ts}`
- `.claude/skills/dev-build-emdash/{scripts/{add-offer.ts,build-seed.ts,spine.ts,write-profile.ts,lib/{block-mapping.ts,convert-fit.ts,offer-routes.ts}},test/{fixture-structure.test.ts,gates/*.test.ts,helpers/{copy-fixture.test.ts,index.ts},preload/ssr-family-as-collection.ts}}`
- `.claude/hooks/tests/fixture-install.test.ts`
- `issues/chart/test-paths-with-spaces/slots/forks-map-B.md` (34-site inventory, P1/P2 probes)

## Interfaces

- `fileURLToPath` from `node:url` (returns an OS path; `new URL` normalizes `..` segments so resolved bases are already canonical).
- `biome.json` top-level `"plugins"` array of paths, Biome 2.5.13 (schema `PluginConfiguration`, plain string form).
- `lint` script `biome lint .claude integrations shared` inside `framework:verify:cheap`.

## Waves

Serial-solo: every wave holds one unit, so A implements the plan itself.

**W1-U1** — migration.
Owns: `run-upgrade.ts`; `add-offer.ts`, `build-seed.ts`, `spine.ts`, `write-profile.ts`, `lib/{block-mapping,convert-fit,offer-routes}.ts`; `fixture-harness.ts`, `replay-consumer.ts`, `root-meta.fixtures.ts`, `schema-gate.fixtures.ts`, `transition-five.fixtures.ts`, `transition-single.fixtures.ts`; `fixture-install.test.ts`; `fixture-structure.test.ts`; `gates/{conversion-dist-root,run-gates,script-dist-binding,sitemap-emdash}.test.ts`; `helpers/{copy-fixture.test.ts,index.ts}`; `preload/ssr-family-as-collection.ts`.
Test files committed first (D7).

**W2-U1** — lint guard.
Owns: `.claude/scripts/file-url-pathname.grit` (new), `biome.json`.
Requires W1-U1: `file-url-lint.test.ts` criterion 4 grep must be empty and `bun run lint` must pass with the plugin active; landed migration is its prerequisite.

## Criterion → proof map

| # | Criterion | Proof | Command | Size | Rerun trigger |
|---|-----------|-------|---------|------|---------------|
| 1 | Spaced checkout (space, `#`, `%`, `+`): factory-update and EmDash consumers resolve executable, fixture and repo paths; upgrade package read, spec copy and helper launches resolve too | `spaced-checkout.test.ts` makes a real `git clone --no-checkout` + `checkout HEAD` under `mkdtemp()/"factory copy #1%+"` (transition fixtures clone the framework root and `check-ignore` needs a repo, so git state is required), `bun install`s it, runs `run-fixtures.ts`, the green-at-base gates/fixture/helpers suites, `upgrade.test.ts` (its new default-paths test asserts the real `readFile`/`spawn` argv paths exist and the copied spec landed) and `fixture-install.test.ts`. Before: `existsSync(RUNNER_PATH)` throws at module load (`%20` path), same for gate fixture constants. After: all exit 0. Catches: raw `.pathname` regressions in any exercised consumer | `akrogon run-check --name 'spaced-checkout' -- bun test ./.claude/skills/test-verify/test/spaced-checkout.test.ts` | minutes | any `.claude/**` path-construction change |
| 2 | Reverting one site to raw `.pathname` fails that consumer | Same test file, second case: rewrites `fixture-harness.ts:21` back to raw `.pathname` in the copy and re-runs `run-fixtures.ts` → exit 1 | same command | minutes | with criterion 1 |
| 3 | Lint fails on raw/decoded construction with the plugin's message; `fileURLToPath` and HTTP `.pathname` pass | `file-url-lint.test.ts` copies `biome.json` and the `.grit` byte-for-byte into a mirror layout (includes are config-dir-relative, so the real wiring is reproduced exactly) and runs the pinned binary on four inputs: raw → exit 1 + message, decoded → exit 1 + message, `fileURLToPath` → 0, HTTP → 0 | `akrogon run-check --name 'file-url-lint' -- bun test ./.claude/skills/test-verify/test/file-url-lint.test.ts` | seconds | `biome.json`, `.grit`, or a `.pathname` edit |
| 4 | No file-URL pathname construction remains in Biome scope | Same file's last case: `git grep -F 'import.meta.url).pathname' -- .claude integrations shared` must print nothing | same command | seconds | any `.pathname` reintroduction |

## Red-at-plan evidence

- `check file-url-lint: 1` (`implementation/check-file-url-lint-1792274211408-2778022.log`): all 6 tests fail — `plugins` absent from `biome.json`, plugin file missing, and the scope grep returns 34 hits.
- `check spaced-checkout: 1` (`implementation/check-spaced-checkout-1792274647971-2972646.log`): positive run fails on `factory-update fixtures` and the three raw-site gate tests; negative case fails because the migrated line is not yet present.
- `check upgrade-path-sites: 0` (`implementation/check-upgrade-path-sites-1792274651077-2980476.log`): new upgrade test passes in a normal checkout; its red for criterion 1 is the spaced run above (module paths under the copy carry `%20`).
- Baseline gap (D5): `bun test ./.claude/skills/dev-build-emdash/test/` is red on base with 77 unrelated failures (kit/crawl drift); only green-at-base suites run in the spaced copy.

## Open limitation

`replay-consumer.ts` (D6) and the `run-gates`/`write-profile` raw-site rows (D5) carry no spaced-copy consumer proof; the lint rule and the criterion-4 grep are their coverage.

## Doc checklist

No agent or human doc affected: the change swaps a path expression for a same-shaped call and adds one lint plugin; no SKILL.md, guide, or README describes `import.meta.url).pathname` usage (grepped).
