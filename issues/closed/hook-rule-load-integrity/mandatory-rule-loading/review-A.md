# Review A: mandatory-rule-loading

Base: 786aead6e0516fe5179605fb257bfde36dfab394
Reviewed head: b3954f348 mandatory-rule-loading: fail closed on rule load failures
Debate: off (`debate: "no"`) — no positions/rebuttal artifacts expected or present.

## Diff scope

4 files, all named in brief section 4: `engine.ts`, `engine.test.ts`, `pretool-skill.test.ts`, `pretool-web-surface.test.ts`. No AREA.md files in the diff. No changes to `runEnforcement`, `getApplicableRules`, `listRules`, `normalize.ts`, `pretool-skill.ts`, or `rules/` (D7 held). No new files or exports.

## Verification evidence

- `bun test --isolate ./.claude/hooks/tests/engine.test.ts` → 12 pass / 0 fail (5 pre-existing + 7 new: missing dir, throwing file, unknown id, missing run, duplicate id, missing registered ids, e2e spawn).
- `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts ./.claude/hooks/tests/pretool-web-surface.test.ts` → 26 pass / 0 fail.
- `bun run hooks:parity` → 13 pass / 0 fail.
- `bun run contracts:verify` → ok (pre-existing warnings on test-audit-backlink-portfolio outputs_written, unrelated).
- `bun run hooks:selftest` → 1323 pass / 0 fail.
- `bun run hooks:typecheck` → exit 0.
- Worktree clean; single commit on top of base.

## Criteria check

1. Throwing file → `Failed to load rule <file>: <cause>` — verified by test and code (per-file catch rethrows with name + cause). Pass.
2. Unknown id → `Rule file <file> exports unregistered rule id '<id>'` — names file and id. Pass.
3. Missing registered id → post-loop check `Registered rules missing from <dir>: <ids>` — names missing ids. Pass.
4. Shipped dir → all 5 pre-existing tests pass; priority sort and `TAMDOMA_DEV_MODE` cache clearing unchanged. Pass.
5. e2e: `pretool-skill.ts` catch logs `Enforcement error, blocking: Failed to load rule broken-rule.ts: boom-import` to stderr, `exitBlock()` → exit 2. Test asserts both; passed in 65ms. Pass.
6. selftest + typecheck exit 0. Pass.

## Live-surface checks

- `runCliHook` merges `options.env` over `process.env` — `TAMDOMA_RULES_DIR` reaches the spawned hook. Confirmed.
- `TAMDOMA_TEST_SPEC_ROOT` → `specBaseDir()` → empty temp `.spec` → `activeWorkspace()` null → `validateResumeDispatch` allows (line 330-332). `admin-pre-update-check` is a real registered skill. Confirmed.
- Fixture copies justified: `integration-write-non-canonical.ts` reads `lens-connector-handoff.schema.json` at module load (line 52); `operator-invariants.ts` compiles `operator-invariant.schema.yaml` at module load (line 76). Fail-closed now surfaces these reads in temp-root spawns. `pretool-skill.test.ts` already copied the invariant schema; only the connector schema was added there. `pretool-web-surface.test.ts` needed both. Minimal and correct.
- `rule &&` guard in `ruleId` is warranted: `require` returns untyped data (`module.exports = 0` yields a falsy non-object). Not an invariant violation.
- Duplicate-id check runs before push; missing-id check runs post-loop. Order matches D4/D5.

## Findings

- N1 (nit): Plan's open limitation says `TAMDOMA_RULES_DIR` is "documented here and in the code." The code carries no comment noting the env var is process-global and redirects every hook in the process; only the plan documents it. The name is self-describing, so impact is minor, but a one-line comment at the resolution site would match the plan's claim.

## Verdict

nits — all six acceptance criteria verified against the live surface; no Fix findings.

## Merge evidence (slot A)

Rebased `b3954f348` onto `origin/main` `1a9e149bb` → head `10bdb4906`, no conflicts. `AKROGON_BASE` refreshed to `1a9e149bbbef9bd3d49599eb83d645f0ed0df358`.

- `bun run hooks:parity` → 13 pass / 0 fail
- `bun run contracts:verify` → ok (pre-existing test-audit-backlink-portfolio warnings)
- `bun run hooks:selftest` → 1327 pass / 0 fail
