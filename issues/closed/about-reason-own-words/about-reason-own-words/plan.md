# Plan: about-reason-own-words

Worktree `/home/ivan/.akrogon/worktrees/framework/about-reason-own-words`, base `3e5b444c8`. Run mode: serial-solo (every wave holds one unit, ordered by prerequisite). Slot A implements inline, with no workers.

## Read first

- `brief.md`, `design.md`, `readiness.yaml` (grants[0], proofs) in this leaf folder.
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md` lines 11, 17-20, 26, 34-41.
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-home.md` lines 17-20, 28, 34-40.
- `.claude/skills/write-satellite-content/test/direction-instructions.test.ts` lines 98-104, 140-163 (tests that match these files).
- `.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts` lines 70-80 (reads page-kind-about.md).
- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` line 66 (recorder route and refresh).
- `.claude/workflow/scripts/record-fixture-weave.ts` (unchanged; builds its scratch consumer from committed HEAD).
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts`, `run-sites.ts`, `.claude/skills/dev-render-satellite/test/record-expectations.ts` (`--record <v>`, line 1045).
- Precedents for the refresh: `issues/closed/site-identity/working-title-name/plan.md` D12, U4 and commit `03c8d91a6` (renderSites at pooled 1.11.3, frozen time `2026-05-10T12:00:00.000Z`); `issues/closed/writer-checker-rule-source/satellite-writer-contract/implementation/report.md` criterion 9 and `implementation/proofs/rerender-site2-f5.ts` (the `runFrozenBundle` substitute when `run-sites.ts` halts on `exiftool` or a missing design package).
- `learnings/LESSONS.md`: 2026-11-06 chrome repair rebuilds one field per round (no chrome unit here, so it does not apply); 2026-09-29 new-kind frozen mirror sync (every shipped expectation version may re-record when fixture content moves).
- `docs/reference-index.md` line 10 (fixture spine entry). The repo's `akrogon.yaml` has no `grounding` key. That is a gap, and this index is used in its place.

## Decisions

- **D1 Own-words rule text.** Both files get the same rule as a Duties bullet: the page gives the site's `site_reason` in its own words, whether the reason arrives as the `editorial_identity` field or inside a `direction.section_intents` intent that quotes it, and never copies a sentence of it. The existing identity bullet keeps "Identity statements state only their `editorial_identity` field" and its parenthesis lists only `topic_focus`, `research_method`, `voice`. The about bullet keeps "invent no founding dates or origin claims" and both keep "The page never opens with the site describing itself."
- **D2 Validation lines.** page-kind-about.md line 38 keeps its phrase for the three fields and gains one Validation bullet: the page gives `site_reason` in its own words and copies no sentence of it from the field or a direction intent. page-kind-home.md has no identity Validation line today. It gains the same bullet, because brief criterion 1 asks for both files' Validation lines. Note for review: design names only home's duty line. This is not a conflict, since the line sits inside the owned file and states the same rule.
- **D3 Unchanged surfaces.** about's Inputs line 11 still lists `site_reason` (tests at direction-instructions.test.ts:101 and :158 require the token). The precedence line "`direction` wins over `editorial_identity`" stays. D1 covers the direction source explicitly, so precedence never brings the copy back. No change to `site_reason` values, prep.md, page-kind-contact.md, `buildDirection`, any other page kind, or About titles (design exclusions).
- **D4 Commit order.** U1's two edits are committed before any recorder launch, because the recorder builds its scratch consumer from committed HEAD (grant stop_line).
- **D5 Recorder run.** One invocation of the exact grant command:
  `akrogon run-check --name u2-record-l1 -- bun .claude/workflow/scripts/record-fixture-weave.ts --grant "fixture-weave re-record under the 2026-11-11 operator grant" --units site-1/home,site-1/awards-and-recognition,site-2/home,site-2/licensed-bonded-and-insured,site-3/home,site-3/our-story,site-4/home,site-4/licenses-certifications-and-insurance --max-sessions 16`.
  A second invocation (L2) is allowed only when L1 fails or the reviewing reading finds a page still restating the reason, it stays within the same units and literal, and it is the last one. A third invocation, another unit, model or pin, or a higher limit takes the operator-blocker stop (grant stop_line). The recording is committed right after exit 0 and never hand-patched.
