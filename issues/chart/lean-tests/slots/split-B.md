# Split B: lean-tests leaf tree

Slot B, 2026-12-04. I did not read `split-C.md`. All numbers are from scripts in `slots/split-B-scripts/`, run on main at `a68771f027cb807fdd90e9891556d4f9f59483f2`.

Rerun, from the repo root, with `S=issues/chart/lean-tests/slots/split-B-scripts`:

```
python3 $S/table.py > $S/table.json
python3 $S/history.py $S/table.json > $S/history.json
python3 $S/classes.py $S/table.json > $S/classes.json
python3 $S/areas.py $S/table.json $S/history.json $S/classes.json > $S/areas.json
python3 $S/digest.py $S/classes.json P1
```

Base numbers: 1,000 tracked test files (`*.test.*` and `*.spec.*`, outside `issues/`), 407,062 lines, 12,847 cases. 948 of them are `*.test.ts` (398,604 lines).

## 1. Tree

Owner: one epic, `lean-tests`, with three issues. 22 leaves. No slug exists in `issues/open` (empty) or among the 1,267 leaf folders and 622 top folders of `issues/closed` (checked by exact match).

```
lean-tests (epic)
  test-wiring   verify-pin-unlock -> renderer-sweep-trigger ... verify-root-collapse (last)
  kept-spines   seo-planning-spine-trim, client-voice-spine-trim, backlink-spine-trim,
                site-build-spine-trim, satellite-spine-trim, walk-replay-fixture-trim,
                technical-seo-spine
  test-cuts     scripted-class-cut (alone) -> 11 audit leaves (parallel)
```

No leaf needs a paid or live run, with one possible exception named under `technical-seo-spine`. No leaf adds a permanent test except `technical-seo-spine` (kept-set 1a) and the brake checks in `verify-root-collapse` (regrowth 2a, wiring 3a). Every other proof is a record in the implementation report.

### Issue test-wiring

**`verify-pin-unlock`**
- What: Narrow the cases in `verify-aliases.test.ts` that pin lane names and lane members and that refuse a dropped script whose file stays. Add a short on-demand list the detector reads.
- Owns: `.claude/hooks/tests/verify-aliases.test.ts`. No `package.json` line.
- blocked-by: none.
- Done:
  1. The wiring check accepts a scratch copy where `test:renderer-expectations` is out of `framework:verify:rest-d` and on the on-demand list.
  2. It still names a script that left verify while its file is neither deleted nor listed (deliberate break).
  3. The staged-runner behavior is unchanged: a red cheap stage stops the run and failing steps are named.

**`renderer-sweep-trigger`**
- What: A script decides whether the frozen renderer sweep runs. It runs when the diff from `AKROGON_BASE` touches `.claude/skills/dev-render-satellite/renderers/` or the sweep's own files, when the running Bun version is missing from a version's `runtimes.json`, and whenever the base is unset or the diff fails. I propose it as its own leaf, not part of the collapse: it can merge with its own proof, and it then saves the sweep on about 20 later merges.
- Owns: one new script in `.claude/hooks/scripts/`, the `test:renderer-expectations` line, its token in `framework:verify:rest-d`.
- blocked-by: `verify-pin-unlock`. It consumes the relaxed lane-member pin. Without it the pin fails when the token changes.
- Done:
  1. With a change under `renderers/`, the sweep runs.
  2. With no trigger path changed, it prints one line naming the base and exits 0.
  3. With `AKROGON_BASE` unset or an unknown ref, the sweep runs.
  4. The newest renderer version is still built by the satellite end-to-end run in default verify.

