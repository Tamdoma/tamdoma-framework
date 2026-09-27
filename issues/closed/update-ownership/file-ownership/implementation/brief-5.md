# Brief 5: new fixtures C8, C10, C12 (plan step 5, group C)

## 1. Goal

Add three fixture files proving scale transport, marker atomicity, and recovery. Plan criteria C8, C10, C12 and decisions D2, D8, D9, D10. Outcome: each file exits 0 singly; no E2BIG at 5,000 files; forced failures leave marker state restorable.

## 2. Numbered acceptance criteria

- C8f: `scale.fixtures.ts` exit 0: release of 5,000 files whose NUL-separated path list exceeds 450,000 bytes (fixture computes the sum and asserts the bound); update installs exit 0; a consumer edit to one bulk file reports exit 2 naming it; no E2BIG in any run. Paths need ~90 bytes each: pad directory and file names deterministically.
- C10f: `marker-atomicity.fixtures.ts` exit 0: six forced-failure combos plus success controls. Failures: (a) `bun install` failure via invalid incoming `package.json`; (b) marker staging failure via a pre-planted `.git/index.lock` file in the consumer; (c) rejecting `pre-commit` hook (`printf '#!/bin/sh\nexit 1\n'`, `chmodSync` 0o755). Each with a prior marker (marker bytes and the marker's index entry unchanged after; other staged checkout changes stay) and without (no marker file created). Interpretation (design wins): C10's "index state unchanged" covers the marker entry only; checkout-staged changes remain for the recovery command. Assert marker worktree bytes equal prior, `git diff --cached --name-only` excludes the marker, recovery text printed. Success controls: one clean update with marker and one markerless adoption assert marker written, staged, and committed in the update commit (`git show HEAD:.claude/installed-release` equals the release SHA).
- C12f: `recovery.fixtures.ts` exit 0: installed R0 ships `fw[1].txt` v1, incoming R1 ships v2 plus invalid `package.json`; consumer tracks dirty `fw1.txt` (uncommitted worktree change, must not block); run exits 1; capture the printed recovery pipeline from output and execute it with `sh -c` in the consumer dir; `fw[1].txt` worktree and index return to v1, `fw1.txt` worktree bytes equal pre-run bytes.
- Paste each file's final ok lines plus the first failure met per file, if any. C8f must paste the computed byte count.

## 3. Read-first list

- `.claude/skills/admin-factory-update/test/fixture-harness.ts` (`setupPair`, `publishRelease`, `ownedFiles`, `runRunner`, `runRunnerWithGenesis`)
- `.claude/skills/admin-factory-update/test/install.fixtures.ts` (install-flow fixture idiom to copy)
- `.claude/skills/admin-factory-update/test/untouched.fixtures.ts` (ok-line pattern)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/update-ownership/file-ownership/plan.md` C8, C10, C12 and D8-D10
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the index only on a gap.

## 4. Change list and needed interfaces

Three new files in `.claude/skills/admin-factory-update/test/`: `scale.fixtures.ts`, `marker-atomicity.fixtures.ts`, `recovery.fixtures.ts`. Filenames must end `.fixtures.ts`.

Notes: build the 5,000-file overlay in a loop (`bulk/padded-dir-NNN/padded-file-NNNN.md`); keep each path over 90 chars and assert `sum(len) + count > 450000`. For C10b remove `.git/index.lock` after the run before inspecting state. For C10c write the hook with `writeFile` plus `chmodSync(path, 0o755)`. Marker-entry assert: `git(dir, ["diff", "--cached", "--name-only", "-z"])` split on NUL must not include `.claude/installed-release`. Recovery capture: find the output line starting `git diff --cached --name-only -z |`; run it via `execFileSync("sh", ["-c", cmd], { cwd })`. Markerless runs use `runRunnerWithGenesis(dir, args, pair.oldReleaseSha)`.

## 5. Do-not, reasons and exceptions

- Do not edit U, harness, replay, or existing fixtures (a failure caused by those files is a mismatch with pasted evidence). Exception: a revised brief from B.
- Do not shrink the scale bound or the six-combo matrix (C8/C10 name them exactly). Exception: none.
- Do not leave `.git/index.lock` or hooks behind in ways that break later cases in the same file (each combo gets a fresh pair). Exception: none.
- Do not run the full `test:factory-update` glob (B runs it). Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.
- Restated: exclusions stand because shared files belong to other briefs and the criteria name exact bounds; the only exception path is a revised brief from B.

## 6. Ordered steps

1. Read harness, install fixture, plan C8/C10/C12 (all criteria).
2. Write `scale.fixtures.ts`: generate overlay, assert the byte bound, install run exit 0, edit run exit 2 naming the file (C8f).
3. Write `marker-atomicity.fixtures.ts`: six combos plus two success controls per section 2 (C10f).
4. Write `recovery.fixtures.ts`: forced failure, capture pipeline, execute, assert v1 restore plus dirty preservation (C12f).
5. Run each file singly; paste first failure, byte count, and final ok lines per file.
6. Run section 7 commands.
- Advisory: 3 files, under 16 turns (C10f is dense); beyond it return a mismatch, not a hard cutoff.

## 7. Commands

From the worktree root. Never `bun run test:factory-update` (B runs the full suite).

```
AKROGON_BASE=30eb2e894ceb92ebe98e0fbb92b437875205610b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun .claude/skills/admin-factory-update/test/scale.fixtures.ts
bun .claude/skills/admin-factory-update/test/marker-atomicity.fixtures.ts
bun .claude/skills/admin-factory-update/test/recovery.fixtures.ts
```

## 8. Done-when, evidence and report

Done when all three files exit 0 singly with pasted byte count, marker-state asserts, and recovery evidence, and section 7 run. One mechanism line per file in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
