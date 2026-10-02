# Sub-brief 1: launch-core — commit tracked `removed_paths`

Leaf: `launch-commit-removals`. Worktree (your cwd): `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/launch-commit-removals-u1`.

## 1. Goal

Implement plan decisions D1, D2, D3 in `.claude/skills/dev-build-emdash/scripts/launch-core.ts`: the conversion commit's file list becomes `written_paths` plus each `removed_paths` entry that exists in HEAD of the project root, via a new optional `LaunchDeps` function with a real-git default.

## 2. Acceptance criteria

1. `LaunchDeps` gains `listHeadFiles?: (input: { project_root: string; files: string[] }) => Promise<string[]>`. Default implementation runs `git ls-tree -r --name-only HEAD -- <files>` in `project_root` via `Bun.spawn` and returns the input-order intersection (the subset of `files` listed in HEAD). A non-zero git exit throws `CodedError("LAUNCH_GUARD_FAILED", ...)` naming `listHeadFiles`.
2. In `runLaunch`, the commit call becomes `commitExactFilesImpl({ project_root: projectRoot, files: writtenPaths.concat(trackedRemovals), ... })` where `trackedRemovals` is `listHeadFilesImpl({ project_root: projectRoot, files: removedPaths })` resolved only when `removedPaths` is a non-empty array. Dedup stays inside `commitExactFiles` — do not dedup here.
3. `removed_paths` absent or `[]`: behavior identical to today — `listHeadFiles` is never invoked and `commitExactFiles` receives exactly `writtenPaths`. The recorded stub call order `["runEmdashPreflight","openGate","proveGate","runPrep","commitExactFiles","runBringUp","claimSetup","runSiteImport","closeGate"]` is preserved.
4. `removed_paths` present and not an array, or containing a non-string or empty-string element: `throw new CodedError("LAUNCH_GUARD_FAILED", "bringup:conversion-receipt ...")` where the message names `removed_paths`, thrown before the commit call.
5. `commitExactFiles`'s signature and the call site shape (`project_root`, `files`, `message: COMMIT_MESSAGE`, `dry_run: false`) unchanged. `repo-provision.ts` untouched.

## 3. Read-first

- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — `LaunchDeps` at ~:314-332; receipt parse and commit at ~:580-599; `CodedError` usage for `LAUNCH_GUARD_FAILED` throughout; existing default-dep resolution pattern at :457 (`deps.commitExactFiles ?? commitExactFilesReal`).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts` — `defaultGit` spawn shape (:83-95) for the `Bun.spawn(["git", ...], { cwd, stdout: "pipe", stderr: "pipe" })` pattern to mirror, `commitExactFiles` (:180-203) for the dedup and `SOURCE_COMMIT_FAILED`/`GITHUB_PUSH_FAILED` halts you must not duplicate.
- `test/launch-sequence.test.ts` — read for the dep-stub shape your optional field must fit; do not edit it.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-build-emdash/scripts/launch-core.ts` only.
Shared test resource: none.
Must land first: nothing. Unit `launch-tests` (brief-2) lands after you and types its stub against `LaunchDeps["listHeadFiles"]` — keep the signature exactly as in criterion 1.

New code sketch (adapt, not verbatim):

```ts
const listHeadFilesReal: NonNullable<LaunchDeps["listHeadFiles"]> = async ({ project_root, files }) => {
  if (files.length === 0) return [];
  const proc = Bun.spawn(["git", "ls-tree", "-r", "--name-only", "HEAD", "--", ...files], { cwd: project_root, stdout: "pipe", stderr: "pipe" });
  const [exitCode, stdout, stderr] = await Promise.all([proc.exited, new Response(proc.stdout).text(), new Response(proc.stderr).text()]);
  if (exitCode !== 0) throw new CodedError("LAUNCH_GUARD_FAILED", "bringup:conversion-receipt listHeadFiles failed: " + stderr.slice(0, 200));
  const tracked = new Set(stdout.split("\n").map((line) => line.trim()).filter((line) => line !== ""));
  return files.filter((file) => tracked.has(file));
};
```

Receipt guard, placed with the existing `written_paths` checks before `commitExactFilesImpl`:

```ts
const removedPathsRaw: unknown = conversionParsed["removed_paths"];
const removedPaths: string[] = removedPathsRaw === undefined
  ? []
  : (Array.isArray(removedPathsRaw) && (removedPathsRaw as unknown[]).every((e) => typeof e === "string" && e !== "")
      ? (removedPathsRaw as string[])
      : (() => { throw new CodedError("LAUNCH_GUARD_FAILED", "bringup:conversion-receipt receipt removed_paths must be an array of strings"); })());
```

Then `const trackedRemovals: string[] = removedPaths.length === 0 ? [] : await listHeadFilesImpl({ project_root: projectRoot, files: removedPaths });` and pass `files: writtenPaths.concat(trackedRemovals)`.

## 5. Do-not, reasons and exceptions

- Do not edit `repo-provision.ts`, `commitExactFiles`, or its halt codes — the design locks that surface; a staged deletion failing there is a recorded known limit.
- Do not edit `launch-sequence.test.ts` — unit 2 owns it; your change must keep its current stubbed suite green.
- Do not stage deletions (`git rm`), use `git add -A`, or test filesystem existence — the locked decision is HEAD membership only.
- Do not add a schema, config knob, or fallback — the guard halts.
- Do not touch `issues/` files or anything outside the owned path.
- If anything here conflicts with the actual code, return a mismatch naming the conflict, the real code, and the smallest brief correction — do not silently widen scope.

Restated: every exclusion above stands because the design locks the commit helper, the fork decision, and the test file's ownership; the only authorized exception is a revised brief from A.

## 6. Ordered steps

1. Read the read-first list; locate `LaunchDeps`, the receipt block, and `commitExactFilesImpl` resolution (criterion 1).
2. Add the `listHeadFiles` optional field to `LaunchDeps` and the real-git default (criterion 1).
3. Add the `removed_paths` guard and the union commit list in `runLaunch` (criteria 2-4).
4. Run `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` — all existing tests must pass unchanged (criterion 3).
5. Run the Commands below.
6. Commit only `.claude/skills/dev-build-emdash/scripts/launch-core.ts` with a scoped message; record the commit SHA.

Advisory size: 1 file, under 12 turns.

## 7. Commands

```bash
export AKROGON_BASE=ab700d4cc16dba4c5dd5c3ef9bbd63aa0e6136af
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All five criteria hold; `launch-sequence.test.ts` stays fully green; both Commands exit 0. Commit your chunk, then fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
