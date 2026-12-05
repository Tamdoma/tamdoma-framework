# Last forks B: fixtures and wiring

Slot B, 2026-12-04. I did not read `last-C.md`. Numbers marked (script) are from scripts I ran today over `git ls-files -s`, `package.json` and `issues/verify-runs.jsonl`.

## Fixtures

### What I measured (script)

- M1 · 14,343 tracked files sit in fixture folders (`fixtures`, `golden`, `testdata`, `__snapshots__`, `recordings`): 320.7 MB. My map said 257 MB because it missed `recordings` folders.
- M2 · By type: `.jsonl` transcripts 134.7 MB in 237 files, `.json` 84.2 MB, `.png` 48.9 MB in 1,145 files, `.csv` 22.1 MB.
- M3 · By folder: `ia-spine` 69.5 MB, `unit-outcome` 67.8 MB, `client-voice-spine` 48.8 MB, `integrations/tests/fixtures/dataforseo` 15.5 MB, `backlink-audit-spine` 11.0 MB.
- M4 · Identical copies: 5,918 files repeat another file's bytes, 56.6 MB. In `unit-outcome`, 940 PNGs are 358 distinct images (19.1 MB of 47.4 MB). Each case stores them under both `recording/files` and `case/sites`.
- M5 · Eight files are over 4 MB and hold 62.3 MB: five DataForSEO `keyword-ideas-*.json` answers in `ia-spine` (up to 12.4 MB), `dataforseo/locations-us.json` (9.9 MB), `dataforseo/keyword-ideas-live.json` (5.5 MB), and `sitemap/social-oversize/dist/og-image.jpg` (9.9 MB).
- M6 · 32 files are between 1 and 4 MB (58.5 MB). 26 are transcripts. The largest transcripts are 3.78 MB (`ia-spine`) and 3.77 MB (`unit-outcome`).
- M7 · 85 test files in `.claude/hooks/tests` name a `.jsonl` file, and 47 test files name `unit-outcome`. So "no test reads it" cannot be settled by grep. The mount is `noatime` and `strace` is not installed, so I could not settle it by a run either.
- M8 · Seven test files use `skip` or `todo`, including `client-voice-spine.test.ts` and `gate-receipts-live-replay.test.ts`.
- M9 · Tests and fixtures ship to consumers. `RELEASE_DROPS` removes only `issues`, the release workflow, `framework-history` and `.claude/scoreboard` (`admin-factory-update/scripts/release-build.ts:16`).

### Options

- F-a (recommended) · Trim inside the leaves that already own each folder. No fixtures leaf.
  - Each spine-trim leaf from kept-set trims its own `fixtures/<spine>` with its test.
  - Orphan fixtures leave with their tests in the cut-rule leaves (taken).
  - The integrations area leaf trims `dataforseo` (15.5 MB).
  - `unit-outcome` loses only what a deletion run shows no replay test needs. Its layout stays until lean-walk-control.
  - Cost: no extra leaf. Each spine leaf grows by the deletion runs, minutes each.
- F-b · One fixtures leaf after the cuts. Cheaper to brief. It conflicts with every spine leaf, and one seat must learn seven spines.
- F-c · Delete orphans only, leave spine fixtures until lean-walk-control. Lowest risk. About 187 MB of transcripts and large answers keep shipping to consumers (M2, M9).

### How a trim is proven safe

1. A script lists the tests that name the folder.
2. The worker deletes one candidate group (all PNGs, one transcript set, one copy of a pair) in a scratch worktree and runs those tests. Green means the group goes.
3. The count of passing tests and `expect()` calls that `bun test` prints must match before and after, unless the ledger names a dropped case. This catches a test that passes because it now loops over nothing (`learnings/LESSONS.md:48`).
4. The spine's planted-defect runs from kept-set ("shown to fail on a deliberately broken copy") are repeated on the trimmed fixture.
5. For a trimmed service answer, the script that consumes it must write the same output file from the trimmed answer as from the full one. One comparison, kept as a record.

Steps 2, 3 and 5 are objective. Which group to try is judgment.

### The single-file size limit

Recommendation: 4 MB now, 1 MB when lean-walk-control lands.

