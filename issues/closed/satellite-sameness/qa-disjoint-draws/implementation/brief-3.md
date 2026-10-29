# Sub-brief 3: summed QA need in expectedFiles (plan D3)

Worktree: /home/ivan/.akrogon/worktrees/framework/qa-disjoint-draws-u3

## 1. Goal

Make the build-pools preflight size each shared QA pool to the summed network need, so `build-pools.ts --check` (and build mode) halts `FROZEN_POOLS_INVALID`/`POOL_COUNT_INSUFFICIENT` with the summed need when a pool can serve one site but not all. Plan decision: D3.

## 2. Acceptance criteria

1. In `expectedFiles` (`.claude/skills/arch-discover-providers/scripts/build-pools.ts` ~line 310): `qa_questions`, `qa_topics` and `qa_geo_scopes` needs accumulate per pool path by sum, the way `page_records` already does — `expected.set(path, { path, need: (current?.need ?? 0) + need.count, ... })`. Every other `put` call keeps max semantics.
2. `qa_geo_scopes` sums per `pools/qa-geo-scopes/<geoKey>.json` — the sum is over the sites sharing that geo file (the `put` site-loop already groups by `paths.qa_geo_scopes_path`, which includes the geoKey, so summing per path does this for free).
3. The geo-file floor loop (`Math.max(current?.need ?? 0, 1)`) and slug-pool/neighborhoods `put` semantics are unchanged.
4. The planned criterion-3 test `a QA pool big enough for one site but below the network need halts --check naming pool, size and need` in `test/build-pools.test.ts` goes green: exit 1, `FROZEN_POOLS_INVALID`, `qa-questions.json: size <max1> below need <sum>`.
5. Every other test in `test/build-pools.test.ts` stays green except the two not-yet-satisfied new tests (`thin topic groups` needs the U1 capacity code; `research instructions` needs the U4 doc) — those two may stay red in your worktree and are A's to integrate.

## 3. Read-first list

- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — `expectedFiles` (~line 310-360): the `put` helper and the `page_records` `expected.set` sum pattern at ~line 340
- `.claude/skills/arch-discover-providers/test/build-pools.test.ts` — the committed criterion-3/4/5 tests and `planQaNeeds` helper (do not edit tests)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `build-pools.ts`: replace `put(paths.qa_questions_path, ...)` and `put(paths.qa_topics_path, ...)` calls and the `else` `put(paths.qa_geo_scopes_path, ...)` branch with summed `expected.set` accumulation mirroring the `page_records` branch (keep `kind` and `label` values identical: `'qa-questions'`/`'qa-questions.json'`, `'qa-topics'`/`'qa-topics.json'`, `'qa-geo-scopes'`/`` `qa-geo-scopes ${basename(...)}` ``).
- No interface changes, no test edits.

## 5. Do-not, reasons and exceptions

- Do not touch `runCheck`, `parityGate`, `drawReport` or the smell gate — this unit is `expectedFiles` only.
- Do not change `put` semantics or `neighborhoods`/slug/name-topics/citations sizing — only the three QA pools sum.
- Do not sum across different `qa_geo_scopes` paths — different geo files keep independent sums.
- Do not edit tests or fixtures — locked; a red planned test is a mismatch returned to A.
- Mismatch path: return a mismatch with evidence to A; the exception is a revised brief from A.

## 6. Ordered steps

1. Read `expectedFiles`; make the three QA needs sum per path (criteria 1-3).
2. Run the targeted tests (section 7): criterion-3 test green, everything else green except the two noted (criterion 5).

Advisory size: 1 file, under 6 turns.

## 7. Commands

```bash
bun install --frozen-lockfile --backend=copyfile
akrogon run-check --name u3-check-summed -- bun test --isolate ./.claude/skills/arch-discover-providers/test/build-pools.test.ts -t 'below the network need'
akrogon run-check --name u3-build-pools -- bun test --isolate ./.claude/skills/arch-discover-providers/test/build-pools.test.ts
```

## 8. Done-when, evidence and report

`u3-check-summed` exit 0; `u3-build-pools` exit 0 except the two noted reds — cite each `check <label>: <exit> <path>` line and paste the two red test names if `u3-build-pools` is not fully green. Commit only your chunk (`fix(qa-disjoint-draws): sum QA pool needs in expectedFiles`), return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
