# Blind notes, slot B: list-mode (#799)

Code read at HEAD cd021adb3d on 2026-11-24. No Screaming Frog VPS call, no `.env` read, no tracked file changed, no other slot's notes opened.

## Q1. How does seo-spider ship list-mode crawls?

### 1. Pick: (a), with three corrections

Port the behaviour as a `pull --list <file>` option with the shared `uploadToRunFolder` helper. Three things change against the consumer's diff.

- C1. It is a re-fit, not a copy. The `shared.ts` part of the diff does not apply at HEAD. Commit c2c86e9cb1 rewrote the block it touches.
- C2. The run records that it is a list run, in `provenance.json`, written by the crawl script on the VPS. One new field, for example `crawl_list` holding the list file's base name or null. The code skips `writeLatestPointer` when that field is set. The consumer's diff decides from the CLI flag instead, so `pull --skip-crawl <list-run-id>` without `--list` moves `latest.json` to the list run.
- C3. A bare `--list` is an error. Without that, it silently runs a full spider crawl and moves `latest.json`.

Reason:

- One home for the fact "this run crawled a list" (signpost 1a). Its producer is the crawl script. Every later decision reads it from the run, not from the flags of whichever command touches the run next.
- One definition of "create the folder, then upload" (signpost 3a). The profile upload already failed live once because the folder did not exist. A second inline copy brings that bug class back.
- The option keeps the consumer's command line, so their usage survives `framework:update --overwrite`.

Cost: about 60 product lines, one provenance field carried into the manifest, and edits to the two existing tests that assert nine provenance fields.

Stocks and loops: the stock is consumer-local edits to framework-owned files. Each one blocks the updater, the consumer delays updates, and drift grows. The balancing path already exists and worked here: the updater named the dirty files and the diff arrived as a seed. This leaf drains one item. A second stock is run folders under `crawls/` with one pointer. C2 ties the pointer rule to each run's own record, so new run kinds cannot move the pointer by accident.

### 2. Rejected

- (a) literally "as written": cannot be done (C1), and it carries the two holes in C2 and C3.
- (b) inline upload code: two copies of the mkdir-then-scp order. The regression note in the existing test names the live failure of 2026-10-13 from the missing folder.
- (c) a separate `seo-spider list` command: a third caller of `executeCrawlAndFetch` with the same arguments, a new registry entry, README section and write-guard decision. Its only gain is that `pull` always moves `latest.json`. C2 gives that guarantee with one field. It also breaks the command the consumer already uses.

### 3. Evidence

| Fact | Tier | Source, date |
|---|---|---|
| The diff's `shared.ts` hunk at `runRemoteCrawl` fails. README, `pull.ts` and the test hunks apply. | better-than-training (inspected) | `git apply --check` of the INTAKE diff at HEAD, 2026-11-24 |
| `runRemoteCrawl` now returns `{ stagedDir, provenance }` and takes `scratchParent` | better-than-training | `integrations/seo-spider/shared.ts` `runRemoteCrawl`; `git log` c2c86e9cb1, 2026-11-24 |
| `writeLatestPointer` runs after both branches, so a `--skip-crawl` run moves `latest.json` | better-than-training | `shared.ts` `executeCrawlAndFetch`, lines after the `stageSkippedRun` branch, 2026-11-24 |
| A flag with no value becomes `true` | better-than-training | `integrations/_runner.ts`, the argument loop, 2026-11-24 |
| `pull.ts` already refuses a bare `--skip-crawl` | better-than-training | `integrations/seo-spider/commands/pull.ts`, 2026-11-24 |
| Provenance has nine fields, no mode field. `stageSkippedRun` compares every parsed key with the local copy. | better-than-training | `shared.ts` `RunProvenance`, `buildCrawlRunScript`, `stageSkippedRun`, 2026-11-24 |
| One mkdir-then-`scpUpload` site exists today, for the approved profile | better-than-training | `shared.ts` `executeCrawlAndFetch` (Explore lookup, lines spot-checked), 2026-11-24 |
| No reader picks the newest run by listing `crawls/`. Readers use `latest.json` or an explicit run id. | better-than-training, lookup not fully spot-checked | `shared.ts` `loadLatestManifest`, `commands/project.ts`, `integrations/pagespeed/shared.ts` `runDirFor`, `build-redirect-inventory.ts`, 2026-11-24 |
| `--crawl-list "list file"`: "Start crawling the specified URLs in list mode." | better-than-training (primary doc) | https://www.screamingfrog.co.uk/seo-spider/user-guide/general/ section "Command Line Options", read 2026-11-24 |
| The same page states no accepted file types for `--crawl-list`, and nothing on using it with `--config` | better-than-training (absence on the primary page) | same URL, 2026-11-24 |
| The consumer ran three list runs on 2026-11-03 | operator-reported in the seed, unverified | INTAKE.md `## Source: Tamdoma/tamdoma-framework#799` |
| How a saved `--config` profile affects crawl depth in list mode | model-knowledge only | The user-guide CLI section says nothing. I did not fetch the list-mode tutorial page. |