**`verify-root-collapse`** (last, alone)
- What: Rewire what survived. `framework:verify:cheap` holds the objective checks. `framework:verify` runs cheap, `bun test` over a few folder roots, one serial group for browser, server and build tests, the surviving custom runners as one list, and the sweep trigger. A short wiring check replaces `verify-aliases.test.ts`, and the two brake checks join cheap.
- Owns: the `scripts` block of `package.json`, `verify-aliases.test.ts`, `.claude/hooks/scripts/rerun-named-failures.ts`, `.claude/skills/admin-factory-update/scripts/release-build.ts`, docs that name removed scripts.
- blocked-by: every other leaf. It consumes the surviving file set and script lines. Collapsing earlier rewires lines the cuts then delete (wiring 1a).
- Done:
  1. The wiring check in cheap fails on a scratch copy with a test file in no root or list, and on one with a file in two. It passes on the tree.
  2. Every root runs more than zero tests, and no verify command carries `--pass-with-no-tests`.
  3. `framework:verify`, `:cheap`, `:core`, `framework:rerun`, `hooks:typecheck`, `hooks:selftest` and `hooks:verify` still exist, and a release build still writes a consumer `framework:verify:cheap` without the stop-census step.
  4. `framework:rerun` finds and reruns one named failure from a root and one from the serial group (deliberate failures in a scratch copy).
  5. Cheap fails on a planted 600 KB file under a `fixtures/` folder and on a planted `run-x-proof.ts`. It passes on the tree with the listed walk-control transcripts and capture drivers (question Q2).
  6. The report records merge verify wall time before and after, from `issues/verify-runs.jsonl`. No gate.

### Issue kept-spines

All seven share this shape. What: trim the spine to the outcomes named in its design, and trim its fixture folder to what the kept cases read (fixtures 1a, 2a). blocked-by: none. A spine edit and a fixture delete touch no script line.

Shared done-criteria:
- T1 · Each kept outcome still fails on a deliberately broken copy. The red runs are in the report.
- T2 · The runner's per-case output before and after the fixture trim is in the report, and differs only by cases the ledger names with a reason.
- T3 · The fixture folder holds no byte-identical copy and no file a deletion run showed unread, and no file over 512 KB unless listed.
- T4 · Where the folder holds a step-bench capture script, the script and every input file it reads are byte-unchanged. A script lists those paths in the report.
- T5 · Each kept recording carries model, date, commit and capture command. A missing recording fails. Nothing skips.

| Leaf | Test files (lines, cases) | Fixture folder | Notes |
|---|---|---|---|
| `seo-planning-spine-trim` | `ia-spine.test.ts` (7,431, 193) | `fixtures/ia-spine` 69.5 MB, 24 files over 512 KB | `capture-seo-planning.ts` stays |
| `client-voice-spine-trim` | `client-voice-spine.test.ts` (3,487, 129), `-adaptations` (749, 4) | `fixtures/client-voice-spine` 48.8 MB, 39 over | `capture-website.ts` stays. The file uses `skip` today |
| `backlink-spine-trim` | `backlink-audit-spine.test.ts` (1,501, 50) | `fixtures/backlink-audit-spine` 11.0 MB, 5 over | owns line `test:backlink-audit-spine`. 1 rescue event |
| `site-build-spine-trim` | `thin-build`, `composition-spine`, `csp-spine`, `extract-template-family-spine`, `family-membership-spine`, `media-intake-spine`, `schema-spine` (8,191 lines, 203 cases) | `composition-spine` 7.1 MB, `schema-spine` 3.5 MB | owns line `test:thin-build` |
| `satellite-spine-trim` | `satellite-review-spine` (534, 3), `homepage-chain-spine` (262, 9), runner `run-fixture-network.ts` | `workspaces/seo/satellite-network` 7.6 MB | newest renderer stays here (flaky 3a) |
| `walk-replay-fixture-trim` | none edited | `fixtures/unit-outcome` 67.8 MB | deletes only PNGs no test reads and identical copies. Replay tests untouched. T1 does not apply |
| `technical-seo-spine` | one new spine in `.claude/skills/test-audit-technical-seo/test/` | kit fixtures 16.7 MB, 9 over | see below |

`technical-seo-spine`: the folder is already run by `test:technical-page-inventory`, so no script line is added. It builds on recordings that exist: 66 files under `kit/fixtures/recordings` and a recorded crawl with `PROVENANCE.md` under `fixtures/technical-seo-crawl`. Extra criteria: it runs with no network and no model, and its wall time is recorded with no cap. Paid run: only if a stage of `technical-seo-fix` has no recording. I did not check each stage. The standing grant covers one capture. No live crawl is needed.