- **D6 Refresh.** After the commit, re-render site-1..site-4 07-build through `renderSites` at each site's recorded renderer `1.11.3` and frozen time `2026-05-10T12:00:00.000Z`, as working-title-name `03c8d91a6` did. Only `07-build/` is copied back and staging is deleted. If `run-sites.ts` halts for an environment cause (`exiftool`, a missing staged design package), the substitute is the satellite-writer-contract `runFrozenBundle` route, kept as a proof script under `implementation/proofs/`. That substitute is recorded under the plan-issue proof-correction rule in `implementation/report.md` (old command, new command, reason, the deliberate-break and byte-equality evidence). No runner is committed to the repo.
- **D7 Expectations.** Run `bun run test:renderer-expectations`. Re-record only the versions it reports moved, each with `bun .claude/skills/dev-render-satellite/test/record-expectations.ts --record <v>`, then rerun until green. All shipped versions may move (lesson 2026-09-29).
- **D8 Commit trailers.** Each fixture commit carries one `Test-Change:` trailer line per changed path (one path per line), naming the criterion it serves, as in `03c8d91a6`.
- **D9 README line.** fixture-network/README.md line 66 states the "last re-record set". It changes to name this leaf's eight units and the same refresh, so the doc stays current.
- **D10 Model-choice reading.** Whether a page gives the reason "in its own words" is the writer model's choice (standing-design model-choice line, design Interpretation). No test, case or script sentence-equality check holds an expected value for it. Before state, for the reviewer only and not a gate: an exact-substring count of each unit's brief `site_reason` in its page at base is site-1/home 0, site-1/awards-and-recognition 1, site-2/home 1, site-2/licensed-bonded-and-insured 0, site-3/home 1, site-3/our-story 1, site-4/home 2, site-4/licenses-certifications-and-insurance 1.

## Interfaces

- Recorder CLI as in D5. It writes `sites/site-N/04-content/{pages,bodies?,briefs,evidence,weave-manifest.json,refusals.json,refusals-explained.md,recording-meta.json}` for named units, keeps every unnamed unit byte-identical, and prints "verify accepted after N gate round(s), M session(s)" on success.
- `renderSites(networkId, siteIds?, { frozen_time_iso, audit_evidence_dir })` via `run-sites.ts --network --sites --frozen-time --audit-evidence-dir`, which rewrites `07-build/build-record.json`.
- `record-expectations.ts [runRoot] --record <v>` rewrites `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/<v>.json`.

## Units and waves

- **W1/U1 Instruction edits.** Owns `page-kind-about.md`, `page-kind-home.md`. Shared test resource: none. Prerequisite: none. Committed alone (D4). `direction-instructions.test.ts` is touched only if its match breaks. With D1 it does not break.
- **W2/U2 Recorder run.** Owns `fixture-network/sites/site-{1..4}/04-content/**` (written only by the recorder). Shared test resource: the paid grant and the committed fixture tree. Prerequisite: U1 committed.
- **W3/U3 Refresh and doc.** Owns `fixture-network/sites/site-{1..4}/07-build/**`, moved `renderer-expectations/*.json`, `fixture-network/README.md` line 66. Shared test resource: the fixture tree. Prerequisite: U2 committed.

Restart boundaries (slow-run leaf): (a) the U1 commit; (b) each recorder invocation, which is all-or-nothing and committed right after exit 0; (c) the 07-build re-render, which is deterministic and rerunnable; (d) each `--record <v>`.

Docs: agent docs `page-kind-about.md` and `page-kind-home.md` (U1); agent and human doc `fixture-network/README.md` (U3). No other doc is affected.

## Grant and count lines

- grants[0]: at most 2 recorder invocations, each reaching a paid session counts whatever its outcome, at most 16 sessions each (`--max-sessions 16`). Expires at merge or 2026-11-30.
- Prior use: 0 invocations. The leaf's earlier artifacts hold no launch, and the charting proofs launched no session (readiness.yaml `proofs`).
- The implementer writes one count line per launch in `implementation/report.md` before the launch (grant entry, bound, count so far, unit) and completes it after (outcome, cycle ID, session IDs, cost, cleanup: scratch root absent, trust keys 0).
- `akrogon status about-reason-own-words` shows no `Missing:` lines. The design names no credential variable. The claude CLI login is the grant's credential and is used in place.

## Criteria, observations and proofs

### C1 Instruction text

- Boundary: the two committed files at U1's commit.
- Before: both Duties bullets list `site_reason` under "state only their `editorial_identity` field". about Validation line 38 says the same. home has no identity Validation line.
- After: D1 and D2 text. `site_reason` appears only in the own-words rule and in about's Inputs line.
- Product failure caught: the writer copying the catalog sentence because the instruction tells it to state the field.
- Proof: the reviewing seat's reading of both files (brief criterion 1). Supporting existing check: `akrogon run-check --name c1-direction-instructions -- bun test --isolate ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts ./.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts`. Baseline green: `check baseline-direction-instructions-2: 0 implementation/check-baseline-direction-instructions-2-1795164172510-1489713.log` (32 pass). Size: seconds. Rerun trigger: any edit to the two files.
- Conditions checked:
  - "carries the rule from either source": D1 names both the field and a quoting direction intent. Traced reason it cannot break: the text is static, and the reading proves it.
  - "in both Duties and Validation lines": D1 and D2 add a bullet to each section of each file. The reading proves it.
  - "no longer tells the writer to state `site_reason`": D1 removes `site_reason` from the parenthesis, and D2 does the same in about's Validation line. The precedence line names fields generically, so it carries no statement duty (D3). The reading proves it.
  - "the phrase stays for the other three fields": D1 keeps the phrase verbatim. `direction-instructions.test.ts:145` matches it on home and fails if it is dropped. Shown red at planning: a temporary edit replaced the home phrase with "express their", and the run failed "home lost the identity-statement bound" (`check c1-phrase-break-red: 1 implementation/check-c1-phrase-break-red-1795164262701-1497692.log`). The edit was reverted and the worktree is clean. On about, the reading proves it.
