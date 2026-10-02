# Plan: launch-commit-removals

Debate off (`debate: "no"` in state.yaml); synthesized directly from brief and locked design. The design already carries both slots' positions and the locked fork decision (Q1: HEAD membership, never filesystem, never `git add -A`).

## Decisions

- D1: The conversion commit's file list is `written_paths` plus each `removed_paths` entry present in HEAD of the project root. Membership is `git ls-tree -r --name-only HEAD -- <paths>` filtered back to receipt order (`lsTree` output intersected with the input list). Probe verified git 2.56.0: `ls-tree` returns only tracked entries; untracked (`dist/about.html`) and absent (`dist/missing.html`) entries produce no output.
- D2: `removed_paths` absent or `[]` commits exactly `written_paths`, unchanged. `removed_paths` present and not an array of non-empty strings halts `LAUNCH_GUARD_FAILED` with `removed_paths` in the message, before `commitExactFiles` is invoked. The guard lands in `runLaunch` beside the existing `written_paths` checks (launch-core.ts :586-592), not in a schema.
- D3: HEAD membership is a new optional `LaunchDeps` field `listHeadFiles?: (input: { project_root: string; files: string[] }) => Promise<string[]>`, defaulting to a real-git implementation owned in `launch-core.ts` (`Bun.spawn(["git","ls-tree",...])`, non-zero exit becomes `LAUNCH_GUARD_FAILED` naming `listHeadFiles`). Tests that fake `commitExactFiles` can fake it; absent receipt, never called, so the recorded call order stays `["runEmdashPreflight","openGate","proveGate","runPrep","commitExactFiles","runBringUp","claimSetup","runSiteImport","closeGate"]`. `commitExactFiles` signature unchanged.
- D4: Criterion-1 test uses a real temporary Git repository (`git init` inside the fixture's `projectRoot`, local `-c user.email/-c user.name` on commit, no `Bun.spawn` stub) and the real `commitExactFiles` and real `listHeadFiles` (omit both dep overrides). Fixture: `src/pages/about.astro` committed then deleted unstaged, `dist/about.html` untracked on disk, `dist/missing.html` absent, `notes.txt` committed then modified unstaged. Assertions: `git ls-tree --name-only HEAD` lacks `about.astro` and contains the written file; `git status --porcelain` shows `?? dist/about.html` and ` M notes.txt`; run completes. Fail-first proof: run this test against unmodified `launch-core.ts` and record the failure in the implementation report before the source change.
- D5: `repo-provision.ts` (`commitExactFiles`) untouched. Probe evidence: `git add -- <deleted-path>` stages an unstaged deletion and `git commit --only` commits it; unrelated modifications stay out. Its dedup (`exactProjectPaths` + `new Set`) covers the union, so `runLaunch` passes the concatenated list without its own dedup.
- D6: Known limit preserved, not fixed: a removal already staged (`git rm`) makes `commitExactFiles`' `git add --` fail `pathspec did not match` and launch halts `GITHUB_PUSH_FAILED`. Fixing it means changing shared `commitExactFiles`, outside this leaf.

## Read-first

- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — `LaunchDeps` (:314-332), receipt parse and commit (:580-599), `cliMain` real-deps block (:905-917; no edit needed, the new field defaults).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts` — `commitExactFiles` (:180-203), `exactProjectPaths` dedup and escape guard (:164-178), `requireGit` halt shape (:92-104).
- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` — `setupFixture` (:50-105), `StubCalls`/`stubDepsFor`/`commitExactFiles` stub (:230-330), recorded order assertion (:338).
- `.claude/skills/dev-build-emdash/test/helpers/index.ts` — `copyFixture` scratch rules; fixture `projectRoot` lives under `repoRoot()/.temp/` and needs its own `git init`.
- `issues/chart/launch-removed-paths/forks/commit-scope.md` — locked Q1 text and operation proofs (authoritative checkout).
- `learnings/LESSONS.md` — `bun test` needs `./` path prefix; leaf artifacts go to the registered checkout's `issues/` tree, not the worktree.

## Interfaces

```ts
// LaunchDeps, new optional field (launch-core.ts)
listHeadFiles?: (input: { project_root: string; files: string[] }) => Promise<string[]>;
// Returns the subset of `files` tracked in HEAD of `project_root`, via
// `git ls-tree -r --name-only HEAD -- <files>`. Non-zero exit halts LAUNCH_GUARD_FAILED.
```

No other signature changes. `commitExactFiles`, `runLaunch`, `RunLaunchInput`, `RunLaunchResult` unchanged.

## Notes for review

- The receipt JSON has no declared schema for `removed_paths`; D2 is the launch-side guard the brief names, applied at the same parse site as `written_paths`.
- No agent or human doc is affected: SKILL.md only names the receipt's `output_path_pattern`, and no doc describes the launch commit's file set. One line, no edits.
- Credentials: none (brief). No env-var check required.

## Checklist

Wave 1 — unit `launch-core` (owns `.claude/skills/dev-build-emdash/scripts/launch-core.ts`; no shared test resource; must land before wave 2 asserts the new behavior):

| # | File | Change | Criterion |
|---|------|--------|-----------|
| 1 | `launch-core.ts` | Add `listHeadFiles` optional dep (D3) + default git impl; add `removed_paths` guard (D2); union `written_paths` + HEAD-tracked `removed_paths` into `files` (D1) | 1, 2 |

Wave 2 — unit `launch-tests` (owns `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts`; needs unit `launch-core` landed; shared resource: none beyond the worktree checkout):

| # | File | Change | Criterion |
|---|------|--------|-----------|
| 2 | `launch-sequence.test.ts` | New real-repo case per D4; `StubCalls.order` gains optional `listHeadFiles` record point and `stubDepsFor` a fake `listHeadFiles` | 1 |
| 3 | `launch-sequence.test.ts` | Cases: `removed_paths` `[]` commits `written_paths`; `removed_paths: "x"` halts `LAUNCH_GUARD_FAILED` naming `removed_paths` | 2 |
| 4 | — | `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` green | 1, 2, 3 |
| 5 | — | `bun run hooks:parity && bun run contracts:verify` exit 0 | 4 |

## Verification

| Criterion | Proof command | Catches | Size | Rerun trigger |
|-----------|---------------|---------|------|---------------|
| 1 | `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` plus recorded before/after run of the new case | Missing HEAD-membership filter, `ls-tree` misuse, real-git commit dropping the deletion or swallowing untracked paths | minutes | Any edit to `launch-core.ts` commit/receipt block or the test |
| 2 | Same file's `removed_paths` guard cases | Receipt-shape regressions: absent/empty silently committing extras, malformed shape reaching git | seconds | Edits to receipt parsing |
| 3 | Same command — existing 20 cases and the recorded `calls.order` assertion | Call-order or dep-signature drift | seconds | Edits to `runLaunch` sequencing |
| 4 | `bun run hooks:parity && bun run contracts:verify` | Repo check regressions | minutes | Final state, per checks config |

Fail-first requirement: run the new criterion-1 test before editing `launch-core.ts` and record its failure output in the implementation report; the same test must pass after. No `merge_checks` additions — the leaf's scope is the leaf test file plus `checks.test`.
