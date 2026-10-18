# Brief 2 (W2U1): workflow publish step delegates to the builder

## 1. Goal

Rewrite the publish step of `.github/workflows/release-branch.yml` so it runs the shared builder script (plan D3). Everything else in the file is locked verbatim.

## 2. Numbered acceptance criteria

1. The publish step's `run` is exactly one line: `bun .claude/skills/admin-factory-update/scripts/release-build.ts`.
2. The step keeps its position after the bun.lock step; rename it to `Publish main without issues/ and the release workflow as release`.
3. The step's `env:` block is deleted — `GIT_INDEX_FILE`, `GIT_AUTHOR_*` and `GIT_COMMITTER_*` now live inside the script (already landed at `.claude/skills/admin-factory-update/scripts/release-build.ts`; read it to confirm the identity values match the ones you delete).
4. Untouched verbatim: the `name`, `on.push.branches: [main]`, `permissions: contents: write`, `concurrency`, `runs-on: ubuntu-latest`, `actions/checkout@v4` with `fetch-depth: 0`, `oven-sh/setup-bun@v2` with `bun-version: 1.4.2`, and the `Refuse a bun.lock that is out of date with package.json` step including its `run` block.
5. No other file changes.

## 3. Read-first

- `.github/workflows/release-branch.yml` — the file you edit.
- `.claude/skills/admin-factory-update/scripts/release-build.ts` — confirm the embedded bot identity and index handling before deleting the env block.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Edit only `.github/workflows/release-branch.yml` (~15 lines changed).
- Consumed interface: the builder CLI contract — `GITHUB_SHA` in env, `previousRef: origin/release`, push inside the script.

## 5. Do-not, reasons and exceptions

- Do not touch any other workflow key, step order or whitespace outside the publish step — the file's remaining surface is design-locked. Exception: none.
- Do not keep any `env:` keys or `set -euo pipefail` on the step — criterion 2's test asserts one run line. Exception: none.
- Do not edit the builder script, tests or other files. Exception: none.
- Return a mismatch with evidence rather than changing shape; the exception is a revised brief from A.

## 6. Ordered steps

1. Read the workflow file and the script.
2. Replace the publish step per section 2.
3. Install deps (`bun install --frozen-lockfile --backend=copyfile`), then run `bun .claude/skills/admin-factory-update/test/release-strip.fixtures.ts`. Expected: `workflow-step` section PASS; `release-strip`, `installed-copy-removed`, `hand-deleted-copy` still FAIL (they wait on the sibling publisher-delegation unit; not yours to fix).
4. Commit only the workflow file.

Advisory size: 1 file, under 6 turns.

## 7. Commands

- `bun .claude/skills/admin-factory-update/test/release-strip.fixtures.ts` — keep output via `akrogon run-check --name u2-workflow-step -- <cmd>`; only the `workflow-step` section must pass.

## 8. Done-when, evidence and report

The workflow file parses, the publish step is one `bun` line, and `workflow-step` passes in the fixture while sibling sections' failures are quoted but untouched. Commit id returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
