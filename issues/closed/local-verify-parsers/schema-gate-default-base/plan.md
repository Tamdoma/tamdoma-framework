# Plan: schema-gate-default-base

## Decisions

- D1. `resolveBase(argv, env)` returns `{ ref, source }` instead of `string`. Selection by input presence, in order: `argv.length === 2 && argv[0] === "--base"` → `{ ref: argv[1], source: "--base" }`; `argv.length === 0` with non-empty trimmed `AKROGON_BASE` → `{ ref: envBase, source: "AKROGON_BASE" }`; `argv.length === 0` with `refs/remotes/origin/HEAD` resolving to a commit → `{ ref: "origin/HEAD", source: "origin/HEAD" }`. Every other argv shape throws `UsageError` before any base is read (malformed arguments stay a `UsageError` even where `origin/HEAD` resolves). A supplied base that does not resolve keeps failing with its existing `GitCommandError` from `resolveCommit` inside `captureProducerSnapshot`; nothing in the supplied paths probes or substitutes another ref. Binding: fork `verify-parsers` Q1 1a verbatim.
- D2. The `origin/HEAD` presence probe is one focused `try { resolveCommit(cwd, "origin/HEAD", ...); return true } catch (GitCommandError with non-null status) { return false }` helper in `schema-producer-gate.ts`, reusing `resolveCommit`/`runGit`. Catching only `GitCommandError` and only when `status !== null` (git ran and refused) keeps launch failures (`status === null`, e.g. `ENOENT`) a `GitCommandError` that propagates. No new spawn mechanism, no `--quiet` needed since stderr is captured, and probing the same string `origin/HEAD` that the snapshot resolves keeps probe and use identical. The probe runs only when argv is empty and `AKROGON_BASE` is empty, so malformed argv never reaches git.
- D3. `ProducerSnapshot` and `ProducerGateResult.baseline` gain `base_source: "--base" | "AKROGON_BASE" | "origin/HEAD"`. `base_input` stays the ref string compared against (`HEAD` for `--base HEAD`, `origin/HEAD` for the third source). `runProducerGate` accepts `{ base: { ref, source } }` and carries `source` into `snapshot.base_source` → `baseline.base_source`. Binding: A's 2026-10-27 correction adopting B leaf review F7.
- D4. `USAGE` becomes `usage: schema-producer-gate.ts [--base <ref>], base ref from --base, AKROGON_BASE or origin/HEAD` so criterion 4's UsageError names all three; the `resolveBase` failure site throws `new UsageError(argv.length, USAGE)` exactly as today. No other string in the repo states the base-source rule (grep `AKROGON_BASE`, `schema-producer-gate`, `--base` over `.claude/`, `docs/`, `issues/` md: only the USAGE text and fixture comments), so no agent or human doc is affected — answering the design's `Open for the plan`.
- D5. Fixture coverage lands in `schema-gate.fixtures.ts`: new `repoWithOrigin()` helper (local-path clone of `repo()`, which yields `refs/remotes/origin/HEAD` → `origin/main` with no network), `GateReport.baseline` gains `base_source`, `schema-gate-missing-base` asserts all three names in stderr, `schema-gate-baseline-fields` asserts `base_source === "--base"` and `merge_base === HEAD`, plus seven new blocks (one per criterion branch below). The helper returns `{ clone, origin }` and every block removes both.
- D6. Run shape: one unit owns the only product file → serial-solo; A implements inline, no workers.

## Read-first paths

