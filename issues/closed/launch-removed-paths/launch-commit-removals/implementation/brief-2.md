# Sub-brief 2: launch-tests — real-git receipt proof

Leaf: `launch-commit-removals`. Worktree (your cwd): `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/launch-commit-removals-u2`.

## 1. Goal

Implement plan decision D4 and done-criteria 1 and 2 in `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts`: prove `runLaunch` commits tracked `removed_paths` with `written_paths` through a real temporary Git repository and the real `commitExactFiles`/`listHeadFiles`, plus the `removed_paths` receipt-shape guards. Wave 1 (`launch-core`) has already landed on this worktree's base, so `LaunchDeps["listHeadFiles"]` exists.

## 2. Acceptance criteria

1. One new test (name like `runLaunch commits tracked removed paths`) where `fixture.projectRoot` is a real `git init` repo: commit `src/pages/about.astro`, `notes.txt`, then delete `src/pages/about.astro` unstaged (`rm`), create `dist/about.html` untracked, leave `dist/missing.html` absent, and modify `notes.txt` unstaged. Receipt: `written_paths` gains a real new file on disk (e.g. `src/pages/new-page.astro`), `removed_paths: ["src/pages/about.astro", "dist/about.html", "dist/missing.html"]`. Run `runLaunch` with the standard stubs but **omit** `commitExactFiles` and `listHeadFiles` overrides so the real implementations run (no `Bun.spawn` stub). Assert: `git ls-tree --name-only HEAD` lacks `src/pages/about.astro` and contains `src/pages/new-page.astro`; `git status --porcelain` still shows `?? dist/about.html` and ` M notes.txt`; `runLaunch` completes without halting on either `dist/` entry.
2. Fail-first proof: with the test in place, temporarily replace `launch-core.ts` with the pre-change version — `git show $AKROGON_BASE:.claude/skills/dev-build-emdash/scripts/launch-core.ts > .claude/skills/dev-build-emdash/scripts/launch-core.ts` — run the new test, confirm it fails (HEAD still lists `about.astro`), restore with `git checkout HEAD -- .claude/skills/dev-build-emdash/scripts/launch-core.ts`, rerun green. Paste both outputs in your report.
3. `removed_paths: []` (or absent) commits exactly `written_paths`: a stubbed-deps case asserting `calls.commitFiles` equals the fixture's `writtenPaths`.
4. `removed_paths` present but malformed (e.g. the string `"oops"`): `runLaunch` rejects `LAUNCH_GUARD_FAILED` with `removed_paths` in the message; assert via the existing `captureCoded` helper.
5. `stubDepsFor` gains a `listHeadFiles` stub that pushes `"listHeadFiles"` into `calls.order` and returns its `files` unchanged, so stub runs record the order point when `removed_paths` is non-empty. Absent receipt → never called → the existing recorded `calls.order` assertion stays `["runEmdashPreflight","openGate","proveGate","runPrep","commitExactFiles","runBringUp","claimSetup","runSiteImport","closeGate"]`.
6. All pre-existing tests pass unchanged.

## 3. Read-first

- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` — `setupFixture` (:50-105), `StubCalls`/`stubDepsFor`/commit stub (:230-330), first test's order assertion (:338), `captureCoded` (:36-46), `afterEach` scratch cleanup (:32-35).
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — the new `listHeadFiles` in `LaunchDeps` and the `removed_paths` guard in `runLaunch` (~:580-600).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts` — `commitExactFiles` (:180-203): `git status --porcelain`, `git add --`, `git commit --only`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` only.
Shared test resource: the real git repo is per-test inside the fixture scratch; nothing shared with other units.
Must land first: wave-1 `launch-core` commit (already on your base).

Interface you consume:

```ts
listHeadFiles?: (input: { project_root: string; files: string[] }) => Promise<string[]>;
```

Git setup inside the test (adapt): `git init`, `git -c user.email=test@test -c user.name=test add -A && git -c ... commit -m init`, file ops via `fs`, then status/ls-tree assertions via `Bun.spawn(["git", ...], { cwd: fixture.projectRoot })` — do not stub `Bun.spawn`; if you must spawn inside a helper keep it local to the new test.

## 5. Do-not, reasons and exceptions

- Do not edit `launch-core.ts`, `repo-provision.ts`, or any file outside the owned test file — the only permitted launch-core touch is the temporary `git show $AKROGON_BASE` swap for the fail-first proof, fully restored before your commit.
- Do not stage the deletion with `git rm` — the defect scenario is an unstaged deletion; staging changes what the test proves.
- Do not weaken, reorder, or wrap existing assertions — criterion 3 keeps the recorded call order.
- Do not add fixture files to `test/fixture/` — the repo state is built inline per test.
- Do not commit anything but the test file; `launch-core.ts` must be clean in your diff.
- If `runLaunch` behaves differently than the acceptance criteria on the new (wave-1) code, return a mismatch with the observed behavior — do not fix the source.

Restated: these exclusions hold because source ownership is unit 1's, the defect's forensic value is the unstaged-deletion shape, and the recorded order is a locked criterion; the only authorized exception is a revised brief from A.

## 6. Ordered steps

1. Read the read-first list (criteria 1, 3-5).
2. Add the `listHeadFiles` stub to `stubDepsFor` and `calls.order` recording (criterion 5).
3. Write the real-repo test and the two guard tests (criteria 1, 3, 4). Written-file receipt: `src/pages/new-page.astro` is written to disk before `runLaunch` so the real commit picks it up.
4. Run `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` — everything green (criterion 6).
5. Fail-first: swap `launch-core.ts` to `$AKROGON_BASE`, rerun the new test expecting the HEAD assertion failure, restore, rerun green; paste both outputs (criterion 2).
6. Run the Commands below.
7. Commit only `launch-sequence.test.ts`; record the SHA.

Advisory size: 1 file, under 16 turns.

## 7. Commands

```bash
export AKROGON_BASE=ab700d4cc16dba4c5dd5c3ef9bbd63aa0e6136af
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All six criteria hold; the file's full suite is green; fail-first before/after output is pasted; both Commands exit 0. Commit your chunk, then fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
