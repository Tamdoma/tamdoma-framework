# Review A: wiring-checks-cheap

2026-11-21. Base `4884e34cb7` (= `AKROGON_BASE` = `origin/main`), reviewed head `388eb0ba20`. Diff: 2 commits, `package.json` (+5/−2 lines) and `.claude/hooks/tests/verify-aliases.test.ts` (+22 lines, one new test). Blind review, no peer contact.

## Criteria

| Criterion | Evidence | Verdict |
|---|---|---|
| C1 — cheap runs the three checks once each; selftest no longer runs them; once-check passes | `check-cheap-1795287650258-385937.log`: `test:wiring-checks` step ran 343 tests across the 3 files (`Done in 3.29s`); `hooks:selftest` is not a cheap member; `verify-aliases` once-only/conflict tests all green inside cheap | met |
| C2 — planted unwired tracked test file fails cheap naming it; removal passes | `check-cheap-unwired-plant-…-124027.log`: exit 1, `unwired` diff names `.claude/wiring-plant/plant.test.ts`; `check-cheap-unwired-removed-…-238989.log`: exit 0 | met |
| C3 — `bun run hooks:verify` still runs the three checks | `check-hooks-verify-…-258312.log`: `hooks:verify:core` member list shows `test:wiring-checks`; step output `343 pass … Ran 343 tests across 3 files` | met |

## Diff vs plan and design

- D1–D4 all landed as planned: `test:wiring-checks` (`bun test --isolate` + three explicit file args, spine pattern), appended to `framework:verify:cheap` after `test:backlink-audit-spine` and to `hooks:verify:core` after `test:image-prop-wiring`; three literal `--path-ignore-patterns` flags added to `hooks:selftest`.
- Design exclusions respected: no other test moved to cheap, no core-lane/rest-list change, no new `framework:verify*` key, no timeout edits. Only the owned keys plus the alias key changed.
- The new test matches plan.md's shape; the order correction (alias-arg order → sorted `expandScriptFiles` output) is cited in the `Test-Change:` trailer and the real output supports it — a wrong expectation in a planned test, correctly fixed by A rather than shipped red.
- Both commits carry `Test-Change:` trailers for the one changed test file; the second cites the real sorted output.

## Checks

- `hooks-verify-chain.test.ts` pins `hooks:verify:core`'s required members as inclusion-only; adding `test:wiring-checks` keeps `bun run --sequential --no-exit-on-error` prefix, no `&&` — green in the hooks-verify log.
- `run-with-root-state-guard.test.ts` asserts `framework:verify` invokes cheap then core via the staged runner — untouched.
- `verify-aliases` `findConflicts`/`findAliasConflicts` cover both double-run violations (file under two scripts, alias token reached twice) — green; the alias appears once in the `framework:verify` closure (cheap only; `hooks:verify:core` is outside that closure).
- `akrogon verify` receipt: `verify leaf 388eb0ba20…: green`.
- Doc behavior: `.claude/hooks/AREA.md` selftest line unchanged; wording already covers ignored-out files (spine precedent). No documented behavior changed.
- `selftest-timings.json` stale keys for the three moved files match the existing `backlink-audit-spine` stale-key pattern; nothing reads them for coverage.

## Findings

- Fixes: none.
- Nits: none.
- Operator actions: none.
- Grants/paid activity: none used; `grants: []`, no count lines expected and none written — consistent with `issues/timings.jsonl` audit (no live launches).

## Verdict: `ready`