The emdash spine (`dev-build-emdash/test/spine.test.ts`, 2 rescue events) is handled inside `emdash-test-audit`. The factory-update spine is the custom runner `run-fixtures.ts`. It is protected inside `deploy-test-audit`.

The named kept list is the spine files in this table plus those two. Each audit brief carries it as a binding decision. `verify-root-collapse` writes it as one list.

### Issue test-cuts

**`scripted-class-cut`** (alone, before the audit leaves)
- What: Delete the files on the approved class lists (part 3) and their own script lines. Write one ledger per class.
- Owns: 46 files (part 3), the `test:residue-close-docs` line and its token in `framework:verify:rest-d`.
- blocked-by: none. Limit: I did not run the wiring check against the dropped line. Its case "a dropped base script is excused only when every file it runs is deleted" reads as allowing it. If it trips, this leaf waits for `verify-pin-unlock`.
- Done:
  1. `classes.py` on the leaf head lists no member in P1, P2 or P3 beyond the risk-moved and held files.
  2. The diff holds only the listed deletions and those script lines.
  3. The report holds a ledger per class: the failure it could catch, what still catches it, the accepted gap.
  4. `hooks:typecheck` is green, which shows no file still imports a deleted runner. This is the repo-wide property no smaller check proves.
  5. Each deleted test file has a `Test-Change` line citing the class approval.

**The 11 audit leaves.** What: give every test case in the leaf's list a verdict with a reason code, delete what the verdicts and the guards allow, and judge the leaf's custom runners and fixtures the same way (cut-rule 1a step 2, wiring 2a, fixtures 2a).

blocked-by, all eleven:
- `scripted-class-cut`: it consumes the tree without class files. Both edit the same folders and script lines (cut-rule 1a, "alone").
- `verify-pin-unlock`: it consumes "a script leaves verify, its file stays". Dropping a custom runner's line while the product script stays trips today's pin.
- The spine leaves named in the table in part 2. A verdict "a kept end-to-end test catches it" may name only a spine already trimmed.

Shared done-criteria:
- A1 · Every case on the leaf's list has a recorded verdict: reason code and one line. The worker decides on the file, its history row and the plant output. The record is the implementation report (model-choice form).
- A2 · Every delete claimed as a duplicate or as caught by a kept test has a plant record: the planted defect, the doomed test red, the named catcher red. Every risk-area delete has one.
- A3 · A second agent's objection to each delete is recorded with its answer.
- A4 · Protected files are byte-unchanged: catchers, kept spines, step-bench files, the sweep.
- A5 · Each rescued test on the leaf's list is deleted under A2, or its cause is named and fixed with the test shown red under the forced cause and green after.
- A6 · Each custom runner command on the leaf's lines has a verdict. Fixtures no surviving test reads are gone, shown by a deletion run.

Each leaf reports its yield after its first batch (rescued, then often-changed never-red).

## 2. Area partition

Counts are from `areas.py` on today's main. A leaf in `.claude/hooks/tests` owns a file list, not a folder, because that folder is flat. The lists are in `areas.json` under `members`.

