# Implementation report: verify-aliases

Base: `23fe386316be7f45e4d79e3eb171c936653a109c` (AKROGON_BASE)
Head: `26e104566` (4 commits on leaf branch, detached worktree)

## Changed files and reasons

- `.claude/workflow/scripts/contracts-verify.ts` — single-name `bun run` regex replaced by list-aware traversal (`--*` flags skipped, every name in a segment visited) inside exported `reachableScriptNames(scripts, rootScript)`; `collectFrameworkVerifyEvidence` exported and built on it. (criterion 3)
- `package.json` — `framework:verify` = guard `-- -- bun run --sequential --no-exit-on-error framework:verify:fast framework:verify:core`; new `framework:verify:fast` = sequential list of the 10-step baseline; `framework:verify:core` = sequential list of the remaining 69 base steps, `hooks:verify:core` inlined as `hooks:verify-libraries hooks:verify-mojibake test:image-prop-wiring`, all `&&` and the `--parallel` group dissolved. (criteria 1, 2, 4)
- `.claude/hooks/tests/verify-aliases.test.ts` (new) — 5 tests proving done-criteria 1–4; criterion-3 test fails on the base version (missing export / flag captured as script name).
- `.claude/hooks/tests/run-with-root-state-guard.test.ts` — `verify-script-graph` assertions and destructive-fixture script map retargeted to the new shape, same strictness. No doc edits: every `framework:verify` mention in `.claude/docs/` and `browser-packs/README.md` names the public entry point; none described the `&&` chain.

## Worker waves

| Unit | Worker commit | Lane commit | Scope |
|------|---------------|-------------|-------|
| U2 | b31281b24 | 60967db56 | contracts-verify traversal |
| U1 | 55a4ae114 | f1afefa6e | package.json aliases |
| U3 | 6df8fe8d1 | aab5edb23 | verify-aliases.test.ts |
| U4 | 724b8ff58 | 26e104566 | guard-test updates + doc audit (no doc edits needed) |

Waves serialized (plan implementation note): the new alias shape is red under the old traversal, so U2 landed before U1's worktree was created.

## Commands run (results pasted)

- `bun test ./.claude/hooks/tests/verify-aliases.test.ts ./.claude/hooks/tests/run-with-root-state-guard.test.ts` → 28 pass, 0 fail (criterion proofs 1–4)
- `bun run hooks:parity` → 17 pass, 0 fail
- `bun run contracts:verify` → `contracts: ok` (pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio`, unrelated)
- `bun run hooks:selftest` → 2064 pass, 0 fail across 132 files — wall time 108s (minutes)
- `: "${AKROGON_BASE:?...}" && bun run hooks:parity && bun run contracts:verify` (`test_changed`) → pass (same outputs above)

## Done-criterion → evidence

1. Composition + union vs base → `verify-aliases.test.ts` tests 1–2 (`git show $AKROGON_BASE:package.json`, composition aliases collapsed to members).
2. Reporting shape over 2-failure fixture → test 3 (names `bad-two`, `bad-four`, non-zero exit).
3. `--sequential`/`--parallel` traversal → test 4; fail-first on base (no export, flag-as-name capture).
4. Root-state guard wraps `framework:verify` → test 5 exact string + `run-with-root-state-guard.test.ts` destructive fixture (sentinel change → exit 1).
5. `contracts:verify` + `hooks:parity` → pasted above.

## Known limitations

- Full `framework:verify` (~15 min) not run; `merge_checks` owns it at merge (plan). New alias steps are the same commands as base, only regrouped.
- `framework:verify` no longer runs any step in parallel; brief's reporting shape takes precedence.
- Fixture `bad-*` test scripts use `exit 1`; Linux-only, matching the brief's fixture scope.

## Unverified criteria

None.
