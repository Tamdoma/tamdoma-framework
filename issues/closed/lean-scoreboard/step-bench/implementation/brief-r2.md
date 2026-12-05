# Repair brief R2: parallel trial output acceptance

## 1. Goal

Implement the product fix for review finding A-F1 against the already-committed red reproduction test T16. You own exactly one path:

- `.claude/scoreboard/bench-parallel.ts`

Edit nothing else. Write and edit no test file — T16 exists and is locked. Never launch a claude session.

Worktree creation commit: `dcd05a4a91` (your detached HEAD; if you WIP-commit, `git reset --soft` back to it before the final single commit).

## 2. The finding (essence)

`run-trial` accepts a parallel-pages trial on preflight + exactly-3-dispatches + overlap alone. A trial whose agents never write their pages is not a trial of the job the brief names ("a parallel job writing 3 pages, one per agent"), yet overlap passes trivially for failed-fast agents and the row enters results.jsonl as a false measurement. Acceptance must assert the output exists.

## 3. Locked test expectation (read it first)

`.claude/scoreboard/bench-parallel.test.ts` T16 pins this export:

```ts
checkPagesWritten(consumerRoot: string, handoffsDir: string): { ok: boolean; failures: string[] }
```

- `handoffsDir` is the directory holding the batch handoff JSONs — in the test it is the committed prep input's handoffs dir; in `run-trial` it is the consumer's handoffs dir.
- Reads every `*.json` handoff in the dir, collects `work.items[].path` (consumer-convention absolute paths like `/.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/bed-bugs.md`), maps each onto `consumerRoot` by stripping the leading slash, and fails (naming the unit/page) when any is missing. `ok: true` only when every declared page file exists.
- The test writes two of three pages, expects `ok: false` and a failure mentioning `new-providence-nj`, then writes the third and expects `ok: true`.

## 4. Implementation requirements

1. Export `checkPagesWritten` with exactly that behavior. Reuse the existing `inputPath`-style mapping logic if present (the file already maps consumer-convention paths for `checkPrepInputShape` — note that helper maps `/.spec/` → `spec/` for the INPUT tree layout, which is NOT what you need here: the trial consumer is a real `.spec` tree, so strip the leading slash directly).
2. Wire it into `run-trial`: after the overlap computation and before printing the JSON result line, run `checkPagesWritten(consumer.root, handoffsDir)`. When it fails, print the failures to stderr and treat the trial as failed exactly like an overlap failure (no result line, non-zero exit, evidence kept). The stdout contract is unchanged: exactly one JSON line on success only.
3. Keep every other behavior byte-identical: dispatch prompt, window extraction, fanout, cleanup semantics.

## 5. Do-not

- Do not edit any test file. A wrong/red test is a mismatch returned with evidence.
- Do not launch any claude session, ever.
- No `git stash`; WIP-commit and reset-soft if needed; exactly one final commit.
- No command waiting on a human; re-express denials within the same grant; never touch secrets or `.env`.
- `akrogon verify` is forbidden to you.

## 6. Ordered steps

1. Read T16, review-A.md F1, bench-parallel.ts.
2. Implement `checkPagesWritten` + wiring.
3. Repro test green; full parallel test file green; typecheck.
4. One commit.

## 7. Commands

```
akrogon run-check --name r2-repro -- bun test --isolate ./.claude/scoreboard/bench-parallel.test.ts
akrogon run-check --name r2-typecheck -- bun run hooks:typecheck
```

The typecheck will fail on sibling-unit surfaces (bench-tally.test.ts imports `countSessions` which is R1's export, and T17/T18/T19 reference behavior R1 implements) — that red is expected in your isolated tree and is not yours to fix; report it as-is with the error list so A can confirm none of the errors touch your file.

## 8. Done-when, evidence and report

Done when the repro check exits 0 and the only typecheck errors are sibling-unit ones outside your file. Return the commit id, check lines, and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
