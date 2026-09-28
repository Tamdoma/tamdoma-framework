# Brief 7: markerless fixtures C9b (plan step 5, group E)

## 1. Goal

Add six markerless-adoption fixture files: CRLF exactness, exec-bit exactness, consumer-authored refusal, failed-adoption recovery, pre-adoption untouched, adopted-then-retired. Plan criterion C9 (last six cases) and decisions D4, D5, D9, D10. Outcome: each file exits 0 singly; red-then-green per file as in brief 6.

## 2. Numbered acceptance criteria

- C9b1: `markerless-crlf.fixtures.ts` exit 0: (a) consumer commits `shared/eol.md` with CRLF bytes while every release shipped LF: adoption exits 1 with reason `unmatched-overlap` (exact match only; fixtures set `core.autocrlf` false so the blob differs); (b) consumer HEAD holds the LF blob with CRLF bytes only in the worktree: run exits 1 with reason `dirty` and output excludes `unmatched-overlap`, proving comparison used the committed entry.
- C9b2: `markerless-execbit.fixtures.ts` exit 0: consumer commits a shipped file with the executable bit flipped (`chmodSync` 0o755 plus `git add` plus commit): adoption exits 1 with reason `unmatched-overlap`, tree and no-marker state unchanged.
- C9b3: `markerless-consumer-authored.fixtures.ts` exit 0: incoming adds a new path; markerless consumer committed its own bytes at that path, never shipped in that content: adoption exits 1, and `--overwrite` also exits 1; tree unchanged, no marker created.
- C9b4: `markerless-failed-adoption.fixtures.ts` exit 0: invalid incoming `package.json` forces post-checkout `bun install` failure: adoption exits 1, no marker file exists, and the printed recovery pipeline executed via `sh -c` restores the tree (`assertTreeUnchanged` against the pre-run inventory).
- C9b5: `markerless-pre-adoption-untouched.fixtures.ts` exit 0: R0 ships `shared/legacy.md`, R1 drops it; markerless consumer adopts R1 exit 0 with `legacy.md` untouched; a following marker-backed update to a worker-published R2 also leaves it untouched. Publish R2 with `publishRelease` after an overlay change, `git fetch` in the consumer, run with `[r2sha]`.
- C9b6: `markerless-adopted-then-retired.fixtures.ts` exit 0: adopted R1 ships `shared/temp.md`; worker-published R2 drops it; adoption exits 0 with `temp.md` matching R1; marker-backed update to R2 exits 0 with `temp.md` removed and a consumer sibling in `shared/` surviving.
- Paste per file: the red line (plain `runRunner` exit 1, except C9b4-C9b6 where red is the failing or first-step run as applicable), the green ok lines, and the first setup failure met, if any.

## 3. Read-first list

- `.claude/skills/admin-factory-update/test/fixture-harness.ts` (`setupPair` with `marker: "none"`, `runRunnerWithGenesis`, `publishRelease`, asserts)
- `.claude/skills/admin-factory-update/test/untouched.fixtures.ts` (pattern to copy)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/update-ownership/file-ownership/plan.md` C9, D4, D5, D9, D10
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the index only on a gap.

## 4. Change list and needed interfaces

Six new files in `.claude/skills/admin-factory-update/test/`: `markerless-crlf.fixtures.ts`, `markerless-execbit.fixtures.ts`, `markerless-consumer-authored.fixtures.ts`, `markerless-failed-adoption.fixtures.ts`, `markerless-pre-adoption-untouched.fixtures.ts`, `markerless-adopted-then-retired.fixtures.ts`. Filenames must end `.fixtures.ts`.

Use `runRunnerWithGenesis(dir, args, pair.oldReleaseSha)` for adoptions (signature in the brief-2 return; if it differs, stop and report). CRLF bytes: `"line1\r\nline2\r\n"`. Dirty-worktree case C9b1b writes CRLF after setup without committing. Reason asserts: `result.stdout.includes("unmatched-overlap")` / `includes("dirty")`. For C9b5/C9b6 the second update runs marker-backed via plain `runRunner(dir, [r2sha])` after fetching. Fresh pairs per sub-case; extra commits require re-reading head.

## 5. Do-not, reasons and exceptions

- Do not edit U, harness, replay, or existing fixtures (a failure caused by those files is a mismatch with pasted evidence). Exception: a revised brief from B.
- Do not skip the red run (fail-first is the proof). Exception: none.
- Do not normalize line endings in fixtures (the CRLF cases depend on byte-exact blobs; keep `\r\n` literals intact). Exception: none.
- Do not run the full `test:factory-update` glob (B runs it). Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.
- Restated: exclusions stand because shared files belong to other briefs and byte-exactness is the criterion; the only exception path is a revised brief from B.

## 6. Ordered steps

1. Read harness, untouched pattern, plan C9/D4-D5/D9-D10 (all criteria).
2. Write `markerless-crlf.fixtures.ts`: committed-CRLF refusal plus worktree-CRLF dirty-proof (C9b1).
3. Write `markerless-execbit.fixtures.ts` (C9b2).
4. Write `markerless-consumer-authored.fixtures.ts`: refusal without and with `--overwrite` (C9b3).
5. Write `markerless-failed-adoption.fixtures.ts`: forced failure, no-marker assert, recovery execution and restore assert (C9b4).
6. Write `markerless-pre-adoption-untouched.fixtures.ts` and `markerless-adopted-then-retired.fixtures.ts` with worker-published R2 chains (C9b5, C9b6).
7. Run each file singly; paste red line, first failure, and ok lines per file.
8. Run section 7 commands.
- Advisory: 6 files, under 24 turns; beyond it return a mismatch, not a hard cutoff.

## 7. Commands

From the worktree root. Never `bun run test:factory-update` (B runs the full suite).

```
AKROGON_BASE=30eb2e894ceb92ebe98e0fbb92b437875205610b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun .claude/skills/admin-factory-update/test/markerless-crlf.fixtures.ts
bun .claude/skills/admin-factory-update/test/markerless-execbit.fixtures.ts
bun .claude/skills/admin-factory-update/test/markerless-consumer-authored.fixtures.ts
bun .claude/skills/admin-factory-update/test/markerless-failed-adoption.fixtures.ts
bun .claude/skills/admin-factory-update/test/markerless-pre-adoption-untouched.fixtures.ts
bun .claude/skills/admin-factory-update/test/markerless-adopted-then-retired.fixtures.ts
```

## 8. Done-when, evidence and report

Done when all six files exit 0 singly, each with pasted red and green evidence, and section 7 run. One mechanism line per file in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
