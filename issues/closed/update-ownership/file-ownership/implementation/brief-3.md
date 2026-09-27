# Brief 3: new fixtures C1-C5 (plan step 5, group A)

## 1. Goal

Add five fixture files proving file-level ownership, retirement, clash refusal, consumer-path refusal, and literal pathspecs. Plan criteria C1, C2, C3, C4, C5 and decisions D1, D3, D7, D8, D11. Outcome: each file exits 0 singly and fails against top-level-ownership behavior by mechanism.

## 2. Numbered acceptance criteria

- C1f: `ownership-files.fixtures.ts` exit 0: five tracked consumer files (`.claude/skills/mine/SKILL.md`, `.claude/workspaces/mine/x.md`, `.github/workflows/deploy.yml`, `integrations/letters/x.md`, `shared/mine.ts`) survive a release changing a framework file in each of those five directories; byte-identical after; absent from a `--check` run on an identical pair.
- C2f: `retirement.fixtures.ts` exit 0: (a) retired untouched file removed, consumer sibling in the same directory survives; (b) consumer-changed retired file stops exit 2, `--overwrite` removes it and lists it in the commit body; (c) consumer-deleted retired file: update exits 0 and a `--check` pair never names the path.
- C3f: `clashes.fixtures.ts` exit 0: six cases (consumer file where incoming ships a dir with a file beneath; consumer dir with files where incoming ships a file; each tracked, untracked, ignored) all exit 1 with tree, index, and marker bytes unchanged. Tracked means committed via `consumerExtraFiles`; untracked means `writeFile` after setup; ignored means `ignoredPaths` plus `writeFile` after setup.
- C4f: `consumer-path.fixtures.ts` exit 0: (a) release adds a path the consumer tracks that installed lacked: exit 1 without and with `--overwrite`, both when the consumer entry differs and when it is byte-identical; (b) two-release: R0 without P, R1 adds P, R2 drops P (publish R2 via exported `publishRelease` after setup, then `git fetch` in consumer); consumer tracks P identical to R1's P with marker R0; update to R1 exits 1 with P and marker unchanged; update directly to R2 exits 0 with P unchanged and marker R2.
- C5f: `literal-paths.fixtures.ts` exit 0: incoming ships `fw[1].txt` and `a*.md`; tracked consumer `fw1.txt` and `ab.md` byte-identical after exit 0.
- Every file asserts exit codes AND byte-identity or tree state; exit-code-only assertions are rejected. Paste each file's final ok lines plus the first failure met per file, if any.

## 3. Read-first list

- `.claude/skills/admin-factory-update/test/fixture-harness.ts` (`setupPair` options, `publishRelease`, `ownedFiles`, asserts)
- `.claude/skills/admin-factory-update/test/untouched.fixtures.ts` (pattern to copy: pair, inventory, run, assert, cleanup, ok line)
- `.claude/skills/admin-factory-update/test/lifecycle-retired.fixtures.ts` (retirement setup idiom)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/update-ownership/file-ownership/plan.md` C1-C5
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the index only on a gap.

## 4. Change list and needed interfaces

Five new files in `.claude/skills/admin-factory-update/test/`: `ownership-files.fixtures.ts`, `retirement.fixtures.ts`, `clashes.fixtures.ts`, `consumer-path.fixtures.ts`, `literal-paths.fixtures.ts`. Filenames must end `.fixtures.ts` (globbed by `run-fixtures.ts`).

Use `setupPair({ frameworkBase, frameworkUpdate, consumerExtraFiles, ignoredPaths, marker })`; `null` overlay values delete; `runRunner(dir, args)` with `[]`, `["--overwrite"]`, `["--check"]`, or `[sha]` ref positionals; `ownedFiles(dir, installed, incoming)`; `snapshotInventory`/`diffInventory`/`assertTreeUnchanged`/`assertCommitDelta`/`assertMarker`; `writeFile`; `git`; `publishRelease(frameworkDir)`. Marker bytes: `readFileSync` before and after. Commit body: `git(dir, ["log", "-1", "--format=%B"])`. For C4b the consumer needs the R2 ref: `git(consumerDir, ["fetch", "-q", "tamdomasource"])` after publishing R2, then `runRunner(dir, [r2sha])`.

## 5. Do-not, reasons and exceptions

- Do not edit U, harness, replay, or existing fixtures (other briefs own them; a failure caused by those files is a mismatch with pasted evidence, not a local fix). Exception: a revised brief from B.
- Do not weaken an assertion to get green (an exit-0-without-byte-check proves nothing under this leaf). Exception: none.
- Do not commit inside a fixture without re-reading head for delta asserts (`pair.pre` goes stale). Exception: none.
- Do not call `assertOwnedMatchesRelease` with owned sets containing glob-magic paths (`fw[1].txt`, `a*.md`); assert byte-identity directly instead (the assert passes paths on argv without `--literal-pathspecs`, pre-existing behavior; C5f does not need it). Exception: none.
- Do not run the full `test:factory-update` glob (B runs it). Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.
- Restated: exclusions stand because ownership of shared files sits with other briefs and this leaf's criteria demand byte-level proof; the only exception path is a revised brief from B.

## 6. Ordered steps

1. Read harness, the two pattern fixtures, plan C1-C5 (all criteria).
2. Write `ownership-files.fixtures.ts`: `frameworkBase` seeds one framework file in each of the five directories, `frameworkUpdate` changes all five, `consumerExtraFiles` adds the five mine files; run, assert byte-identity via `readFileSync`, assert marker and commit delta; second identical pair for `--check` absence (C1f).
3. Write `retirement.fixtures.ts`: three pairs per section 2 (C2f).
4. Write `clashes.fixtures.ts`: six pairs per section 2; assert exit 1, `assertTreeUnchanged`, marker bytes equal, `git diff --cached --quiet` clean (C3f).
5. Write `consumer-path.fixtures.ts`: four refusal runs plus the two-release pair per section 2 (C4f).
6. Write `literal-paths.fixtures.ts` per section 2 (C5f).
7. Run each file singly; paste first failure and final ok lines per file. A green-first-try file must still show its ok lines and the mechanism note from section 8.
8. Run section 7 commands.
- Advisory: 5 files, under 20 turns; beyond it return a mismatch, not a hard cutoff.

## 7. Commands

From the worktree root. Never `bun run test:factory-update` (B runs the full suite).

```
AKROGON_BASE=30eb2e894ceb92ebe98e0fbb92b437875205610b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun .claude/skills/admin-factory-update/test/ownership-files.fixtures.ts
bun .claude/skills/admin-factory-update/test/retirement.fixtures.ts
bun .claude/skills/admin-factory-update/test/clashes.fixtures.ts
bun .claude/skills/admin-factory-update/test/consumer-path.fixtures.ts
bun .claude/skills/admin-factory-update/test/literal-paths.fixtures.ts
```

## 8. Done-when, evidence and report

Done when all five files exit 0 singly with exit-code plus byte/tree assertions, section 7 run, and the report carries one mechanism line per file naming why top-level ownership or wildcard pathspecs could not pass it.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