### 4. Pitfalls

- P1. `--skip-crawl` of a list run moves `latest.json`, and the next audit reads a partial crawl with no error. Removed by C2 and proof T2.
- P2. Bare `--list` runs a full crawl. Removed by C3 and proof T3.
- P3. A reused old run has no `crawl_list` field, and the equality check in `stageSkippedRun` could fail on it. Removed by a part of the option: `parseRunProvenance` reads an absent field as null on both sides. Done-criterion: the existing `--skip-crawl` behaviour holds for a run recorded before the change.
- P4. A list run handed to a reader by explicit run id looks like a full crawl. Removed in part: the manifest carries the field. No reader changes now. Record it in the leaf.
- P5. Screaming Frog's behaviour with `--crawl-list` plus a saved profile is not observed at charting. Removed by a named operator step: on the first list run after the release, compare the manifest's `url_count` with the number of lines in the list file.
- P6. The consumer stays dirty after the release, because their local text differs from the shipped text. Removed by a named operator step: one `framework:update --overwrite` in that consumer. The leaf's close note says so.

### 5. Missing questions and options

- The fork does not ask where the run's mode is recorded. That is C2.
- Missed option: record the mode in provenance and derive the pointer rule from it.
- `build-redirect-inventory.ts` already has an unrelated `--url-list` argument. One README sentence should keep the two apart.

## Q2. What proves it without a VPS call?

### 1. Pick: three cases at the `pull` boundary through the existing runtime seam, plus one existing test for the helper

`setSeoSpiderRuntimeForTests` already stubs `sshExec` and `scpUpload` in process. No new seam is needed.

- T1. `pull --url <site> --list <file>` with a `latest.json` already on disk: one upload to `<run>/list`, the folder created before the crawl script, the crawl script holds `--crawl-list '<run>\list\<name>'` and no `--crawl '<url>'`, the provenance script writes the list field, and `latest.json` is unchanged.
- T2. `pull --skip-crawl <run-id>` of a run whose provenance has the list field leaves `latest.json` unchanged. This case fails on the consumer's diff.
- T3. Refusals make no ssh call: `--list` with `--skip-crawl`, a missing file, a bare `--list`. One table.
- The helper refactor is proven by the existing approved-profile upload test staying green. No new test.

Cost: three cases, and edits to the two nine-field assertions.

### 2. Rejected

- The consumer's command-builder test. T1 asserts the same command text at the boundary, so the builder test would be redundant (signpost 5a).
- A live list crawl at charting. Signpost 7a and the brief forbid it.
- A recorded list-run fixture. None exists. Neither consumer repository is on this machine (searched `/home/ivan/Work` to depth 4 on 2026-11-24).

### 3. Evidence

| Fact | Tier | Source, date |
|---|---|---|
| The seam and its use in the approved-profile test | better-than-training | `shared.ts` `setSeoSpiderRuntimeForTests`, `getRuntime`; `integrations/tests/seo-spider.test.ts` test "pull --config <approved> uploads the committed profile bytes into the run profile folder", 2026-11-24 |
| A plain pull is asserted to make exactly one ssh call and stubs no upload | better-than-training, lookup not spot-checked | `integrations/tests/seo-spider.test.ts` test "pull crawls into an integration-named run folder and downloads exactly that run", 2026-11-24 |
| Nine-field assertions exist in both test files | better-than-training, lookup not spot-checked | `integrations/tests/seo-spider-shared.test.ts`, `integrations/tests/seo-spider.test.ts`, 2026-11-24 |

### 4. Pitfalls

- P7. The tests prove the command sent, not what Screaming Frog does with it. Removed by recording it as Fog in the leaf with P5's operator step. No test can remove it under 7a.
- P8. T1 could pass while a plain pull starts uploading. Removed by the existing plain-pull test, which allows one ssh call and has no upload stub.

### 5. Missing questions

- none