| Leaf | Folders | Files | Lines | Rescued files / events | Catchers | Runner commands | Extra blocked-by |
|---|---|---|---|---|---|---|---|
| `emdash-test-audit` | every path with "emdash": `dev-build-emdash`, `admin-emdash-fleet`, `dev-build-astro/test/emdash-kit`, emdash files in deploy and hooks | 99 | 30,857 | 8 / 20 | 2 | 2 | none |
| `satellite-chain-test-audit` | `.claude/workspaces/seo/satellite-network` | 39 | 8,001 | 8 / 20 | 7 | 2 | `satellite-spine-trim` |
| `satellite-render-test-audit` | `dev-render-satellite`, `design-satellite-homepage`, `test-audit-satellite-network`, site-design and page-measure files in `_shared` | 79 | 35,055 | 0 | 4 | 3 | `satellite-spine-trim` |
| `satellite-plan-test-audit` | `arch-plan-satellite-network`, `arch-discover-providers`, `arch-define-entity`, `arch-differentiate-satellite-anatomy`, `admin-satellite-*` | 57 | 24,452 | 0 | 1 | 7 (shared with content) | `satellite-spine-trim` |
| `satellite-content-test-audit` | `write-satellite-content`, `write-satellite-publish-cadence`, `write-network-link-plan` | 38 | 35,070 | 2 / 2 | 2 | see plan | `satellite-spine-trim` |
| `deploy-test-audit` | `integrations/`, `dev-cf-*`, `dev-lens-connector`, `dev-index-urls`, `admin-factory-update` | 66 | 46,829 | 4 / 20 | 3 | 7 | none |
| `site-build-test-audit` | `dev-build-astro`, `test-verify`, `design-*`, `test-audit-design-impeccable`, `arch-create-analytics-config` | 90 | 16,143 | 0 | 3 | 73 | `site-build-spine-trim` |
| `hook-guard-test-audit` | hooks tests that import hook code outside walk control | 75 | 15,364 | 1 / 1 | 1 | 6 | none |
| `hook-cli-test-audit` | hooks tests that import no source and start a process | 96 | 20,052 | 0 | 10 | 0 | `seo-planning-`, `client-voice-`, `site-build-spine-trim` |
| `hook-lane-test-audit` | hooks tests that import skill or workspace code | 49 | 23,459 | 1 / 2 | 4 | 0 | same three |
| `shared-workflow-test-audit` | `.claude/skills/_shared`, `.claude/workflow`, `.claude/scoreboard`, `test-audit-backlink-portfolio`, `test-audit-technical-seo`, `data-led-pr-campaign`, 22 hooks tests of workflow scripts | 95 | 27,049 | 1 / 1 | 1 | 17 | `backlink-spine-trim`, `technical-seo-spine` |
| Audit total | | 783 | 282,331 | 25 / 66 | 38 | 117 | |
| Spine leaves | | 14 | 22,994 | 1 / 1 | 1 | | |
| Class leaf | | 42 | 4,004 | 0 | 0 | | |
| Waits for N1 | `test-audit-live-site`, `test-audit-journey-strategy` | 8 | 2,808 | 0 | 0 | 3 (pitch) | |
| Waits for lean-walk-control | hooks tests | 153 | 94,925 | 1 / 8 | 5 | | |

Where each item lands:

- **Rescued flaky tests (flaky 1a).** 27 files, 75 events in the log. Three leaves hold 60 of them: emdash (20), deploy (20, with `deploy-core.test.ts` 11 and `redeploy-reconcile.test.ts` 6) and satellite chain (20, with `chain-recorded-audit.test.ts` 9). The lists are in `history.json`. One exception: `unit-verdict-blocks.test.ts` (8 events) falls in the walk-control wait. Give `hook-guard-test-audit` a cause fix for that one file, with no delete verdict.
- **Emdash test by test (flaky 2).** `emdash-test-audit`, 99 files across four folders, owned by name. It also makes the 20 MB test image at run time and judges `test:e2e:emdash-kit` and `test:e2e:emdash-conversion`.
- **Custom runners (wiring 2a).** 117 commands judged in audit leaves, 73 of them in `site-build-test-audit`. That leaf is small in test lines and large in runners. Of the six in `hook-guard-test-audit`, four are scans (`skills:scan`, `sections:scan`, mojibake, context loading) that count as objective checks, one is the `framework:verify` wrapper and one is `test:satellite-network-paths`.
- **Fixture trims (fixtures 2a).** Spine folders in the spine leaves. `integrations/tests/fixtures/dataforseo` (15.5 MB) in `deploy-test-audit`. The 9.9 MB social image in `site-build-test-audit`. Kit fixtures (16.7 MB) in `technical-seo-spine`. Any other folder belongs to the leaf that owns the tests naming it. Today 119 test-data files are over 512 KB (189.7 MB).
- **Formspark runner and checks (kept-set 2a).** `run-formspark-build-wiring-proof.ts` (3,201 lines) and six `check-formspark-*.test.ts` files are run by no script. They are risk-flagged (outside service), so they leave the class and land in `shared-workflow-test-audit`. That leaf also owns `removal-pins.test.ts`, which reads the runner at its line 96 and breaks when it goes. The two unwired Playwright specs under `_shared/subroutines/validation/fixtures/formspark` land there too. `integrations/tests/formspark-forms-provision-subroutine.test.ts` lands in `deploy-test-audit`.
- **Walk-control exclusion (cut-rule 2a).** 153 files, 94,925 lines, 23% of all test lines. My rule: a hooks test that imports hook state, phase actor, step commit, the pretool, posttool and userprompt hooks or the advance and recheck scripts, or names them in text. Imports alone give 133 files. The rule is one regex at the top of `areas.py`. The lean-walk-control chart owns the true list.
- **N1 exclusion (cut-rule 2a).** 8 files and 3 pitch runner lines, on C's reading of which blueprints wait (question Q1).