- At 4 MB the check fails only the eight files in M5. All eight are trim targets. Seven are untrimmed service answers. The eighth proves the 8 MB image rule (`verify-sitemap.js:136`, `SOCIAL_MAX_BYTES`), and the test can write that file at run time.
- 4 MB clears the largest kept replay transcripts (3.78 MB, M6) with no allow-list.
- At 1 MB today, 40 files fail (120.7 MB), 26 of them transcripts the walk-control replays may still need. That needs an allow-list, and an allow-list is a second thing to maintain.
- The check counts tracked files in fixture folders outside `issues/`. It is a yes or no fact, so it fits 4a. It lands in the last leaf, after the trims, or it is red on arrival.

I drop my map's total target of 30 MB. The operator wants no caps on numbers, and A's R5 showed the total depends on `unit-outcome`. Report the measured total after each leaf.

### Keeping a recording reproducible

- R-1 · Stamp each recording once: model id, date, commit, capture command. `standing-design.md` line 16 already asks for "source, revision or date and the capture command".
- R-2 · Re-record only in a leaf that changes what the model stage is given. Verify never re-records. A new model alone does not force it, because a replay tests our scripts, not the model. The step-bench measures the model, and its output can become the new recording.
- R-3 · A stale replay fails by itself: the consuming script cannot read the recording. Add no freshness hash over prompts. Mastra cut 52 hash-matched recordings to 2 because "Any change to the request shape broke the hash" (`seed-B.md` N7).
- R-4 · Never skip. The seven files in M8 are checked in their area leaves: a skip on a missing recording becomes a failure.
- R-5 · No permanent "unplayed recording" check. Pydantic AI needed one ("a test that stops sending a recorded request still passes", `seed-B.md` N8). Here the deletion run finds the same thing once.

### What stays

Walk-control replay tests keep passing until lean-walk-control. In `ia-spine` and `client-voice-spine` the `scripts/` folders and every small input file stay (yaml, md, ts and json under 100 KB total about 13 MB), because the step-bench capture scripts read case inputs there. Only answers and transcripts are candidates.

### What it could break or invite

- B-1 · A vacuous pass after a trim. Guard: step 3.
- B-2 · The step-bench breaks when an answer it replays is trimmed. Guard: step 5, plus one bench dry run in the leaf that trims `ia-spine`.
- B-3 · Dedupe by restructuring `unit-outcome` is rework that lean-walk-control throws away. Do not restructure. Delete only.
- B-4 · A size check invites splitting one big file into many. The cut-rule ledger and the reported total show it.

### Hold or change

I hold: one recorded case per spine, trim answers to what the script reads, assert facts. I change: no total target, no seeded-fake replacement in this chart (kept-set 2a took "no new twin"), and no separate fixtures leaf.

## Wiring

### What I measured (script)

- W1 · 236 package scripts, 189 named `test*`, 202 reachable from `framework:verify`.
- W2 · The reachable scripts hold 208 commands. Only 82 are `bun test` (41 list files, 30 name a folder). The other 126 are custom runners: 53 `bun <script>.ts`, 37 `--self-test`, 19 `node` or Playwright, 3 Python, plus lint and typecheck.
- W3 · `verify-aliases.test.ts` is 1,260 lines and about 40 cases of three kinds: pins of script and lane names, a detector for test files no step runs or two steps run, and behavior tests of the staged runner (a red cheap stage stops the run, failing steps are named).
- W4 · 89 of 4,553 commits in 30 days touched `package.json`.
- W5 · Names used outside `package.json`: `framework:verify` 27 times in docs, `hooks:typecheck` 8, `hooks:selftest` 8, `hooks:verify` 2, `framework:verify:cheap` and `:core` 2 each. `release-build.ts:72-74` rewrites `framework:verify:cheap` by splitting it on spaces and dropping the `test:stop-census` token.
- W6 · `rerun-named-failures.ts` walks the `framework:verify` script graph to find the `bun test` script that holds a failing title.
- W7 · No frozen renderer file imports from two or more folders up (grep over the 869 files under `renderers/`), so each version is self-contained.

### A gap in the cut rule

The cut-rule table lists `*.test.ts` files. The 126 custom-runner commands (W2) are not in it. They are 61% of what verify runs. Each area leaf should judge its own runners with the same reason codes, or they survive unexamined.

### Options

