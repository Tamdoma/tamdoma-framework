# Implementation report: declared-type-binding

Branch: `declared-type-binding`. Base `d8815709c` → committed head `7205cfa9b` (rebased onto `origin/main` before units; no move).

## Changes

| Commit | Files | Why |
|--------|-------|-----|
| b5284feea | `.claude/hooks/tests/gate-declared-type-binding.test.ts` (new); `gate-route-binding.test.ts`, `gate-route-binding-live-list.test.ts`, `residue-gate-runner.test.ts` (fixture declarations + absolute-arg expectations) | Committed criterion tests first, shown red on base |
| 6e930bd4a | trailer only | `Test-Change:` citations for the three edited test files |
| 60f66143a (cherry-picked U1) | `.claude/hooks/infrastructure/subroutine-registry.ts` (+`loadDeclaredArgTypes`), `.claude/hooks/posttool/skill-completion.ts` | D1/D2/D4-D7: declared-type binding — undeclared/untyped/no-value `GATE_INPUT_UNBOUND` reasons, `path` → `resolveRepoPathField`, `dist_root` untouched, `evidence.path` resolved by `resolveRepoPathField` |
| 276c2deff (cherry-picked U2) | SKILL.md inputs in `dev-build-astro`, `dev-create-pitch`, `design-create-design-system`; `type: string` → `type: path` in 4 arch-config `apply/*.md` subroutines | D3 declarations |
| 7205cfa9b | `.claude/hooks/infrastructure/subroutine-registry.ts` | A repair: `canonicalSubroutineMarkdownFiles` resolved at `repoRoot()` read the wrong declarations when `skillDir` is another checkout; walk now resolves beside the given `skillDir` (criterion 6 live check reads the real skills while `process.cwd()` is a fixture root) |

## Proof results (done-criteria)

| Criterion | Command | Commit | Result |
|-----------|---------|--------|--------|
| 1 | `akrogon run-check --name c1-c4-rerun -- bun test ./.claude/hooks/tests/gate-declared-type-binding.test.ts` | 7205cfa9b | `check c1-c4-rerun: 0` — 8 pass incl. rooted `/.spec` #181 case and `ANALYTICS_APPLY_BRANCH_MISSING` on empty dir |
| 2 | same file | 7205cfa9b | green — suffixed placeholder absolute, literal neighbour unchanged |
| 3 | same file | 7205cfa9b | green — `evidence.path` equals the script arg's absolute path |
| 4 | same file | 7205cfa9b | green — string passthrough; `undeclared`/`untyped` `GATE_INPUT_UNBOUND` reasons, no launch |
| 5 | `akrogon run-check --name c5-route-binding-final -- bun test ./.claude/hooks/tests/gate-route-binding.test.ts` | 60f66143a | `check c5-route-binding-final: 0` — 16 pass, foreign-build and project-path-unbound codes preserved |
| 6 | `akrogon run-check --name c6-live-list-fix -- bun test ./.claude/hooks/tests/gate-route-binding-live-list.test.ts` | 7205cfa9b | `check c6-live-list-fix: 0` — 15 pass, all five real gate files resolve, sentinel absent |

Regression/guard runs (all green on 7205cfa9b, each file run as `bun test <file>` — the suite's `--isolate` runner mode): `residue-runner-rerun: 0` (22), `verification-gates: 0` (34 incl. the real posttool-skill spawn against `design-create-design-system`), `schema-spine: 0` (30), `adj-single-1` dispatch-outcome (20), `adj-single-2` completion-result-notice (17), `adj-single-3` deferred-gates-enable (16), `adj-single-4` residue-disposition-branches (13), `adj-single-5` subagent-stop-completion (11).

`akrogon verify` on committed head `7205cfa9b`: **green** (`verify cheap: 0`, `implementation/check-cheap-1792252496309-1198891.log`, ~40 s wall time).

## Known-red / inconsistent findings

- Running multiple gate tests in one `bun test` process fails residue/dispatch tests on stale `repoRoot()` — **pre-existing pollution at base**, identical 19 fail on `d8815709c` (`check-base-combined-*.log` vs `check-pick1-route-binding-*.log`). Suite runs files isolated; not a leaf regression.
- U1's first live-list red (fixture-root subroutine scan) was a real defect, fixed by commit 7205cfa9b and proven green by `c6-live-list-fix`.

## Worker notes

U1 (Gimli, sa-1) returned commit `5c1b8f0f` + limitation L1/L2 (repo-root scan gap) — L1 was confirmed as the c6 root cause and repaired at 7205cfa9b; L2's narrower scan is what the repair also achieves. U2 (Gandalf, sa-2) returned `d31b2be4` scoped exactly to the declared-path edits. Both worktrees removed.

## Limitations

- `component_map`, `mode`, `branch_artifact_path` type drift across arch-config/dev-build-astro declarations is pre-existing, untouched, and unreachable by any gate placeholder (first-wins order documented in plan).
- `dev-build-emdash/scripts/run-gates.ts` keeps its own substitution; out of scope per design.

## Unverified criteria

None. All six done-criteria proved at head; `checks.cheap` green via `akrogon verify`.

## Red-merge replay (2026-10-17)

Rejected merge attempt `4d3c1261-a635-4805-9dca-dde013d8db62` ran the configured `merge_checks.verify` command on base `d8815709c00bdb0d42c238ba16195219f9d12aff` / head `3172b8e9c6b0f40dd08c3c0dd3ce1dd6f770ce82` and exited 1 (`verify verify: 1`, `implementation/check-verify-1792253278801-3012310.log`): the full `framework:verify` failed one test, `input-manifest-vocabulary > live subroutine manifests carry no unlisted required-vs-optional conflicts` — six subroutine-required keys (`project_path` ×5 astro subroutines, `design_system_path` ×1) sat under skill-level `optional`.

Red reproducer on the rejected head: `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts --test-name-pattern 'live subroutine manifests carry no unlisted required-vs-optional conflicts'` → `check f2-conflict-red: 1` (`implementation/check-f2-conflict-red-1792253450611-3502151.log`, all six defects listed).

Repair `7012dba714ea7a462d9a44a218561773e1ee0dca` moves both keys to `variants[].required` scoped by `when: {subroutines: [...]}` (binder reads variants). Same reproducer now passes: `check f2-conflict-fixed: 0`. Adjacent proofs: `check f2-schema-full: 0` (327 pass), `check f2-c6-live-list: 0` (15 pass), `check f2-binding-rerun: 0` (8 pass).

Rerun of the exact rejected command on base `d8815709c00bdb0d42c238ba16195219f9d12aff` / head `7012dba714ea7a462d9a44a218561773e1ee0dca`:

```
akrogon run-check --name 'verify-replay' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Result: `check verify-replay: 0` — **green** (`implementation/check-verify-replay-1792254558921-3888417.log`, ~668 s wall time). `akrogon verify` also green on 7012dba71 (`verify cheap: 0`, `implementation/check-cheap-1792253513949-3512759.log`).
