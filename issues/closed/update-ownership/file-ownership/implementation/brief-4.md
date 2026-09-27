# Brief 4: new fixtures C6, C7, C13, C11 (plan step 5, group B)

## 1. Goal

Add four fixture files proving protected paths, reserved marker, `--check` output, and production genesis isolation. Plan criteria C6, C7, C13, C11 and decisions D1, D7, D11, D5, D6. Outcome: each file exits 0 singly with byte-level assertions.

## 2. Numbered acceptance criteria

- C6f: `protected-paths.fixtures.ts` exit 0: consumer with committed and dirty files under `.spec/` and `issues/` updates exit 0 across a release changing an owned file; all four files byte-identical after; a `--check` pair never names them; the run succeeding with them dirty proves no blocking.
- C7f: `reserved-marker.fixtures.ts` exit 0: four refusals, each exit 1 with tree, index, and marker unchanged: (a) incoming tree contains `.claude/installed-release` (via `frameworkUpdate`); (b) installed tree contains the marker (via `frameworkBase`, marker R0); (c) installed tree contains top-level `.spec` (via `frameworkBase` plus rewriting the consumer marker to the main SHA and committing); (d) installed tree contains top-level `issues` (rewrite consumer marker to the main SHA `pair.oldSha`, whose tree still carries `issues/`, and commit).
- C13f: `check-output.fixtures.ts` exit 0: pair with a changed file, a retired file, and a consumer edit; `--check` exits 0 printing `write: <path>`, `remove: <path>`, `local-edit: <path>` lines, zero commits, tree unchanged; a clash pair exits 1 under both `--check` and a real run.
- C11f: `genesis.fixtures.ts` exit 0: (a) markerless pair via plain `runRunner` exits 1 with output naming the missing history (production genesis is unreachable in the synthetic chain); (b) same pair with env `FACTORY_UPDATE_RELEASE_GENESIS=<oldReleaseSha>` still exits 1, proving no env override (pass env via `runRunner` opts); (c) same pair via `runRunnerWithGenesis(dir, [], pair.oldReleaseSha)` exits 0, proving the test-only entry reaches the shared provenance function; (d) U source contains `RELEASE_GENESIS = "b8026b2b444f4c860851be637ad91b706f0a4ac7"` (read the file and match the line).
- Every file asserts exit codes AND byte-identity or tree state. Paste each file's final ok lines plus the first failure met per file, if any.

## 3. Read-first list

- `.claude/skills/admin-factory-update/test/fixture-harness.ts` (`setupPair`, `runRunner` env opts, `runRunnerWithGenesis`, asserts)
- `.claude/skills/admin-factory-update/test/untouched.fixtures.ts` (pattern to copy)
- `.claude/skills/admin-factory-update/test/refusals.fixtures.ts` (`expectRefused` shape to copy for C7f)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/update-ownership/file-ownership/plan.md` C6, C7, C11, C13
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the index only on a gap.

## 4. Change list and needed interfaces

Four new files in `.claude/skills/admin-factory-update/test/`: `protected-paths.fixtures.ts`, `reserved-marker.fixtures.ts`, `check-output.fixtures.ts`, `genesis.fixtures.ts`. Filenames must end `.fixtures.ts`.

Notes: `setupPair` already commits `issues/consumer-note.md` (tracked) and `consumerWorkspaces` writes untracked `.spec` files. For committed `.spec` and dirty variants, `writeFile` plus `git add`/`commit` in the consumer after setup, then re-read head (`git(dir, ["rev-parse", "HEAD"])`) for delta asserts. Dirty means uncommitted worktree bytes, which must survive the run. For C7c/C7d marker rewrites, `writeFile` the marker plus `git add`/`commit`, then re-read head. `runRunner(dir, args, { env: { NAME: value } })` sets env. Unchanged index means `git diff --cached --quiet` clean; use `gitTry` and assert `ok`.

## 5. Do-not, reasons and exceptions

- Do not edit U, harness, replay, or existing fixtures (a failure caused by those files is a mismatch with pasted evidence). Exception: a revised brief from B.
- Do not weaken assertions (C6 needs committed AND dirty in BOTH trees; C7 needs all four refusals). Exception: none.
- Do not assert the exact missing-history wording beyond naming a commit (wording is not the contract; naming the cause is). Exception: none.
- Do not run the full `test:factory-update` glob (B runs it). Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.
- Restated: exclusions stand because shared files belong to other briefs and wording assertions rot; the only exception path is a revised brief from B.

## 6. Ordered steps

1. Read harness, pattern fixtures, plan C6/C7/C11/C13 (all criteria).
2. Write `protected-paths.fixtures.ts`: committed `.spec/x.md`, dirty `.spec/x.md` edit in a second file or the same file dirtied, committed `issues/y.md`, dirty `issues/y.md`; run exit 0; assert four byte-identities, marker, delta; `--check` pair asserts absence (C6f).
3. Write `reserved-marker.fixtures.ts`: four pairs per section 2 with exit-1 plus tree/index/marker-unchanged asserts (C7f).
4. Write `check-output.fixtures.ts`: change plus retire plus consumer edit; assert the three prefixes with paths, zero commits, unchanged tree; clash pair both-modes exit 1 (C13f).
5. Write `genesis.fixtures.ts`: the four C11f cases (C11f).
6. Run each file singly; paste first failure and final ok lines per file.
7. Run section 7 commands.
- Advisory: 4 files, under 16 turns; beyond it return a mismatch, not a hard cutoff.

## 7. Commands

From the worktree root. Never `bun run test:factory-update` (B runs the full suite).

```
AKROGON_BASE=30eb2e894ceb92ebe98e0fbb92b437875205610b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun .claude/skills/admin-factory-update/test/protected-paths.fixtures.ts
bun .claude/skills/admin-factory-update/test/reserved-marker.fixtures.ts
bun .claude/skills/admin-factory-update/test/check-output.fixtures.ts
bun .claude/skills/admin-factory-update/test/genesis.fixtures.ts
```

## 8. Done-when, evidence and report

Done when all four files exit 0 singly with exit-code plus byte/tree assertions and section 7 run. One mechanism line per file in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