## 3. Class-leaf approval package

Script `classes.py`, seed `lean-tests-split-B-2026-12-04`. The sample is the 10 members with the lowest SHA-256 of `seed|class|path`, so it does not depend on a library version.

The classes are much smaller than the fork file expected (100 to 145 files). Three classes are empty. The step 1 leaf removes 46 files and 5,820 lines, 1.4% of test lines. The work is in step 2.

| Class | Predicate a script checks | Files | Lines | Risk-flagged, moved to step 2 | Held |
|---|---|---|---|---|---|
| P1 pins | No relative code import, no `require` or `import()` of a variable, no process, server, browser or fetch, only `bun:test` and node built-ins, and a script runs it | 26 | 2,025 | 8 files, 810 lines | 1 (another test reads its text) |
| P2 proof runners | Name matches `run-*-proof.ts`, no package script, no recording stamp and no verified test names it, and every test that imports it is in P3 | 4 of 12 | 1,816 | 0 | 7 with a live dependent, 1 moved with its risk-flagged check test |
| P3 unrun tests | No `bun test` script reaches it, it is not a Playwright spec, and `package.json` does not name it | 16 | 1,979 | 18 files, 4,170 lines | 1, plus 3 live smokes left alone |
| P4 deleted parts | none found | 0 | | | |
| P5 self-tests rerunning a verified `bun test` | none found as a file | 0 | | | |
| P6 double runs | none found | 0 | | | |

- P4: 26 files hold a relative import that resolves nowhere, and all 26 are fixture text the test writes to a temp folder. No predicate separates a deleted part from a temp path. It stays a step 2 reason code.
- P5: the one hit is a single case in `scratch-root-inventory.test.ts` (line 537) that starts `bun test` on a verified file. It goes to step 2.
- P6: no test file sits under two verify scripts, and no script name or command appears twice in the verify closure.
- Risk flag: the path or text names credentials, access, payment, spend, budget, permission, decommission, or an outside service (Cloudflare, Wrangler, DataForSEO, Ahrefs, Formspark, deploy, DNS).

**P2 held runners.** Six of the 12 runners are capture commands of kept recordings or are imported by verified tests: `apply-change`, `docs-identity`, `excluded-worker`, `internal-gate-function`, `residue-triage`, `unit-outcome`. They cannot go in step 1. See question Q2.

**P1 sample, 9 right, 1 right with a note.** The first draw had one wrong label (`path-like-copy.test.ts` loads source through `createRequire`). I closed that hole in the predicate and redrew.

