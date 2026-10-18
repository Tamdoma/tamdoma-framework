# Review A: registered-rule-loading

Base `5319be650`, reviewed head `124794a11` (2 commits: tests `6191f4086`, engine `124794a11`).

## Judgment

The diff implements exactly the locked decision: `loadRules` iterates `RULE_PRIORITIES`, requires `rules/<id>.ts` per id, and cuts the `readdirSync` scan, `ALLOWED_RULE_IDS`, unregistered-id/duplicate throws and `?? 50` sort fallbacks. Stray file top-level never runs — proven by the marker test. Fail-closed preserved: missing file, load error, wrong exported id and missing run each throw naming file and id; the existing pretool catch still converts to exit 2 naming the file (e2e test green).

No other consumer touches the removed message shapes (`grep`: no `unregistered rule id`/`Duplicate rule id`/`Registered rules missing`/`ALLOWED_RULE_IDS` references outside the leaf). No `AREA.md` changed; `loadRules` is internal and no doc describes the folder scan — one line: no documented behavior changed.

## Evidence

- `bun test ./.claude/hooks/tests/engine.test.ts` on head: 14/14 pass (`check-engine-isolate`, `check-criterion-tests-1792310307131`).
- Deliberate break (scan restore) turned C1 red; reverted (`check-deliberate-break-1792310310262`).
- Literal criterion-4 3-file `bun test` command: red on head and retried red — then reproduced identically at base `5319be650` (9 same failures, `check-threefile-base-1792310364134`); `--isolate` runs of all three files green on head; `akrogon verify --known-red` run: `verify leaf: green`. Judgment: shared-process file-order quirk present at base, no cause in this diff — counts as passing.
- `bun run hooks:verify` on head: exit 0 (4240 selftest cases, 0 fail).
- `Test-Change` trailer present on the test commit citing the leaf and source; engine commit carries none (no test file changed in it — wait: trailer required per changed old test file; `6191f4086` carries it, `124794a11` touches only engine.ts). Correct.

## Findings

None.

## Verdict

ready