- No new test: the brief locks C1's proof as a reading, and instruction wording read by a model is not a function a text match can prove. Nothing is committed before product code.
- Note: the first baseline run, `check baseline-direction-instructions: 1 …-1795164165575-1489080.log`, was red with `Cannot find package 'js-yaml'`, because the worktree had no install. The configured `setup` fixed it. This is an environment cause, not a test result.

### C2 Re-recorded units (model choice)

- Boundary: one real `record-fixture-weave.ts` run (D5) at U1's committed head: real `write-satellite-batch` create and repair sessions plus `content-verify` copy-judgment sessions through `claude -p`, then the real finalize and verify cycle.
- Before: 7 of 8 pages carry their `site_reason` sentence verbatim (D10 counts).
- After: the eight units are rewritten by the recorder, and `recording-meta.json` on site-1..site-4 names the grant literal, model, sessions, cost and revision.
- Mechanical proof: the run exits 0 with "verify accepted". Command: D5. Observation: `check u2-record-l1: 0 <log>`, plus `git --no-pager diff --stat HEAD~1 -- .claude/workspaces/seo/satellite-network/test/fixture-network` showing changes only under `sites/site-{1..4}/04-content/` and only for the eight units and their shared manifests and meta. Size: minutes to about one hour. Rerun trigger: a change to the two instruction files, to the write-satellite-batch or write-satellite-content pins, or to the eight units' briefs.
- Model-choice reading: the reason's wording is the writer's choice. Model-facing inputs: each unit's brief (`04-content/briefs/<slug>.json`, `editorial_identity` and `direction.section_intents`), the two page-kind files and the kit quickref. Recording: `04-content/pages/<slug>.md` and `recording-meta.json`. Real replaying consumers: `test:satellite-fixture-network` (`per-site-content-weave` and the verify phases), the 07-build render and the renderer expectations. The reviewing seat reads the eight pages, body and frontmatter, against each brief's `site_reason`. What stays unproven: that the writer paraphrases the reason on any future network. Only these eight recordings are observed. No test holds an expected value for the wording, and this is not new proof machinery.
- Conditions checked:
  - "under the approved grant": D5 uses the exact literal, units and limit, and the count lines record it. The recorder refuses another literal at parse time, as the charting proof showed.
  - "by real sessions": the recorder launches real sessions. Hand-patching is refused by D5 and the stop_line. Traced reason it cannot break: the only writes to `04-content` come from the recorder, and the diff check above shows that.
  - "never start before the edits are committed" (stop_line): D4 orders U1 before U2. Traced reason: the recorder copies committed HEAD into its scratch consumer, so uncommitted edits would be invisible to it. The implementer confirms `git status --porcelain` is empty and that HEAD contains U1 before launching.
  - "only the eight units" (stop_line): the recorder keeps unnamed units byte-identical (existing tests `fixture-weave-recorder.test.ts`, 29 pass in readiness proofs). The diff check above observes it.

### C3 Deterministic refresh

- Boundary: re-render (D6) and expectation re-record (D7) at the U2 commit, then the destination checks at the final head.
- Before: 07-build dists and build records hash over the old 04-content, so the fixture run or expectations fail on the new content.
- After: `build-record.json` keeps `renderer_version` `1.11.3` and `built_at` `2026-05-10T12:00:00.000Z` with recomputed `dist_tree_hash` and `input_hashes`, and the moved expectation files are re-recorded.
- Proof: the destination's `checks`: `cheap` (it includes `test:satellite-fixture-network`). Also run before cheap, to locate a failure: `akrogon run-check --name c3-expectations -- bun run test:renderer-expectations` and `akrogon run-check --name c3-fixture-network -- bun run test:satellite-fixture-network`. Size: minutes. Rerun trigger: any change under `04-content`, `07-build`, or the renderer expectations.
- Product failure caught: a dist or build record that no longer matches its content (stale render or wrong renderer pin).
- Conditions checked:
  - "match the new content": the re-render reads the committed U2 content. Traced reason: `build-record.json` `input_hashes` equal `currentBuildInputHashes` over the committed tree, and the fixture run checks it. A deliberate break (rendering before U2) would leave the content hash mismatched, and the fixture run fails.
  - "through the deterministic refresh the README describes": D6 uses the README's route (recorded renderer, frozen time). Any substitute is recorded under the proof-correction rule.

## Open limitations

- The writer's paraphrase is proven only on these eight recordings (C2).
- A refused or failing paid launch stops the leaf at the grant's stop_line. The instruction edits stay committed.

## Implementation notes (2026-11-20)

- Model-choice reading of C2: "gives its site's reason in its own words rather than restating the field" is the writer model's choice. A records its reading in `implementation/report.md` C2, with the exact-substring counts as information only. No case holds an expected value.
- D6 refined: the refresh keeps each site's committed chrome input (canned or recorded, matched by `input_hashes.chrome`). Without that, the re-render would also change unrelated chrome on site-1 or on site-2..4. The proof-command correction is in `implementation/report.md` C3.
