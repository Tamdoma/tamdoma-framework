# Plan: verify-aliases

Debate off (`debate: "no"`); synthesized directly from brief + locked design against the live tree. No credentials named by the design; `akrogon status` prints no `Missing:` lines. No blockers.

## Read first

- `package.json` — `scripts.framework:verify`, `framework:verify:core`, `hooks:verify:core` (live shape)
- `.claude/hooks/scripts/run-with-root-state-guard.ts` — guard contract (`-- -- <command>`)
- `.claude/workflow/scripts/contracts-verify.ts` — `collectFrameworkVerifyEvidence` (~674) and `CROSS_CHECK_MATRIX` consumer (~124)
- `.claude/hooks/tests/run-with-root-state-guard.test.ts` — existing `verify-script-graph` describe + guard fixtures to update
- `.claude/hooks/tests/contracts-verify.test.ts` — fixture root already exercises the traversal (no changes expected)
- `docs/reference-index.md` — doc surface for the audit unit
- `learnings/LESSONS.md` — `bun test` needs `./` prefix; fixture shims need chmod; leaf artifacts go to the registered checkout

## Decisions

- D1 — `framework:verify:fast` is one `bun run --sequential --no-exit-on-error` list over exactly the brief's baseline: `hooks:parity hooks:selftest contracts:verify hooks:typecheck hooks:typecheck:state-fixtures skills:typecheck fingerprint:typecheck lint validators:verify-secret-env validators:verify-secret-env-index` (10 commands). No `&&` joins, so every baseline step reports.
- D2 — `framework:verify:core` keeps its name and becomes one `bun run --sequential --no-exit-on-error` list of the base `framework:verify:core` steps minus D1's baseline coverage. `bun run hooks:verify:core` is replaced by its non-baseline members (`hooks:verify-libraries hooks:verify-mojibake test:image-prop-wiring`) so inner failures name a step; the `--parallel` trio dissolves into `framework:verify:fast` (skills/fingerprint typecheck and lint run sequentially there — design forecloses no shape for fast, and 2c accepts the leaf's chosen run order).
- D3 — `framework:verify` keeps the guard verbatim: `bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun run --sequential --no-exit-on-error framework:verify:fast framework:verify:core`. The core alias stays runnable standalone for area debugging.
- D4 — In `contracts-verify.ts`, replace the single-name regex with token parsing: each `bun run` invocation consumes script-name tokens until `&&`, `||`, `;`, `|` or end, skipping `--*` flags. Export `collectFrameworkVerifyEvidence` so criterion tests call it directly. `collectScriptPathsFromCommand` is unchanged (it reads `bun <path>` entries, not `bun run`).
- D5 — Live `package.json` has no two scripts with identical values; "duplicate registrations" resolves to the duplicated step coverage inside `framework:verify:core`, handled by D2. No script deletion needed.
- D6 — All new tests live in `.claude/hooks/tests/verify-aliases.test.ts`; the stale graph assertions and the destructive-fixture script map in `run-with-root-state-guard.test.ts` are updated to the D1–D3 shape.

## Needed interfaces

- `bun run framework:verify:fast` — named later in config `checks` by the operator (off-route per design).
- `bun run framework:verify` — config `merge_checks` (already live).
- `collectFrameworkVerifyEvidence(repoRoot)` exported from `contracts-verify.ts` — consumed by the criterion-1 and criterion-3 tests.
- `AKROGON_BASE` env (set at dispatch, e.g. `23fe3863…`) — criterion 1 diffs base `framework:verify:core` via `git show $AKROGON_BASE:package.json`.

## Waves

### Wave 1

- U1 `package.json` — rewrite `framework:verify`, `framework:verify:core`, add `framework:verify:fast` per D1–D3. Owns: `package.json`.
- U2 `contracts-verify.ts` — traversal fix + export per D4. Owns: `.claude/workflow/scripts/contracts-verify.ts`.

U1/U2 have disjoint paths and no shared fixture; they share the wave.

### Wave 2 (needs W1 landed)

- U3 `.claude/hooks/tests/verify-aliases.test.ts` — four criteria tests: (c1) compose-union proof against `$AKROGON_BASE`, (c2) fixture `package.json` with two `exit 1` steps under `bun run --sequential --no-exit-on-error` asserting both step names in output and non-zero exit, (c3) traversal fixture proving scripts inside `--sequential`/`--parallel` lists are reached, (c4) `framework:verify` guard-wrapped and sentinel-change fails the run. Owns the new file.
- U4 `run-with-root-state-guard.test.ts` updates + doc audit — retarget `verify-script-graph` assertions and the destructive-fixture script map to D1–D3; audit `.claude/docs/{framework-overview,getting-started,validation,architecture,concepts}.md` and `.claude/browser-packs/README.md` for stale `framework:verify`/`&&`-chain descriptions and fix wording only where it describes the changed surface. Owns the test file and the doc lines it touches.

## Acceptance criteria → proof

| # | Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|-----------|---------------|--------------------|------|---------------|
| 1 | `fast` = baseline; `verify` ⊇ `fast` ∪ base `core` steps | `bun test ./.claude/hooks/tests/verify-aliases.test.ts` (composition test; `AKROGON_BASE` required) | dropped or misplaced step | seconds | `package.json` edit |
| 2 | full-run reports both failing steps, exits non-zero | same file (fixture test) | `&&`-chain regression hiding later failures | seconds | alias shape edit |
| 3 | traversal reaches `--sequential`/`--parallel` list entries | same file (traversal test) | flag captured as script name; fail-first on base (no export, regex captures flag) | seconds | traversal edit |
| 4 | guard still wraps `framework:verify`, sentinel change fails | same file + `bun test ./.claude/hooks/tests/run-with-root-state-guard.test.ts` | guard dropped from wrapper | seconds | `framework:verify` line edit |
| 5 | repo checks green | `bun run contracts:verify && bun run hooks:parity` | evidence-traversal breakage, hook drift | minutes | any W1/W2 edit |

Docs affected: the `framework:verify` description in `.claude/docs/framework-overview.md` and any `framework:verify:core`/`&&`-chain wording found by U4's audit; no agent SKILL.md describes the gate's internals (checked by grep during U4, update only if a live claim names the old shape).

## Open limitations

- `framework:verify` no longer runs any step in parallel; the brief's reporting shape takes precedence over the former `--parallel` trio, and 2c accepts the cost.
- `issues/config.yaml` still names `test`/`merge_checks` targets; the operator re-points `checks` at `framework:verify:fast` post-merge (design off-route, not leaf work).
- Merge conflicts on the `framework:verify:core` line with test-cleanup-* leaves are rebase work, not a dependency.

## Implementation notes (2026-10-03)

- Wave re-serialization refines the W1/W2 grouping: U1 and U2 cannot share a wave because the new `framework:verify` alias shape makes `contracts:verify` red until the D4 traversal lands, so U2 lands first, U1 second, U3+U4 (disjoint paths) last. Order only; unit scopes unchanged.
- D4 interface detail: `contracts-verify.ts` also exports `reachableScriptNames(scripts, root)` — the pure closure used by `collectFrameworkVerifyEvidence` — so the criterion-1 union test compares reachable-name sets (a pure composition alias such as `hooks:verify:core` is preserved by its member commands, not its name).
- `hooks:verify`/`hooks:verify:core` keep their exact current text; nothing outside `framework:verify*` scripts is edited.
