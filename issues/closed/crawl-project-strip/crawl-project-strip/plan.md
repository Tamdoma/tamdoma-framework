# Plan: crawl-project-strip

Slot A synthesis, 2026-11-18. Brief: `brief.md`; locked design: `design.md` (1a 2a + final-shape K1–K5 + leaf-review correction). Bug source: Tamdoma/tamdoma-framework#698 — a downloaded `crawl.seospider` (155–165 MB) lands in the committed `seo/` tree on every pull; nothing reads it.

No brief/design conflict found. No credentials named (`env_names: []`, `akrogon status` shows no `Missing:` lines). No grants needed: proof is the fake runtime, no live or paid call (readiness.proofs already established the defect on the fake runtime).

## Acceptance criteria (from brief)

1. Fresh pull with `crawl.seospider`, a `*.dbseospider` and a nested `*.seospider` in remote `crawl/` → none of either extension under `seo/`, no project row in `manifest.json` `files`, every other file under `raw/` byte-identical, `provenance.json`/`latest.json` as today. (pre-change: files under `raw/` + `type: report` row for `crawl.seospider`)
2. Reuse pull (`--skip-crawl`) same as 1; provenance-mismatch still refuses with today's error, prior `raw/`/`provenance.json` unchanged incl. any project file already there.
3. Download fails after `crawl/` bytes reach scratch → no project files under `seo/`; reuse: prior `raw/`/`provenance.json` unchanged; fresh: no run folder holding `raw/`; failed move into `raw/` over an existing reuse run → prior `raw/` unchanged; no scratch residue under `.temp/integrations/seo-spider/` in any case, incl. success.
4. Remote `crawl/` without project files → same `raw/` and manifest as today.
5. README "Where Crawl Results Go" states the project file stays on the server and names the move-out recovery for earlier runs.

## Decisions

