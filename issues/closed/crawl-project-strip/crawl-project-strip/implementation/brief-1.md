# Worker brief U1 — crawl-project-strip: shared.ts pull-path strip and publish

Worktree: `/home/ivan/.akrogon/worktrees/framework/crawl-project-strip-u1`
Created at leaf commit: `841a46fa3` (HEAD at wave start).

## 1. Goal

Implement plan decisions D1–D7 in `integrations/seo-spider/shared.ts` so the five new pull cases plus the extended provenance-mismatch case in `integrations/tests/seo-spider.test.ts` (already committed, currently red) go green while every pre-existing case stays green. Bug: Tamdoma/tamdoma-framework#698 — a 155–165 MB `crawl.seospider` downloads into the committed `seo/` tree on every pull; nothing reads it.

## 2. Numbered acceptance criteria

All in `bun test --isolate ./integrations/tests/seo-spider.test.ts`:

1. `pull strips downloaded project files and keeps every other remote file` — green.
2. `pull --skip-crawl strips downloaded project files and keeps every other remote file` — green.
3. `pull --skip-crawl keeps the prior run untouched and leaves no scratch when the download fails mid-transfer` — green.
4. `pull leaves no run folder and no scratch when the provenance download fails after the crawl bytes arrive` — green.
5. `pull --skip-crawl keeps the prior raw when the staged move into raw fails` — green.
6. `pull leaves no scratch when a reuse pull succeeds` — green.
7. `pull --skip-crawl refuses a run whose local provenance differs and changes nothing` (extended) — green.
8. Every other case in the file, plus all of `seo-spider-shared.test.ts`, still passes.

## 3. Read-first list

- `integrations/seo-spider/shared.ts` — `executeCrawlAndFetch`, `runRemoteCrawl`, `stageSkippedRun`, `classifyFileEntry`, `RuntimeHooks`, `getRuntime`.
- `integrations/tests/seo-spider.test.ts` — the six new cases + extended mismatch case; `fakeRunDownload` derives the provenance run id from `basename(localPath)` (`.staging-` prefix stripped).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Design/plan binding decisions (copied below, §4).

## 4. Change list and needed interfaces

**Only `integrations/seo-spider/shared.ts`.** The tests pin this behavior (do not redesign):

- **D1 scratch**: root `path.join(repoRoot(), '.temp', 'integrations', 'seo-spider')`; `executeCrawlAndFetch` creates ONE private parent per pull via `fsp.mkdtemp(path.join(scratchRoot, 'pull-'))` and passes it down. Leaf dir inside it: `<runId>` (fresh) / `.staging-<runId>` (reuse) — required basenames (fake derives run id from `basename(localPath)`).
- **D2 strip**: `stripProjectFiles(crawlDir)` recursively walks the staged `crawl/` tree and `unlink`s files whose lowercased name ends with `.seospider` OR `.dbseospider` (note: `.dbseospider` does NOT end with `.seospider` — test both suffixes). Removes files only; directories stay even if emptied. Runs before the move, on both paths.
- **D3 staging**: `runRemoteCrawl` gets `scratchParent` instead of `localRunDir`; downloads `remote.../crawl` and `remote.../provenance.json` into `<scratchParent>/<runId>` (same remote paths, same two scp calls); it never touches `runDir`. `stageSkippedRun` gets `scratchParent` instead of `localCrawlsRoot`; stages into `.staging-<runId>`; the provenance comparison still runs against `runDir/provenance.json` before `runDir` is touched, and the mismatch branch throws WITHOUT cleaning (the caller's finally does). Both paths yield `{ stagedDir, provenance }`; fresh provenance is parsed from `<runId>/provenance.json` in scratch.
- **D4 publish**: `publishStagedRun({ runtime, stagedDir, runDir })`: `mkdir(runDir, recursive)` → strip → if `runDir/raw` exists `fsp.rename` it into the scratch parent as `prev-raw-<runId>` → move staged `crawl` to `runDir/raw` via `runtime.rename` → on that move's error, `fsp.rename` the backup back to `runDir/raw` and rethrow the original → `fsp.copyFile(stagedDir/provenance.json → runDir/provenance.json)`. Rename failures propagate loudly (context wrap optional, keep the cause).
- **D5 hook**: `RuntimeHooks` gains `rename: (src: string, dest: string) => Promise<void>`; `getRuntime()` defaults it to `fsp.rename`. Used ONLY for the staged→`raw` move (backup/restore stay `fsp.rename`). The test injects one `EXDEV` failure on `dest` basename `raw`.
- **D6 cleanup**: `executeCrawlAndFetch` wraps staging+publish+manifest+latest in `try { ... } finally { fsp.rm(scratchParent, { recursive: true, force: true }) }`. Remove the late `if (staged !== null) fsp.rm(staged.stagingDir)` and the `fsp.rm(stagingDir)` inside the mismatch branch.
- **D7 classify**: `classifyFileEntry` drops only the `.seospider` alternative; `.crawl` and `.srp` keep `type: report`. `collectManifestFiles` stays a top-level listing.
- Untouched: the Screaming Frog command (`--save-crawl` stays), the remote PowerShell script, `commands/pull.ts`, `commands/resolve.ts`, `executeCrawlAndFetch`'s public signature.

## 5. Do-not, reasons and exceptions

- Do NOT write or edit any test file. The planned tests are the contract; a red or wrong-looking planned test is a **mismatch** — return the failing output and evidence instead of editing. Exception: a revised brief from A.
- Do NOT run `git stash` (shared across all worktrees). To set work aside, WIP-commit, then `git reset --soft 841a46fa3` before your final single commit.
- No new dependencies; no unrelated cleanup; keep the diff inside `shared.ts`.
- Return a mismatch with evidence (the conflicting requirement + smallest brief correction) instead of changing scope or an interface; the exception is a revised brief from A.
- Restated: no test edits, no stash, shared.ts only, mismatches returned not widened.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Read `shared.ts` pull path and the six new tests end to end.
3. Edit `shared.ts`: `RuntimeHooks.rename` + `getRuntime` default; `classifyFileEntry`; rework `runRemoteCrawl`, `stageSkippedRun`, `executeCrawlAndFetch` to the staged/publish shape (D1–D6).
4. Run the file command in §7; all green. (~1 file, under 8 turns.)

## 7. Commands

```sh
bun install --frozen-lockfile --backend=copyfile
bun test --isolate ./integrations/tests/seo-spider.test.ts ./integrations/tests/seo-spider-shared.test.ts
```

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Every §2 case green in one run; one commit on the detached HEAD containing only `integrations/seo-spider/shared.ts`; report the commit id, the `check` citation, and the four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
