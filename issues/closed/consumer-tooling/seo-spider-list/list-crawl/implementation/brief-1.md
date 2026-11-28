# Sub-brief 1 — list-crawl U1: shared.ts list-mode core

## 1. Goal

Implement plan decisions D1, D2, D3, D4, D6 (remote wiring) and D7 in `integrations/seo-spider/shared.ts` so `executeCrawlAndFetch` supports a URL list file end to end: upload to `<run>\list`, `--crawl-list` in the Screaming Frog command, `crawl_list` in provenance/manifest, and `latest.json` skipped for list runs.

## 2. Acceptance criteria

- `RunProvenance` and `CrawlManifest` carry `crawl_list: string | null`.
- `parseRunProvenance` reads `crawl_list` with its own reader: absent key or `null` → `null`; non-empty string → trimmed string; any other value (number, object, empty/whitespace string) → throws `Could not parse provenance: missing or invalid crawl_list` (reuse the existing error shape).
- `writeManifest` copies `provenance.crawl_list` into the manifest like the other provenance fields.
- One private helper `uploadToRunFolder({ runtime, sshParams, remoteRunRoot, remoteRunRootScp, remoteSubfolder, localPath })`: `sshExec` one PowerShell `New-Item -ItemType Directory -Force -Path '<remoteRunRoot>\<remoteSubfolder>' | Out-Null` (non-zero exit → throw naming the upload, mirroring today's profile-mkdir message), then `runtime.scpUpload({ ...sshParams, localPath, remotePath: '<remoteRunRootScp>/<remoteSubfolder>' })`.
- `executeCrawlAndFetch` gains `listPath?: string` on `CrawlExecutionOptions`. On the fresh-pull branch: the existing approved-profile inline mkdir+upload is replaced by `uploadToRunFolder(..., remoteSubfolder: 'profile', localPath: approvedLocalPath)`; when `listPath` is set, `uploadToRunFolder(..., remoteSubfolder: 'list', localPath)` runs before `runRemoteCrawl`, so the mkdir sshExec and scpUpload precede the crawl script's sshExec.
- `buildScreamingFrogCommand` gains `listRemotePath?: string`; when set it emits `--crawl-list '<listRemotePath>'` instead of `--crawl '<url>'` (the `--crawl ` flag must not appear); every other part unchanged.
- `buildCrawlRunScript` gains `listFileName?: string`; `$provenance` gains `crawl_list = '<listFileName>'` or `crawl_list = $null` when unset.
- `runRemoteCrawl` gains `listFileName?: string`; computes `listRemotePath = joinRemoteWindowsPath(remoteRunRoot, 'list', listFileName)` and passes it to both builders.
- `executeCrawlAndFetch` calls `writeLatestPointer` only when `stagedRun.provenance.crawl_list === null` — on the fresh and `--skip-crawl` branches alike, decided by the parsed provenance, never by `options.listPath` or `options.skipCrawl`.
- Planned tests (already committed on the leaf, red on base): the two `--list` pull tests in `integrations/tests/seo-spider.test.ts` stay red after your change — `commands/pull.ts` is unit U2, not yours. The tests you must turn green are named in section 7.

## 3. Read-first

- `integrations/seo-spider/shared.ts` — `executeCrawlAndFetch` (~line 1240, approved-profile upload block inside it), `runRemoteCrawl` (~805), `buildScreamingFrogCommand` (~545), `buildCrawlRunScript` (~720), `parseRunProvenance` (~295, `nullableString` helper), `writeManifest` (~700), `writeLatestPointer` (~730), `stageSkippedRun` (~880).
- `integrations/tests/seo-spider-shared.test.ts` — the `parseRunProvenance returns the ten fields` contract (your reader contract is already asserted there).
- `integrations/tests/seo-spider.test.ts` — the committed criterion tests show the expected remote paths and script text; do not edit them.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns: `integrations/seo-spider/shared.ts` only.
- Shared test resource: none.
- Must land first: nothing.
- Consumed by later unit: `CrawlExecutionOptions.listPath` — U2's `pull.ts` passes it.
- Worker worktree created at leaf HEAD `3ec8dfbcc9` (commit = the test-only commit on branch `list-crawl`).

Signatures you introduce (verbatim):

```ts
interface CrawlExecutionOptions { ...; listPath?: string; }

async function uploadToRunFolder(options: {
  runtime: RuntimeHooks;
  sshParams: SshParams;
  remoteRunRoot: string;
  remoteRunRootScp: string;
  remoteSubfolder: string;
  localPath: string;
}): Promise<void>
```

`runRemoteCrawl`'s options object gains `listFileName?: string`; `buildScreamingFrogCommand`'s `BuildCommandOptions` gains `listRemotePath?: string`; `buildCrawlRunScript`'s options gain `listFileName?: string`.

In `executeCrawlAndFetch`, on the fresh branch (`skipRunId === null`): keep the approved-profile decision order (its local checks still happen before scratch creation), then inside the run block issue `uploadToRunFolder` calls — profile upload exactly as today, and when `options.listPath` is set, the list upload; pass `listFileName: options.listPath ? path.basename(options.listPath) : undefined` to `runRemoteCrawl`.

## 5. Do-not, reasons and exceptions

- Do not touch `integrations/seo-spider/commands/pull.ts`, `README.md`, or any test file — pull.ts is U2's owned path, README is U3's, and tests are locked after planning (a planned test red or wrong returns a mismatch to A, never a test edit).
- Do not duplicate the mkdir-then-scp order — that is why `uploadToRunFolder` exists; the design rejects two copies.
- Do not decide the pointer from `options.listPath`/the CLI flag — that is the rejected consumer approach with the `--skip-crawl` hole; the parsed provenance decides.
- Do not move `writeLatestPointer` elsewhere or gate it on `skipCrawl` — the skip must apply to both fresh and reused runs.
- Do not add fields beyond `crawl_list`, new commands, or abstraction layers.
- Never run any `git stash` subcommand — every worktree shares one stash and a pop can lift a sibling worker's edit; to check base behavior use a second worktree of the base. To set work aside: commit as WIP, then before returning `git reset --soft <creation commit 3ec8dfbcc9>` and make the unit's single returned commit.
- Return a mismatch with evidence rather than changing scope or an interface; the exception is a revised brief from A authorizing the change.

Restated: stay inside shared.ts; one upload helper; pointer from provenance; no test edits; no stash; one returned commit; mismatches go back to A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree (tests need deps).
2. `RunProvenance` + `CrawlManifest`: add `crawl_list: string | null` (criterion: manifests carry the field).
3. `parseRunProvenance`: own reader per section 2 (criterion: ten-field contract test green).
4. `writeManifest`: copy the field (criterion: manifest test green).
5. `uploadToRunFolder` helper; replace the approved-profile inline block with it (criterion: existing approved-profile upload test still passes — same sshExec New-Item then scpUpload order and paths).
6. `buildScreamingFrogCommand`/`buildCrawlRunScript`/`runRemoteCrawl` list wiring per sections 2/4.
7. `executeCrawlAndFetch`: `listPath` option, list `uploadToRunFolder` before `runRemoteCrawl`, `listFileName` pass, provenance-gated `writeLatestPointer`.
8. Run section 7 commands; iterate to green.
9. `git add -A && git commit` ONE commit `feat(list-crawl): ...` on detached HEAD.

Advisory size: 1 file, ~120 changed lines, under 25 turns.

## 7. Commands

Keep output through `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/consumer-tooling/seo-spider-list/list-crawl --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

Must be green after your change:

```bash
akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/consumer-tooling/seo-spider-list/list-crawl --name u1-shared -- bun test --isolate integrations/tests/seo-spider-shared.test.ts
akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/consumer-tooling/seo-spider-list/list-crawl --name u1-skip-crawl -- bun test --isolate integrations/tests/seo-spider.test.ts -t 'pull --skip-crawl moves latest.json only when the reused run names no list'
akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/consumer-tooling/seo-spider-list/list-crawl --name u1-existing-pull -- bun test --isolate integrations/tests/seo-spider.test.ts -t 'pull'
```

The `-t 'pull'` run includes the two `--list` tests that stay red until U2 — that is expected; all OTHER tests in it must pass. Never run `akrogon verify`.

## 8. Done-when, evidence and report

All must-pass commands green (with `check <label>` lines cited), exactly one commit on detached HEAD holding the whole diff, worktree clean after commit. Then fill and return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