- **D1 — Scratch root and per-pull private parent.** Both pull paths stage under `scratchRoot = path.join(repoRoot(), '.temp', 'integrations', 'seo-spider')` (the integration's scratch convention from `_runner.ts`; `repoRoot()` in `shared.ts` so scratch and `seo/` resolve under the same root). `executeCrawlAndFetch` creates one private parent per pull via `fsp.mkdtemp(path.join(scratchRoot, 'pull-'))` and passes it down. Leaf name inside it: `<runId>` (fresh) / `.staging-<runId>` (reuse) — required because the fake (`fakeRunDownload`) derives the provenance run id from `basename(localPath)`, and design K2 pins these basenames. `.temp/` is gitignored (`.gitignore:5`) and step-commit blocklisted (`.claude/hooks/infrastructure/step-baseline.ts` `^\.temp\/`), so killed-process residue can be neither committed nor held.
- **D2 — Recursive strip before publish.** One `stripProjectFiles(crawlDir)` walks the staged `crawl/` tree recursively (`fsp.readdir {withFileTypes:true}`, recurse into dirs, `unlink` files whose lowercased name ends with `.seospider` or `.dbseospider` — `.dbseospider` does NOT match `.seospider` suffix, both suffixes explicit per K4). Runs in `publishStagedRun` before the move, on both paths, so staged project bytes can never reach `seo/`. Files only removed; directories kept even if emptied (K5: nested folders such as `page_source/` are kept byte-identical).
- **D3 — Staged layout + provenance.** Fresh path: `runRemoteCrawl` downloads `remote/crawl` into `<parent>/<runId>/` (scp lands `localPath/crawl/`) and `remote/provenance.json` into the same leaf (today's two scp calls, same remote paths); it no longer touches `runDir`. Reuse: `stageSkippedRun` keeps `<parent>/.staging-<runId>/`; provenance comparison still runs inside it against `runDir/provenance.json` before `runDir` is touched; its mismatch branch throws without cleaning (D6's finally owns cleanup). Both paths return `{ stagedDir, provenance }`; provenance parse moves to scratch on the fresh path (read `<runId>/provenance.json`).
- **D4 — Publish: safe move into `raw/` with prior-raw backup under scratch.** `publishStagedRun({runtime, stagedDir, runDir})`: `mkdir(runDir, recursive)` → strip (D2) → if `runDir/raw` exists, `fsp.rename` it into the private parent as `prev-raw-<runId>` → move staged `crawl` to `runDir/raw` via `runtime.rename` (D5) → on that move's error, `fsp.rename` the backup back to `runDir/raw` and rethrow the original error → `fsp.copyFile(stagedDir/provenance.json → runDir/provenance.json)` (keeps today's copy-on-reuse order; on fresh it installs the downloaded copy). The backup lives under the same filesystem as the staging tree it sits beside; EXDEV can only bite at the backup step, where prior `raw/` is still in place — a swap that fails post-backup is guaranteed same-device. `fsp.rename` throws EXDEV/EACCES loudly; the error is propagated (context wrap optional).
- **D5 — `RuntimeHooks.rename` injection point.** New hook `rename: (src: string, dest: string) => Promise<void>` defaulting to `fsp.rename`, used for the staged→`raw` move only (backup/restore stay `fsp`). Answers the design's open question "how criterion 3's failed-move case makes the move fail": the fake runtime hooks only SSH/SCP, and EXDEV cannot be mounted in tests — the hook injects a real `EXDEV` at exactly the move. Same mechanism as the existing `sshExec`/`scpDownload`/`now` hooks.
- **D6 — One cleanup.** `executeCrawlAndFetch` wraps staging+publish+manifest+latest in `try { ... } finally { fsp.rm(scratchParent, {recursive:true, force:true}) }`; the late `if (staged !== null) fsp.rm(staged.stagingDir)` and the mismatch `fsp.rm(stagingDir)` inside `stageSkippedRun` are both removed. One removal site covers success and every thrown error on both paths. (Answers "one finally or shared helper": the finally in `executeCrawlAndFetch` removes the private parent; nothing else removes scratch.)
- **D7 — `classifyFileEntry` loses only `.seospider`.** `.crawl` and `.srp` keep `type: report` (K4). `.dbseospider` was never `report` (suffix mismatch) and needs no classify change. `collectManifestFiles` stays a top-level listing (leaf-review correction).
- **D8 — README.** "Where Crawl Results Go" gains: the Screaming Frog project file (`*.seospider`/`.dbseospider`) stays on the server and is never downloaded into `seo/`; recovery for runs pulled before this change — move an untracked `raw/crawl.seospider` out of the repo; a project file already in an unpushed commit needs a history fix the operator decides (design 2a + A's pick wording).
- **D9 — Open limitation preserved.** A process killed mid-pull can leave scratch under `.temp/integrations/seo-spider/`; ignored + blocklisted, removed by the next successful pull's cleanup or manual delete. Also: `.temp` and `seo/` both sit under `repoRoot()` but a separate mount is not ruled out (leaf-review correction) — D4 refuses that loudly rather than copying.

## Interfaces

- `repoRoot(): string` — existing, `shared.ts`; scratch root built on it.
- `RuntimeHooks` — extended with `rename` (D5); `setSeoSpiderRuntimeForTests` unchanged.
- `runRemoteCrawl(options)` — signature adds `scratchParent: string`, drops `localRunDir`; stages into `<scratchParent>/<runId>/`.
- `stageSkippedRun(options)` — signature drops `localCrawlsRoot`, adds `scratchParent`; returns `{ stagedDir, provenance }` (no `runDir`; publish moves out).
- `publishStagedRun({runtime, stagedDir, runDir})` — new private helper (D2+D4).
- `executeCrawlAndFetch` — creates `scratchParent`, one `try/finally` (D6), calls `publishStagedRun` after `staged`/fresh staging, provenance parse moves to staged path for fresh.
- `pull.ts`/`resolve.ts` — unchanged; `executeCrawlAndFetch` signature unchanged.

## Checklist / waves

### Wave 1 (units share disjoint owned paths, no shared test resource, no dependency)

- **U1** `integrations/seo-spider/shared.ts`: D1–D7 (`executeCrawlAndFetch`, `runRemoteCrawl`, `stageSkippedRun`, `classifyFileEntry`, new `stripProjectFiles` + `publishStagedRun`, `RuntimeHooks.rename`). New files in `raw/` listing and manifest verified by T1/T2. Depends on: nothing (tests already committed by this pass).
- **U2** `integrations/seo-spider/README.md`: D8, section "Where Crawl Results Go" only. Depends on: nothing.

Agent/human docs: `integrations/seo-spider/README.md` changed (criterion 5). `integrations/seo-spider/docs/*` need no change (no pull-output claims there). `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` unchanged — ingest's `unrecognized-export` contract is consumer-side; removing a manifest row needs no doc edit. No other agent or human doc affected.

## Verification map

Proof commands run through `akrogon run-check`; file baseline `bun test --isolate ./integrations/tests/seo-spider.test.ts` (32 pre-existing pass, 5 planned red — `check file-baseline: 1 .../check-file-baseline-*.log`).

| C | Proof | Command | Red on HEAD | Size / rerun |
|---|-------|---------|-------------|--------------|
| 1 | T1 `pull strips downloaded project files and keeps every other remote file` (T1) | `bun test --isolate ./integrations/tests/seo-spider.test.ts -t 'pull strips downloaded project files'` | yes — `check c1-head-red: 1` | seconds; rerun on any `shared.ts` pull-path change |
| 2 happy | T2 `pull --skip-crawl strips downloaded project files...` | same file `-t 'pull --skip-crawl strips downloaded project files'` | yes — `check c2-head-red: 1` | seconds; same trigger |
| 2 refusal | existing `refuses a run whose local provenance differs and changes nothing`, extended (prior `raw/old.seospider`, remote project files never reach `raw/`, scratch empty) | `-t 'refuses a run whose local provenance differs'` | vacuous pass on HEAD (staging was under `crawls/`; design accepts "moves to scratch root or passes") — `check c2-mismatch: 0` | seconds |
| 3 reuse-download-fail | T4 `keeps the prior run untouched and leaves no scratch when the download fails mid-transfer` | `-t 'download fails mid-transfer'` | yes — `check c3-reuse-download-fail: 1` (`.staging-<id>` left under `crawls/`) | seconds |
| 3 fresh-download-fail | T5 `leaves no run folder and no scratch when the provenance download fails after the crawl bytes arrive` | `-t 'leaves no run folder and no scratch'` | yes — `check c3-fresh-download-fail: 1` (project files left under `crawls/<id>/raw/`) | seconds |
| 3 move-fail | T6 `keeps the prior raw when the staged move into raw fails` (injects EXDEV via `runtime.rename`) | `-t 'keeps the prior raw when the staged move'` | yes — `check c3-move-fail: 1` (hook unused → pull succeeds; also untyped key) | seconds |
| 3 success-cleanup | T7 `leaves no scratch when a reuse pull succeeds` | `-t 'leaves no scratch when a reuse pull succeeds'` | vacuous pass on HEAD (HEAD keeps no scratch under `.temp`) — `check c3-success-canonical: 0` | seconds |
| 4 | existing `pull crawls into an integration-named run folder...` + `pull --skip-crawl ... downloads the named run` (no project files in remote; raw/manifest shape pinned today) | `-t 'pull crawls into'` and `-t 'downloads the named run'` | n/a — pass on HEAD, unchanged behavior | seconds |
| 5 | README grep section | `sh -c 's=$(sed -n "/^## Where Crawl Results Go/,/^## Troubleshooting/p" integrations/seo-spider/README.md) && echo "$s" | grep -qi seospider && echo "$s" | grep -qiE "server|VPS" && echo "$s" | grep -qiE "untracked|move|recover"'` | yes — `check c5-readme: 1` (verified: exits 1 on HEAD, first grep passes, recovery grep fails) | seconds; rerun on README section edit |

Rerun triggers for all test proofs: a change to `integrations/seo-spider/shared.ts`, `commands/pull.ts`, `commands/resolve.ts`, or the test file; the whole suite is `test:integrations` (`bun test --isolate ./integrations/`) — not a done-criterion requirement, available as regression breadth.

## Condition checks (decisions × done-criterion conditions)

| # | Condition (criterion) | Decision | Case / traced reason | Red demonstration |
|---|-----------------------|----------|----------------------|-------------------|
| E1 | `.crawl`/`.srp` keep `type: report`, only `.seospider` dropped (1) | D7 | T1 `session.crawl`/`legacy.srp` → `report` | temp edit removed `.crawl`/`.srp` alternatives → `expected "report", received "unknown"` — `check t1-report-violation: 1`; reverted |
| E2 | provenance-mismatch leaves prior `raw/` bytes incl. a project file (2) | D3+D6 | mismatch test: `raw/old.seospider` contents survive | temp edit `rm runDir/raw` + publish staged crawl inside the mismatch branch → `ENOENT` on `raw/old.seospider` — `check mismatch-prior-raw-violation: 1`; reverted |
| E3 | remote staged project files never published on refusal (2) | D2/D3 | mismatch test: `raw/crawl.seospider`, `raw/crawl.dbseospider` absent | same temp edit (rename staged→raw on mismatch) — covered by E2's run; reverted |
| E4 | scratch removed on refusal (2, 3) | D6 | mismatch test `.staging*` filter + `scratchResidue()` | temp edit dropped the mismatch `fsp.rm(stagingDir)` → `[".staging-<id>"]` vs `[]` — `check mismatch-cleanup-violation: 1`; reverted |
| E5 | failed move keeps prior `raw/` (3) — the "rm before move" order bug | D4 | T6 prior `raw/prior.csv` + provenance intact | temp edit `rm runDir/raw` then `throw EXDEV` (HEAD's order plus a failed move) → `ENOENT` on `raw/prior.csv` — `check move-order-violation: 1`; reverted |
| E6 | nested non-project folders kept (1) | D2+D4 | T1 `raw/page_source/shot.html` bytes | temp edit `rm raw/page_source` after publish → `ENOENT` — `check t1-evidence-violation2: 1`; reverted |
| E7 | scratch removed on success (3) | D6 | T7 `scratchResidue() === []` | temp edit wrote `.temp/integrations/seo-spider/leftover.marker` → `["leftover.marker"]` vs `[]` — `check success-cleanup-violation: 1`; reverted |
| E8 | `*.seospider`/`*.dbseospider` stripped anywhere in `crawl/` incl. nested (1, 2) | D2 | T1/T2 `findProjectFiles` + `deep.seospider` absence + manifest rows | HEAD red IS this violation (no strip exists): `check c1-head-red: 1`, `check c2-head-red: 1` |
| E9 | fresh failure leaves no run folder holding `raw/` (3) | D1+D3 | T5 `runFoldersHoldingRaw` + `findProjectFiles` | HEAD red IS this violation: `check c3-fresh-download-fail: 1` |
| E10 | download-failure scratch removed (3) | D6 | T4 `.staging*`-under-crawls filter + `scratchResidue()` | HEAD red IS this violation: `check c3-reuse-download-fail: 1` |
| E11 | injected move failure propagates loudly (3, "refuses loudly incl. EXDEV") | D5 | T6 `rejects.toThrow()` + `expect(injected).toBe(true)` | HEAD red IS this gap (hook unwired): `check c3-move-fail: 1` |
| E12 | strip-match suffixes bound to project files only (1, 4) | D2 | T1: `page_titles_all.csv` (not `*.seospider`), `session.crawl`, `legacy.srp` all survive | HEAD red via E8; a wide-suffix variant (`*.spider`, `*seospider*`) still fails T1's listing on kept files — same assert line |
| E13 | provenance compare before `runDir` touched (2, K3) | D3 | mismatch test: `sentinel.txt` + `provenance.json` bytes unchanged | HEAD pass is the pinned invariant; violation form (compare after move) is E2's edit — same run |

Untestable-in-fake traced reasons: a real EXDEV cannot be produced between two tmpfs paths (D9 records it; D5's hook is the named injection the design's open question asked for). A killed-process mid-swap leaves `prev-raw-<runId>` under scratch — `.temp`-ignored, next pull's private parent is disjoint so residue is inert (D9).

## Test commit

`integrations/tests/seo-spider.test.ts` — one commit before product code: helper additions (`RemoteCrawlEntry`, `writeRemoteCrawlEntries`, `fakeRunDownload` `entries` param, `scratchRoot`, `scratchResidue`, `findProjectFiles`, `fsp` import), mismatch-case extension, six new cases (T1–T7). Trailer `Test-Change:` naming added cases and that no existing expectation changed (only additions to the mismatch case, per design's "no-staging assertion moves to the scratch root").

## Evidence log (this pass)

- `check c1-head-red: 1`, `check c2-head-red: 1`, `check c3-reuse-download-fail: 1`, `check c3-fresh-download-fail: 1`, `check c3-move-fail: 1` — planned red at base e2592cf56.
- `check c3-success-canonical: 0`, `check c2-mismatch: 0` — vacuous pass noted (design-sanctioned).
- `check t1-report-violation: 1`, `check t1-evidence-violation2: 1`, `check mismatch-prior-raw-violation: 1`, `check mismatch-cleanup-violation: 1`, `check move-order-violation: 1`, `check success-cleanup-violation: 1` — temporary violation edits, all reverted; `git status` shows only the test file modified.
- `check c5-readme: 1` — README proof command red on HEAD (section lacks the statement).
- `check file-baseline: 1` — 32 pass / 5 planned fail; no pre-existing expectation broken.
- Count lines: no launches, no grants, no paid or live operations this pass.
