# Heavy and flaky tests, renderers and emdash

## Question

1. Tests that fail first and pass on rerun (browser, local server, site build). (a, rec) each named rescued test gets one cause fix, or leaves verify under the cut rule when a kept end-to-end test already proves its outcome; the survivors that start a browser, server or build run in one group one at a time; the rerun stays during the cuts and the chart is judged by the rescued share falling. (b) quarantine: rescued tests move to a lane that does not block merge. (c) only run the browser, server and build tests one at a time.
2. emdash. (a, rec) out of default merge verify now, run by merge verify only when its own folders change; keep, freeze or delete waits on N1. (b) one fast emdash smoke stays in default verify.
3. Frozen renderer versions (out of default verify per split 3a). (a, rec) a small unlock first (`verify-aliases` allows "file stays, out of verify"), then merge verify runs the version sweep only when `renderers/` or the Bun version changes; the newest version stays in the satellite end-to-end test. (b) a manual command only.

### Carries

Signposts Taken and corrections (forks/signposts.md): 3a proofs are records, not new permanent tests; 4a with the deterministic-code rule and the eleventh-message correction (few fast headless end-to-end tests, deterministic tests only for objective things, kept to a minimum); 8a carries. Split 3a: renderer versions out of verify, renderers and pins stay. Twelfth message: digital twins "only when needed so tokens aren't wasted for non-important things". Map: slots/map-merged.md with "After rebuttals".

## Findings

- map-merged F3, F6 and After rebuttals R1, R3, R4, R10.
- Today (A, `issues/verify-runs.jsonl`, checked 2026-12-04): merge first-run red 61 of 139 (11-23..11-27), 16 of 45 (11-28..11-30), 44 of 63 since 12-01 with 27 rescued by rerun. The problem is present and worse.
- Most frequent first-run failures since 12-01 (first-run count, rescued): served-route sitemap offer 7/5; capture settle bound 7/7; always-slash static build 4/3; spine four stages 2/2; noindex storefront sitemap 2/2; documented convert routes 2/2. All start a local server, a browser or a site build. emdash names appear in 4 first-run failures since 12-01; renderer names in 1.
- `test:renderer-expectations` runs inside `framework:verify:rest-d` (package.json:241), one after another with `test:emdash-fleet` and others; emdash suites also sit in `rest-a` (package.json:200).
- Research (2026-12-04, search agent; thin, no measured before-and-after in window): Cypress team (Lyle Smart, dev.to, "Aug 6", year inferred): an agent triages tests flaking in 3+ of the last 50 runs, fixes the test only when a spec change truly stabilizes it, else files a ticket: "It is not there to make tests pass." GitLab flake report 623095 (data May 24 to Aug 24, 2026): 620 pass-on-retry flakes in one spec, "They don't fail a pipeline and so they can go under the radar". ROCm/rocm-cli PR #157 (Aug 11, 2026): heavy suite to the merge queue, canaries on PR; reviewer: "a failing serve reports green and blocks nothing". rickylabs/netscript #1152 (Aug 3, 2026): path gating for agent PRs; "It NEVER skips because it failed to classify." CloudBees quarantine (vendor, Aug 20, 2026): auto-quarantine opt-in, off by default. Before the window, noted only: Rocky Warren, Clipboard (Apr 2026): 174 to 87 end-to-end tests, flake per PR 100% to under 15%, retries are "fixes that hide problems"; debbie.codes (Apr 2026): serial mode turned 4 real failures into 57.
- N1 (keep, freeze or delete marks) is still pending (forks/signposts.md `## Needs`).
- 2026-12-05 (akrogon lean-review L7, slots/akrogon-review-merged.md): `launchTestBrowser` starts one Chromium per call from 21 files in six areas; test-cost browser-cost Taken (2026-10-13) already sets one browser per lane or file with a fresh context per case. No cross-process pool; the leaf owning the serial group measures launch seconds after 1a and 4a land.

## Taken

- 2026-12-04, operator: "1a | 2 - check them as well, we need a detailed test and removal of all the crap that's redundant | 3a |"
  - 1a: each rescued test once: deleted under the cut rule when a kept end-to-end test already proves its outcome, else one cause fix; surviving browser, server and build tests run in one group one at a time; the rerun stays during the cuts; success is the rescued share falling. Reason: retries hide failures (GitLab 623095, Rocky Warren), and quarantine lets them pile up. Foreclosed: 1b (quarantine lane), 1c (serial only).
  - 2: A's reading: emdash tests are not parked out of verify; they get the same detailed check as 1a, test by test: redundant ones removed, flaky ones fixed at the cause, the rest stay in verify. N1 can still remove emdash as a whole later. Foreclosed: 2a (out of default verify pending N1), 2b (one smoke only).
  - 3a: a small `verify-aliases` unlock first, then merge verify runs the frozen renderer version sweep only when `renderers/` or the Bun version changes, never skipping when it cannot tell what changed; the newest version stays in the satellite end-to-end test. Foreclosed: 3b (manual only).

- 2026-12-04, operator correction after consultant D's review (slots/review-D.md, rebuttals slots/split-rebuttal-B.md, slots/split-rebuttal-D.md): "1a | 2a | 3a"
  - Correction to 3a (D1): the frozen renderer sweep runs when the diff from the merge base touches `renderers/`, the expectation files or anything in the import closure of `record-expectations.ts` (computed by the trigger, no hand list, B6), when the running Bun is missing from a version's `runtimes.json`, or when the base is unset or the diff fails. Reason: commit 1aceeb0dc7 (2026-11-04) restored 1.12.x coverage touching only `record-expectations.ts` and two expectation files; the earlier rule would have skipped it.
  - Correction to 1a (T1): success is read from first-run red, final red and red rescued by rerun over the same merge population and windows as `issues/chart/lean-scoreboard/baseline/fix-loop.md`, as a door step after the epic lands, reported unmeasured until a comparable window exists. Reason: a rescue turning into a steady failure lowers the rescued share without fixing anything.
