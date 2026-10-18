# Brief 1 (W1U1): shared release-tree builder script

## 1. Goal

Create `.claude/skills/admin-factory-update/scripts/release-build.ts`, the single definition of what a framework release drops and the script the GitHub publish step runs. Plan decisions D1 and D2 in `plan.md` (leaf folder).

## 2. Numbered acceptance criteria

1. The file exports `RELEASE_DROPS: readonly string[] = ["issues", ".github/workflows/release-branch.yml"]` — the only place the drop list is defined.
2. It exports `buildReleaseCommit(opts): string` with `opts = { repoDir: string; ref: string; previousRef: string | null; drops?: readonly string[] }`. It does: resolve `prev` from `previousRef` when non-null (quiet `git rev-parse -q --verify`, missing ref → null); `git read-tree <ref>^{tree}` on a temporary index; `git rm -rq --cached --ignore-unmatch -- <each drop>`; `git write-tree`; when `prev` exists and `prev^{tree}` equals the written tree, return `prev` unchanged (no new commit); otherwise `git commit-tree <tree> [-p prev] -p <resolved ref sha> -m "release: main <resolved sha> without issues/"` (parents in that order: previous release first, then the main commit) and return the new commit sha.
3. Git author and committer identity come from embedded constants `github-actions[bot]` / `41898282+github-actions[bot]@users.noreply.github.com`; `GIT_INDEX_FILE` points inside a `mkdtempSync` dir under `os.tmpdir()` removed in a `finally`.
4. `import.meta.main` CLI: requires `GITHUB_SHA` in the environment (no GITHUB_SHA → usage on stderr, exit 1). It resolves `prev` itself (`git rev-parse -q --verify origin/release` in `process.cwd()`), calls `buildReleaseCommit({ repoDir: process.cwd(), ref: <GITHUB_SHA>, previousRef: "origin/release" })`; when the returned sha equals `prev` it prints exactly `release already matches main without issues/` and exits 0; otherwise `git push origin <returned>:refs/heads/release` and prints the commit sha.
5. The script imports only `node:` builtins (child_process, fs, os, path) — it runs on `ubuntu-latest` where no packages are installed. No repo-relative imports.
6. Git calls run as `execFileSync("git", ["-C", opts.repoDir, ...])` so a bare repo path works, and failures throw the git stderr.
7. Commit message, no-op line text, bot identity and parent order are byte-identical with the values in `.github/workflows/release-branch.yml` today (message keeps saying `without issues/` even though the drop list now has two entries — locked, deliberate).

## 3. Read-first

- `.github/workflows/release-branch.yml` — the publish step being replaced; copy its exact behavior.
- `.claude/skills/admin-factory-update/test/release-publisher.ts` — the same transform in TypeScript; your script is the production version of it.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- New file: `.claude/skills/admin-factory-update/scripts/release-build.ts` (~90 lines expected).
- No callers land in your wave; later units import `buildReleaseCommit` and run the CLI. Fix the interface exactly as in criterion 2 — it is the contract two sibling units code against.

## 5. Do-not, reasons and exceptions

- Do not edit `release-publisher.ts`, `replay-consumer.ts`, `fixture-harness.ts`, `release-strip.fixtures.ts` or the workflow file — sibling units own them; overlapping edits break cherry-pick. Exception: none.
- Do not add dependencies, a usage header beyond one comment block, or options beyond the contract — the step installs no packages and the interface is pinned. Exception: a revised brief from A.
- Do not add the `issues/` drop back behind a flag or hardcode paths elsewhere — `RELEASE_DROPS` is the single list. Exception: none.
- Do not use shell strings for git calls; `execFileSync` arg arrays only, so bare repos and odd paths stay safe. Exception: none.
- Return a mismatch with evidence rather than changing the interface; the exception is a revised brief from A.

## 6. Ordered steps

1. Read the two read-first files; write `release-build.ts` per section 2.
2. Smoke it in a temp dir: `git init -b main`, configure a dummy user, commit `package.json`, `issues/note.md`, `.github/workflows/release-branch.yml`, `.github/workflows/other.yml`, copy your script to its release path, `git init --bare` an origin, `git push origin main`, then `GITHUB_SHA=$(git rev-parse HEAD) bun .claude/skills/admin-factory-update/scripts/release-build.ts`. Verify `git ls-remote origin refs/heads/release` resolves, the release tree lacks `issues/` and `release-branch.yml`, keeps the other workflow, and the commit's parents are `[main]`.
3. Re-run the same command; it must print `release already matches main without issues/` and move nothing.
4. Run without `GITHUB_SHA`; expect exit 1 and a usage line.
5. Commit only `release-build.ts`.

Advisory size: 1 file, under 8 turns.

## 7. Commands

Your smoke test from step 2 (temp repo under `os.tmpdir()`, kept output via `akrogon run-check --name u1-builder-smoke -- <cmd>`). Install deps first: `bun install --frozen-lockfile --backend=copyfile`. The leaf's planned fixture `bun .claude/skills/admin-factory-update/test/release-strip.fixtures.ts` will still fail its sections until wave 2 lands — do not treat its failures as yours; you may run it only to confirm `release-strip` fails for a missing caller change, not your script.

## 8. Done-when, evidence and report

The new script exists, the smoke test shows a pushed release commit stripped of both drops with correct parents/identity, the no-op rerun prints the kept line and moves nothing, and the missing-env run exits 1. Commit id returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
