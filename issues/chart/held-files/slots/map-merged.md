# Merged map: held-files

Maps: slots/map-{A,B,C,D,E}.md, HEAD 38d6fe113 (B, E also read 513133c1e; print points unchanged), 2026-11-18.

## Reproduction

- #698 live at head (A,B,C,D,E). `--save-crawl` at `integrations/seo-spider/shared.ts:594`; both download paths copy the whole remote `crawl/` to `raw/`: fresh pull `shared.ts:836-842` and reuse/`--skip-crawl` `shared.ts:876-906` (B,C,D,E). `collectManifestFiles` lists the project as `type: report` (A,B,C,E). Scratch pulls through the fake runtime wrote a 165 MiB sparse project into `raw/` and the manifest (B, C).
- New since the report (C): after #680 (`e3d37254c`) a clean or rechecked crawl completion freezes and commits; `git add` of a 160 MB blob took 1.4 s, under the 2 s `GIT_TIMEOUT_MS` (`git-ops.ts:138`), so the unpushable file now lands in HEAD; a bare `advance-phase.ts --from` close still yields `outputs never frozen`. (D measured 1.5 s for the same add.)
- Hold shape reproduced (C, D): unfrozen record at close holds the site root plus each changed path; after a manual commit of the rest, root and project-file lines remain; ignoring the file keeps its line; deleting it shows it once missing, then gone.
- #699 live at head (A,B,C,D,E). Scratch: 363 holds gave 364 lines, 42,792 B (B); 318 holds, 100,429 B (D); checkpoint "A" emitted 364 lines, 109,252 B (C); reader 363 lines (E).
- Doctor Lanna checkout is an April snapshot with no `seo/` tree and no hook state (A,B,C,D,E); the report's own record cannot be re-read.

## Mechanisms

- M1 producer: the pull brings back a project file nothing reads (A,B,C,D,E). Readers are CSV exports and the manifest (B,C,E list them); fixture INDEX says "not an ingest input". Listing it in the manifest also makes ingest emit a false `unrecognized-export` row (C,E: `spider-findings-ingest.md:72`, recorded remediation-plan).
- M2 hold: the project file keeps its own file entry and the site-root entry alive (A,B,C,D,E). Gitignore does not drain an existing hold (binding L5) (A,C,D,E).
- M3 print: three automatic points and advance-phase stdout join one line per entry (A,B,C,D,E). No code parses `held:` lines; only people and agents read them (B,C,D,E).
- The 318 paused-walk holds are correct holds under the 2026-10-12 rule (B,C,D,E; B "consistent, not verified").
- Separate root mechanisms, one shared stock (A,B,C,D,E).

## Systems

- Held stock: automatic inflow, manual-only outflow (A,C,D,E). Reinforcing hold cascade: a held untracked file is re-held by every later step that edits it (A,C,D). Print cost grows with the stock while drain does not; the flood hides the #580 signal it was built to show (C,D,E).
- Crawl bytes: one project per run, no outflow locally or on the VPS (A,C,D,E). C: about 12 large crawls exhaust the 1.91 GiB VPS free-space gate (`shared.ts:133`), stopping `doctor` for all sites (outside intake).
- Unfrozen-record class (D,E; C outside): a failed or superseded record unfrozen at close adds an unproven root that voids proven sibling files under the same root.

## Fork F1 · project file

- Keep `--save-crawl`, strip the project locally on both download paths before the manifest: (A,E) delete after download; (D) move aside on the VPS before download.
- Drop `--save-crawl` and also strip on both paths (B,C). B: if VPS reopen is wanted, keep remote saving.
- Gitignore: inside the managed block too (C); rejected alone (A,B,D,E).
- Size check: rejected (A,D,E); B offers a pull-owned size refusal only if the chart promises "no file over 100 MB" generally.
- Evidence on the flag: Screaming Frog CLI docs (screamingfrog.co.uk/seo-spider/user-guide/general, read 2026-11-18, A) say only "Save the completed crawl" and do not say exports run without it; dropping the flag or changing the remote script needs a live VPS crawl to prove (A,D).
- Pitfalls: reuse path re-imports old projects (B,C,E); excluding after the manifest leaves the false ingest row (E); interrupted pull leaves the file visible after recursive scp (B); flag test `seo-spider-shared.test.ts:277` pins `--save-crawl` (B,C,D); historical fixture manifests list the project and stay untouched (C,E); existing consumer files: named recovery, delete by hand (A,C,D,E).

## Fork F2 · print shape

- Group by step and reason with a count, plus the reader command; reader keeps the full list (A,D,E). Grouping key (step, skill, reason) with exact path when a group has one path, `<N> paths under <prefix>` otherwise, max 10 groups (C).
- Full list under a byte budget, count-only above (B).
- Rejected by all: current-walk filter (#580), line cap or head slice, print-once state.
- advance-phase stdout: summarized too (C,E); left full (B); D: "four print points" changes form only.
- Pitfalls: tests pin the full list (`held-files.test.ts:540,568`, `checkpoint-skip.test.ts:770`, `step-commit-baseline.test.ts:373`) (B,C,D,E); the summary must come from the pruning read (C,E); groups must not grow without bound (B).

## Leaf split

- Two independent leaves, framework repo, no `blocked-by` (A,B,C). D, E add a third for the unfrozen-record class (D gated on a reproducing fixture); C and B record it outside.

## Differences to settle

1. F1: strip locally vs drop the flag vs move on the VPS.
2. F1: gitignore line in the managed block, yes or no.
3. F2: always grouped vs byte-budget switch; single-path groups print the path or not; group cap.
4. F2: advance-phase stdout summarized or full.
5. Split: third leaf for the unfrozen-record class, or recorded only.