| File | Verdict | Reason |
|---|---|---|
| `test-audit-live-site/test/analysis-instructions.test.ts` | right | checks words in skill instructions |
| `design-create-mockup/test/motion-reference.test.mjs` | right | checks words in one doc |
| `.claude/workflow/scripts/residue-close-docs.test.ts` | right | checks that docs name two commands |
| `design-bootstrap-image-slots/test/scaffold.test.js` | right | reads `SKILL.md` and checks declared fields |
| `.claude/hooks/tests/photo-intake-resolve.test.ts` | right | checks path words in docs |
| `write-satellite-content/test/topic-fact-docs.test.ts` | right | checks rule wording and how often it appears |
| `.claude/hooks/tests/page-plan-flag-docs.test.ts` | right | checks docs and blueprints hold a flag name |
| `.claude/hooks/tests/blueprint-team-record.test.ts` | right, note | its own checker scans blueprints for a required record. The ledger must name the run-time halt `MISSING_BUSINESS_DATA: team` as the catcher |
| `.claude/hooks/tests/verify-fail-blocks.test.ts` | right | checks words and their order in `SKILL.md` |
| `.claude/hooks/tests/thin-docs.test.ts` | right | checks doc wording with regex |

Outside the sample I skimmed four more. `hooks-selftest-hermeticity.test.ts` is a source scan that keeps tests from writing the real `.spec`. I recommend moving it to `hook-guard-test-audit` by hand, which makes P1 25 files. `gate-route-binding-replay.test.ts` and `ingest-recording.test.ts` compare a committed recording with fixed values and run no code, so the label holds.

**P2 sample, all 4 members, 4 right.** `run-analytics-docs-proof.ts`, `run-analytics-preflight-inputs-proof.ts`, `run-log-facts-proof.ts`, `run-lookup-tools-proof.ts`. Each header says it is a live driver for one leaf's done-criterion. No script, test or recording names any of them.

**P3 sample, 10 labels right.** No script runs any of them. The operator should know what they are before approving:

| File | Verdict | Reason |
|---|---|---|
| `_shared/scripts/check-site-design-content.test.ts` | right | real test of a save check, never wired |
| `render-paragraph-coverage/scripts/collect-all.test.ts` | right | tests a fixture runner's failure report, never wired |
| `.claude/workflow/scripts/check-context-acceptance.test.ts` | right | checks a one-off acceptance run |
| `_shared/scripts/pool-smell.test.ts` | right | real test of a live script, never wired |
| `image-slot-coverage/scripts/collect-all.test.ts` | right | same kind as the second row |
| `.claude/workflow/scripts/context-acceptance-font.test.ts` | right | checks a one-off driver |
| `sanctions-register/scripts/collect-all.test.ts` | right | same kind as the second row |
| `_shared/scripts/retirement-retry.test.ts` | right | real test of retry and admission code, never wired |
| `.claude/workflow/scripts/missing-blepsis-replay.test.ts` | right | checks a driver's install message |
| `motion-vocabulary/scripts/collect-all.test.ts` | right | same kind as the second row |

About half are real tests of live code that fell out of the wiring. Deleting them loses no protection that exists today, because nothing runs them. I did not run them, so I do not know if they pass.

## 4. Pre-existing key parts