- `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts` — `resolveBase`, `USAGE`, `ProducerSnapshot`, `runProducerGate`, main error mapping.
- `.claude/skills/admin-factory-update/scripts/schema-version-check.ts` — `resolveCommit` (rev-parse --verify `ref^{commit}`), `runGit`, `isKnownGateError`, `formatKnownError` (UsageError context prints `usage:` verbatim).
- `.claude/skills/admin-factory-update/scripts/analyze-schema-versions.ts` — `UsageError` (shared with `run-version-check.ts`; class message is not edited), `GitCommandError` (`status === null` only on launch failure), `SchemaChangeInput`.
- `.claude/skills/admin-factory-update/test/schema-gate.fixtures.ts` — the fixture suite this leaf extends.
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` — `git`/`gitTry` helpers imported by the suite.
- `package.json` — `test:schema-version-bumps` (no argument, inside `framework:verify:cheap`), `skills:typecheck` file list (includes the gate, not the fixture file).
- `issues/chart/local-verify-parsers/forks/verify-parsers.md` Taken Q1 1a + 2026-10-27 correction; `issues/chart/merge-gate/forks/cheap-checks.md` Taken 2a (the lock this narrows).
- `learnings/LESSONS.md` — consulted; relevant: `bun test <path>` needs `./` prefix (does not apply: suite runs under plain `bun`); git-negative fixtures need scratch outside repositories (does not apply: criterion 4 uses a repo without a remote, not a deleted `.git`).

## Needed interfaces

```ts
type BaseSource = "--base" | "AKROGON_BASE" | "origin/HEAD";
type BaseSelection = { ref: string; source: BaseSource };
const resolveBase = (argv: readonly string[], env: NodeJS.ProcessEnv): BaseSelection;
const runProducerGate = (cwd: string, opts: { base: BaseSelection }): ProducerGateResult;
// ProducerSnapshot + baseline gain: readonly base_source: BaseSource;
```

`captureProducerSnapshot(cwd, base.ref)` is unchanged; `resolveCommit`, `runGit`, `analyzeSchemaChanges`, `hydrateSchemaChangeInputs` unchanged; `package.json` `test:schema-version-bumps` stays argument-free; `issues/config.yaml` `test_changed` untouched.

## File/criterion checklist

### Wave 1 — U1 (serial-solo: only product file)

- Owns: `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts`
- Shared test resource: none (fixture suite spawns its own tmp repos; no live fixture, account or site).
- Lands after: nothing; test commit `8ea7c255d` already holds `schema-gate.fixtures.ts`.
- Work: D1 return type + precedence; D2 probe helper; D3 `base_source` through snapshot → baseline; D4 USAGE.
- Docs: no agent or human doc names the two-source rule — checklist line resolved as "no doc affected" (D4).

Serial-solo: the single unit per wave triggers implement-issue's rule — A implements the plan itself, no workers.

## Verification

Every criterion is proven at the real CLI boundary (spawned `bun schema-producer-gate.ts` in synthetic tmp repos) by `akrogon run-check --name "schema-gate-fixtures" -- bun .claude/skills/admin-factory-update/test/schema-gate.fixtures.ts`. The suite halts on first failure; all red demos below were captured with later failing blocks temporarily block-commented, then restored before the test commit.

### Criterion 1 — origin/HEAD default, clean repo

- Observation: `schema-gate-origin-head-clean` — clone with `HEAD == origin/HEAD`, no args, no `AKROGON_BASE` → exit 0, stdout `baseline.base_input === "origin/HEAD"`, `base_source === "origin/HEAD"`, `base_ref === head_ref === merge_base === HEAD`. State before: `resolveBase` throws UsageError for the same invocation. Failure caught: #419 regression — bare `test:schema-version-bumps` red in any clone.
- Conditions checked: (a) `origin/HEAD` chosen only when argv empty and env empty — traced: D1 probes inside `argv.length === 0` after the env branch, so a supplied input can never reach the probe; the D4 throw is the only `argv.length !== 0` exit, covered by `schema-gate-malformed-args`. (b) `base_source` present — D3, covered by this case plus `schema-gate-baseline-fields`.
- Red evidence: `expected exit 0, got 1 err={ "error": "UsageError", ... }` — check `schema-gate-red-c1: 1` (implementation/check-schema-gate-red-c1-1793137915328-2554792.log).

### Criterion 2 — unbumped change ahead of origin/HEAD

- Observation: `schema-gate-origin-head-unbumped` — clone, branch `work`, commit `V1_EDITED` without bump, args `[]` → exit 1, stderr `SchemaVersionBumpRequired` naming `.claude/schemas/example.schema.yaml`. Failure caught: default base silently accepted an unbumped change.
- Conditions checked: (a) chosen base is `origin/HEAD`, not `HEAD`/local main — traced: D1 returns the literal `"origin/HEAD"` which `captureProducerSnapshot` feeds to `merge-base`; local main is never spelled. The committed-difference property is what the ahead commit exercises; a wrong equal-to-HEAD base would report clean. (b) flagging path unchanged — `analyzeSchemaChanges` untouched; existing committed/staged/worktree/rename cases stay.
- Red evidence: `expected SchemaVersionBumpRequired, got { "error": "UsageError" ... }` — check `schema-gate-red-c2: 1` (implementation/check-schema-gate-red-c2-1793137922784-2555437.log).

### Criterion 3 — precedence and no fallback

- Observations:
  - `schema-gate-flag-wins-all` — `--base HEAD` + `AKROGON_BASE=origin/HEAD` + real `origin/HEAD` → `base_input === "HEAD"`, `base_source === "--base"`. Red at base (`base_source` missing): check `schema-gate-red-c3-flag: 1` (check-schema-gate-red-c3-flag-1793137931058-2556373.log).
  - `schema-gate-env-beats-origin-head` — `AKROGON_BASE=HEAD` + real `origin/HEAD` → `base_input === "HEAD"`, `base_source === "AKROGON_BASE"`. Red at base: check `schema-gate-red-c3-env: 1` (check-schema-gate-red-c3-env-1793137926636-2555873.log).
  - `schema-gate-bad-env-base` — `AKROGON_BASE=no-such-ref` + real `origin/HEAD` → exit 1, stderr contains `GitCommandError` and `no-such-ref`. Green at base; red demo under break A (probe `origin/HEAD` before env → silent fallback, `got exit 0`): check `schema-gate-breakA-badenv: 1` (check-schema-gate-breakA-badenv-1793137969481-2561022.log).
  - `schema-gate-bad-flag-base` — `--base no-such-ref` + `AKROGON_BASE=HEAD` + real `origin/HEAD` → exit 1, `GitCommandError` naming `no-such-ref`. Green at base; red demo under break B (unresolvable supplied falls back to `origin/HEAD` → `got exit 0`): check `schema-gate-breakB-badflag2: 1` (check-schema-gate-breakB-badflag2-1793138004690-2563519.log).
- Conditions checked: (a) `--base` read before env — traced argv branch first; a swapped order cannot occur without reordering D1's first branch. (b) env read before probe — break A red demo on `bad-env-base` proves the case catches env-loses-to-origin. (c) supplied unresolvable → GitCommandError, no substitute — traced: the supplied ref flows to `resolveCommit` which throws `GitCommandError` before any later code can run; `origin/HEAD` is resolved only inside `resolveBase` while supplying, never after resolution. Break B red demo on `bad-flag-base` proves the case catches swallowing the error. `formatKnownError` prints `operation` (`Producer gate requires a resolvable base ref no-such-ref`) — names the ref.
- Failure caught: precedence inversion or silent fallback masking a bad supplied base.

### Criterion 4 — nothing usable and malformed argv

- Observations:
  - `schema-gate-missing-base` (extended) — `repo()` (no remote → `origin/HEAD` unresolvable), args `[]`, no env → exit 1, `UsageError`, stderr names `--base`, `AKROGON_BASE`, `origin/HEAD`. Red at base (stderr lacks `origin/HEAD`): check `schema-gate-red-c3-badenv: 1` (check-schema-gate-red-c3-badenv-1793137934263-2557543.log; also schema-gate-red-c1 run hit it first).
  - `schema-gate-malformed-args` — clone with `origin/HEAD`, args `["--bogus"]` → exit 1, `UsageError`. Green at base; red demo under break B (malformed argv resolves a base → `expected exit 1, got 0`): check `schema-gate-breakB-malformed: 1` (check-schema-gate-breakB-malformed-1793138008118-2564931.log).
  - `schema-gate-baseline-fields` (extended) — `--base HEAD` clean run asserts all five baseline fields incl. `base_source === "--base"` and `merge_base === HEAD`. Red at base (`base_source` missing): check `schema-gate-red-baselinefields: 1` (check-schema-gate-red-baselinefields-1793137938628-2559245.log).
- Conditions checked: (a) UsageError fires only when no supplied input AND no `origin/HEAD` — traced D2 probe result drives the last branch; `repo()` has no remote so the probe is red in the fixture itself. (b) naming all three — string assertion on the usage text (D4). (c) malformed argv — break B red demo proves the case catches argv-shape acceptance.

### Proof commands

- All criteria: `akrogon run-check --name "schema-gate-fixtures" -- bun .claude/skills/admin-factory-update/test/schema-gate.fixtures.ts` — real CLI boundary, seconds (~5 s), rerun on any edit to the gate or its selection/evidence shape.
- Brief "bare cheap no longer fails": `bun run test:schema-version-bumps` in a clone with `origin/HEAD` is the same invocation as criterion 1; `bun run framework:verify:cheap` remains the brief's named whole run — seconds-to-minutes, rerun before implement finishes.
- Size: seconds for the fixture suite; minutes for cheap. Restart boundaries: none (no slow runs, no model or paid calls, no recordings).

## Credentials

None: `state.yaml env_names: []`, `akrogon status` prints no `Missing:` lines, the design names no variables. No blockers.

## Held notes

- B's standing dissent (any inferred base is new comparison policy) is recorded; implementation follows binding Q1 1a.
- The `UsageError` message prefix "Expected 2 arguments" is shared with `run-version-check.ts` and stays; criterion 4 is satisfied by the `usage:` string naming all three sources (D4), which `formatKnownError` prints verbatim in both `message` and `context.usage`.
