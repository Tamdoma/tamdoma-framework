# Brief 3 (W2U2): release-publisher delegates to the shared builder

## 1. Goal

Make `.claude/skills/admin-factory-update/test/release-publisher.ts` a thin wrapper over the shared builder (plan D4), keeping its exported signature.

## 2. Numbered acceptance criteria

1. `publishRelease(frameworkRepoDir: string, opts?: { drops?: readonly string[] }): string` keeps its signature (the `opts.drops` already added in the planning commit stays and is forwarded).
2. Implementation is `buildReleaseCommit({ repoDir: frameworkRepoDir, ref: "main", previousRef: "refs/heads/release", drops: opts?.drops })` imported from `../scripts/release-build`, followed by `git update-ref refs/heads/release <returned>` in that repo, returning the sha.
3. All the inline plumbing is deleted: the local `run` helper, `mainSha`/`prev` resolution, `indexDir`, `env`, `read-tree`/`rm`/`write-tree`/`commit-tree` and `BOT_*` constants. The builder owns them now; `update-ref` stays here because it is a local-ref write, not part of the transform.
4. The `import.meta.main` block keeps working: `bun release-publisher.ts <dir>` prints the sha.
5. The header comment is updated to say it delegates to `scripts/release-build.ts` (the shared builder used by the workflow publish step).
6. The file keeps importing only node builtins plus the builder; no behavior change for callers: same no-op return of `prev`, same ref update, same message/parents (assert by behavior, not by re-implementing).

## 3. Read-first

- `.claude/skills/admin-factory-update/test/release-publisher.ts` — the file you rewrite.
- `.claude/skills/admin-factory-update/scripts/release-build.ts` — the builder interface you call; read `BuildReleaseOpts`.
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` — `publishRelease` re-export and callers (`buildFramework`, several `*.fixtures.ts`).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Edit only `test/release-publisher.ts` (~60 lines → ~35).
- Consumed interface: `import { buildReleaseCommit } from "../scripts/release-build"`.

## 5. Do-not, reasons and exceptions

- Do not edit `fixture-harness.ts`, `replay-consumer.ts`, any fixture, the workflow or the builder — sibling units own them. Exception: none.
- Do not change the exported signature or return semantics — eleven fixtures plus `fixture-harness` call `publishRelease(dir)` or `publishRelease(dir, opts)`. Exception: none.
- Do not write or edit tests — a planned test red/wrong is a mismatch returned to A. Exception: none.
- Return a mismatch with evidence rather than changing the interface; the exception is a revised brief from A.

## 6. Ordered steps

1. Read the files in section 3.
2. Rewrite `release-publisher.ts` per section 2.
3. Install deps (`bun install --frozen-lockfile --backend=copyfile`), then run `bun .claude/skills/admin-factory-update/test/release-strip.fixtures.ts`. Expected: `release-strip`, `installed-copy-removed`, `hand-deleted-copy` PASS; `workflow-step` still FAILS (sibling unit owns it).
4. Run one existing consumer of the harness unchanged: `bun .claude/skills/admin-factory-update/test/untouched.fixtures.ts` must print `untouched-ok` — it proves default drops still strip `issues/` and nothing else regressed.
5. Commit only `release-publisher.ts`. The file matches the test-files path rule, so the commit message ends with a `Test-Change:` trailer naming the path and the delegation reason, no source needed.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `bun .claude/skills/admin-factory-update/test/release-strip.fixtures.ts` via `akrogon run-check --name u3-release-strip -- <cmd>` (three sections green, `workflow-step` red is expected and not yours).
- `bun .claude/skills/admin-factory-update/test/untouched.fixtures.ts` via `akrogon run-check --name u3-untouched -- <cmd>` must be green.

## 8. Done-when, evidence and report

The publisher delegates, the three builder-dependent fixture sections pass, `untouched.fixtures.ts` passes, and the commit carries the `Test-Change:` trailer. Commit id returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