| Key part | Used by | Free observation, run today | Limit |
|---|---|---|---|
| K1 · Bun fails on zero matching tests | collapse criterion 2 | Bun 1.4.5 in a scratch folder: `bun test ./empty` exit 1, `bun test --path-ignore-patterns='has/**' ./has` exit 1 | `bun test --help` lists `--pass-with-no-tests`, so the criterion bans it |
| K2 · Serial run and ignore flags | collapse, serial group | `bun test --parallel=1 ./has` exit 0, and help lists `--path-ignore-patterns` | not tried on browser tests |
| K3 · Merge base for the sweep trigger | `renderer-sweep-trigger` | akrogon `src/run-check.ts:389` sets `env.AKROGON_BASE` for check runs | I did not see it in a merge verify log. Criterion 3 makes an unset base safe |
| K4 · "Bun version changed" | `renderer-sweep-trigger` | no tracked pin: `package.json` has only `engines.bun >=1.3.4`. `record-expectations.ts` (lines 386, 711) keeps a `runtimes.json` per renderer version | so the trigger compares the running Bun with those lists. A diff cannot show it |
| K5 · The pins the unlock relaxes | `verify-pin-unlock` | case titles at `verify-aliases.test.ts` lines 576, 889, 1165, 1194 | read by title, not run with an edit |
| K6 · Typecheck catches a dangling import | class cut criterion 4 | `tsconfig.hooks.json` includes `.claude/hooks/**` and `.claude/workflow/**` with tests. `tsconfig.skills.json` excludes tests | a dangling import under `.claude/skills/**/test` shows only when that test loads |
| K7 · Release build rewrites cheap | collapse criterion 3 | `release-build.ts` lines 72 to 74 split the string on spaces and drop `test:stop-census` | not run |
| K8 · Rerun reads script strings | collapse criterion 4 | `rerun-named-failures.ts:52` looks for `bun test ` inside script text | not run |
| K9 · Technical-SEO recordings | `technical-seo-spine` | 66 tracked files in `kit/fixtures/recordings`, and a crawl with `PROVENANCE.md` | not checked stage by stage |
| K10 · `Test-Change` gate | every cut leaf | akrogon `src/phase.ts:653` asks a trailer for a modified or deleted test file | one line per file until akrogon #187 lands |
| K11 · Failure history | A4, A5, the sort | `history.py`: 27 rescued files, 44 catcher files, 129 failure names matched no single file | the log is short. History sets order and protection, never a delete |
| K12 · Size check basis | collapse criterion 5 | 17,934 test-data files, 347.7 MB, 119 over 512 KB | `fixtures/unit-outcome` holds 3 transcripts over 512 KB today, not the 5 in fixtures 3a |

## 5. Pitfalls

- R1 · The planner writes a new test per criterion while #187 is unlanded. Removed by: every criterion above is a record, a deliberate break or a rerun of a chart script, and each brief says no test proves an absence.
- R2 · A deleted runner strands a recording that names it as its capture command. Removed by: the P2 dependents rule, and Q2.
- R3 · A class file that another test reads is deleted and that test goes red. Removed by: the held rule in `classes.py`, and `removal-pins.test.ts` placed in the leaf that deletes the Formspark runner.
- R4 · Two audit leaves edit the same hooks test. Removed by: the member lists in `areas.json`. A file is in one leaf.
- R5 · An audit leaf cites a spine case that a spine trim then removes. Removed by: blocked-by on the spine leaf, and T1 run again after the trim.
- R6 · A fixture trim makes a test pass over nothing. Removed by: T2.
- R7 · A folder root silently runs zero tests after a later delete. Removed by: collapse criterion 2 and K1.
- R8 · The sweep trigger misses a change. Removed by: fail closed (criterion 3), the Bun check (K4), and the newest version staying in default verify.
- R9 · Main moves between handoff and the class leaf, and the lists go stale. Removed by: class criterion 1 reruns the script on the leaf head, and a new member not on the approved list stays.
- R10 · Agents stop early and return all-keep. Removed by: A3 also covers an all-keep batch, and the yield report after the first batch.
- R11 · Unrun tests get wired back in "to be safe". Removed by: the operator's approval of P3 in part 3, and the on-demand list accepts only the three live smokes.
- R12 · The explicit runner list and the on-demand list regrow. Removed by: akrogon #187 (an added file needs a reason). Until it lands, #188's counts on verify rows show it.
- R13 · The walk-control wait hides 95k lines for weeks. Removed by: a named step in lean-walk-control's handoff to audit what its rebuild leaves.
- R14 · `site-build-test-audit` has 73 runner verdicts and may stall. Removed by: the door may split it by folder (`dev-build-astro` and the rest) without changing any other leaf.

## 6. Questions for the operator

- Q1 · Which blueprints count as waiting for N1? Cut-rule 2a says tests of N1-pending blueprints wait, and N1 covers every blueprint. C read it as live-site-audit, pitch and journey-strategy (8 test files, 3 runner lines). I recommend that reading. Confirm or give the list.
- Q2 · Regrowth 2a puts "no `run-*-proof.ts`" in cheap. Six runners are capture commands of kept recordings or are imported by verified tests, and one of them serves the walk-control replays. I recommend: the check passes a `run-*-proof.ts` only when a tracked recording stamp names it as its capture command, and fails every other one. The other choice is to rename the six, which changes the stamps inside the recordings.