- W-a (recommended) · Unlock first, collapse last, keep survivors as they are.
  1. Unlock leaf, first and small. Delete the name and lane pins from `verify-aliases.test.ts`. The no-step-runs-it detector gets a short on-demand list. This frees the renderer sweep (flaky 3a).
  2. The cut leaves run. Each removes its own script lines.
  3. Collapse leaf, last and alone. `framework:verify:cheap` holds the objective checks. `framework:verify` runs cheap, then `bun test --isolate` over the folder roots, then the serial group, then the surviving custom runners as one explicit list, then the renderer sweep when triggered.
  - Cost: two small leaves. About 140M tokens at the 70M median per leaf (`cut-B.md`).
- W-b · No collapse. Delete dead script lines only. One leaf less. The 189 names and three wiring edits a day (W4) stay, and `verify-aliases.test.ts` stays large.
- W-c · Collapse first. Every cut leaf then conflicts with it, and 950 files are rewired twice.

### The parts

- `verify-aliases.test.ts`: delete it in the collapse leaf and replace it with two small things. I change here, toward C. My "deleted, not replaced" assumed one glob per root. With roots, a serial list and an on-demand list, a file can fall between three places.
  - One objective check in cheap: every tracked `*.test.ts` is under exactly one of root, serial list or on-demand list, and each root ran more than zero tests.
  - The three staged-runner behavior cases stay as a short test of `run-verify-stages.ts`, because that runner gates every merge.
- Custom runners: do not convert survivors to `bun test`. They work, and converting them is rework ("you don't have to refix what's already been actually fixed"). They stay as one explicit list in one script. The audit decides which survive.
- Serial group (flaky 1a): one script lists the surviving browser, server and build tests and runs them with `--parallel=1`. The roots skip them with `--path-ignore-patterns`, which the repo already uses (`verify-aliases.test.ts`, case "hooks:selftest leaves the spine file to its cheap alias"). No file moves or renames.
- Renderer sweep: a script runs it when `git diff --name-only "$AKROGON_BASE"...HEAD` touches `renderers/`, the sweep's own files or the Bun version. It also runs when the base is unset or the diff fails. W7 supports the path trigger. Akrogon sets `AKROGON_BASE` for check runs (akrogon `src/run-check.ts:389`).
- Emdash stays in verify: its folder sits under the skills root, and its Playwright spec joins the serial group.
- `issues/config.yaml` keeps all four keys unchanged: `checks.cheap`, `merge_checks.verify`, `rerun.verify`, `merge_covers: [cheap]`. Leaves keep running cheap. I drop "the leaf runs the full command" for now. Ask again when the recorded verify time is known.
- Names kept: `framework:verify`, `framework:verify:cheap`, `framework:rerun`, `hooks:typecheck`, `hooks:selftest`, `hooks:verify` (W5). `framework:verify:core`, the lanes and the 189 `test*` names can go. Two files change in the collapse leaf with it: `release-build.ts` (W5) and `rerun-named-failures.ts` (W6).
- Order: unlock, spine trims, class leaf, area leaves, collapse with the size check and the no-`run-*-proof.ts` check.

### What it could break or invite

- B-5 · A consumer release breaks if `framework:verify:cheap` stops being a space-separated list that holds `test:stop-census` (W5). Change `release-build.ts` in the same leaf.
- B-6 · The rerun stops finding files (W6). A rescued share that falls to zero right after the collapse is the sign.
- B-7 · A folder root picks up helper files named `*.test.ts` under fixture folders. Check the root's file count against the table before and after.
- B-8 · The explicit runner list regrows as a place to add one more script. Akrogon #187's "added file needs a reason" should cover it.
- B-9 · The renderer trigger misses a change outside `renderers/` that alters output. W7 says none exists today. The newest version stays in the satellite end-to-end test (flaky 3a).
- B-10 · One `bun test` over a root changes isolation and worker count against today's 82 commands. Flakes can move. Judge by the rescued share, as flaky 1a says.

### Objective checks and judgment

Objective: the membership check, zero-tests per root, the path trigger with its fail-closed branch, the names in `issues/config.yaml`. Judgment: which custom runners survive, and which tests belong in the serial group.

## Research

I ran no new searches for this brief. The seed research (81 web searches by my agents, `seed-B.md`) covered recordings and found nothing in the window on test wiring layout. The only practitioner size rule found is cdowin's: "The `test-budget` check fails a repo over its byte limit (default 5,000,000)" for generated test data (`AGENTS-AND-MODELS.md`, checked). That is a whole-repo limit, which the operator's no-cap rule excludes, so it does not change the single-file answer.
