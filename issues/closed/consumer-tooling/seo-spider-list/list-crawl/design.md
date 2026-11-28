# Design: list-crawl

## Binding decisions, verbatim

### Signposts (forks/signposts.md), heading `## Taken`


A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a, 9a.

Reason: the operator asked for removal over addition, systems first, and no flaky or redundant tests. Each pick removes a copy, a second checker or a growth path. 1a and 3a remove the duplicate truths behind #860, #861 and #835. 4a removes misfiring hook layers. 5a adds the missing outflow to the test stock: tests flow in with every leaf and nothing flows out, so suite time and load-driven reds grow. 6a refuses to stack a fix on a cause another repo just removed. 7a keeps every commitment visible without changing what a run buys. 9a works the constraint every other leaf pays first.

Gives up: per-leaf full-suite feedback, migration of live networks, renewal-off safety by default, and fast handoff of merge-timeout fixes before HEAD is measured.

Drops A would make: none.


### list-mode (forks/list-mode.md), heading `## Taken`

From issues/chart/consumer-tooling/forks/list-mode.md `## Taken` (A's pick under full autopilot, 2026-11-24, not operator words):

Q1: (a), re-fit to HEAD. Binding decisions:
1. The crawl script writes the list fact into `provenance.json` (the list file's base name, or null). `parseRunProvenance` reads it with its own reader: absent or null gives null, a non-empty string gives the string, any other value throws; it still returns only its known fields. The manifest carries the field. `executeCrawlAndFetch` skips `writeLatestPointer` when the run's provenance names a list, on fresh and `--skip-crawl` runs alike.
2. One `uploadToRunFolder` serves the approved-profile and list uploads (create the run subfolder, then upload); the list upload keeps the file's base name and extension.
3. Refused before any local scratch folder or SSH call: `--list` with `--skip-crawl`, a bare or empty `--list`, a list path that is missing, not a file, or empty.
4. README documents `--list` and keeps it apart from `build-redirect-inventory.ts --url-list`.
Reason: one home for "this run crawled a list" at its producer (signpost 1a); one upload definition (3a; the profile upload already failed live once for a missing folder); the consumer's command line is kept, so `--overwrite` loses nothing of the feature.
Rejected: (b) two copies of the mkdir-then-scp order; (c) a third `executeCrawlAndFetch` caller, a new registry entry, and the command-set test pins four commands; the consumer's flag-based pointer rule (hole on `--skip-crawl`); a manifest-only field.

Q2: pull-boundary cases through the existing `setSeoSpiderRuntimeForTests` seam; the existing approved-profile upload test proves the helper; the consumer's builder unit test is not ported (signpost 5a). Rejected: a live VPS crawl (signpost 7a); a recorded list-run fixture (none exists).

### Excluded

Excluded binding decisions: tool-install and root-install decisions belong to the tool-installs leaves.

### Standing design

/home/ivan/.akrogon/releases/1f563e7d7ee7834202bea770f4d4aa66be954670/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: a feature port with one bug fix (the `--skip-crawl` pointer hole). Criteria 1 to 3 are own tests at the `pull` boundary through the existing runtime seam, which already stubs `sshExec` and `scpUpload`; no new seam, no machinery. Criterion 2's first half is red on the consumer's diff and on any flag-based rule. Each new test shows one deliberate break red. The consumer's `buildScreamingFrogCommand` unit test is not ported: criterion 1 asserts the same command text through the real wiring. No live Screaming Frog run: the leaf proves the command it sends, not what Screaming Frog does with it.

## Leaf architecture

- Owned surfaces: `integrations/seo-spider/shared.ts` (`executeCrawlAndFetch`, `runRemoteCrawl`, `buildScreamingFrogCommand`, `buildCrawlRunScript`, `RunProvenance` and `parseRunProvenance`, the manifest writer, new `uploadToRunFolder`), `integrations/seo-spider/commands/pull.ts`, `integrations/seo-spider/README.md`, `integrations/tests/seo-spider.test.ts`, `integrations/tests/seo-spider-shared.test.ts`.
- Interface: `pull --list <file>`; provenance and manifest field holding the list base name or null (the plan names it; `crawl_list` was the working name).
- Consumers of changed state: `stageSkippedRun` compares every parsed provenance key with the local copy, so the new field must read as null on both sides for a run recorded before the change (criterion 2). `writeLatestPointer` runs after both branches today. `commands/resolve.ts` calls `executeCrawlAndFetch` without a list and keeps moving `latest.json`. `loadLatestManifest` callers follow `latest.json`, so they never see a list run; these are the readers the pointer rule protects. Readers that take a run by explicit id (`commands/project.ts`, `integrations/pagespeed/shared.ts` `runDirFor`, `build-redirect-inventory.ts`) are unchanged; a list run handed to one by id is visible as such through the manifest field. `Open for the plan:` whether any reader lists `crawls/` directly (B's lookup found none, not fully spot-checked).
- Arguments: a flag with no value parses as `true` (`integrations/_runner.ts`); `pull.ts` already refuses a bare `--skip-crawl` the same way.
- Exclusions: `framework:update` and its dirty rule (unchanged; the consumer runs `--overwrite` once); any live VPS call; `resolve`.
- Not proven by this leaf: Screaming Frog's handling of `--crawl-list` together with a saved profile, and the current SF version. Charting proof P-list-1 records the consumer's three real list runs of 2026-11-03 (operator-reported) and the user guide line. Named operator step after release, outside the leaf: in the reporting consumer run `framework:update` without the flag, confirm the stop list names only the seo-spider files, then `--overwrite`; on the first list run compare the manifest's `url_count` with the list's line count.
