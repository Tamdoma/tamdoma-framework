# Leaf review B (lean-tests drafts, main a68771f027, 2026-12-04)

Read: all 22 leaves (brief, design tail, readiness, state), the three binding blocks once each, `partition.py`, forks/split.md. Not read: any other slot's review.

Checked and fine, no item below: every tracked test file (1,000) sits in exactly one leaf list or a wait bucket (156 walk-control, 12 N1), no file in two lists, every listed file is tracked, draft lists equal `partition.json`. Binding blocks are identical inside each issue. `scripted-class-cut` needs no blocker: today's pin excuses a dropped script when every file it runs is deleted (`runsOnlyDeletedFiles`, case "a dropped base script is excused only when every file it runs is deleted"). Bun 1.4.5 is in every renderer `runtimes.json`, so the sweep's skip path is observable.

Evidence commands run from the repo root. `VA` = `.claude/hooks/tests/verify-aliases.test.ts`.

## test-wiring

### verify-pin-unlock

- U1 The list's entry type is undefined. Criterion 1 puts a script name on it (`test:renderer-expectations`), criterion 2 says "its file is ... on the on-demand list". Evidence: `VA` case "framework:verify closure preserves fast steps..." already holds this list as file paths (`allowedOrphans`, one entry). The collapse criterion 1 and wiring 3a also speak of test files. Consequence: the trigger, the audits and the collapse each assume a shape. Fix, replace criterion 1: "On a scratch copy where `test:renderer-expectations` is out of `framework:verify:rest-d` and its runner file `.claude/skills/dev-render-satellite/test/record-expectations.ts` is on the on-demand list, `bun run test:wiring-checks` exits 0. The list holds file paths (a test file or a runner file), never script names."
- U2 The scope "lane names and lane members" misses pins that name one file, one script or a count that an audit may delete. Evidence (`grep -n "^test(" VA`): "wiring checks run under test:wiring-checks..." hard-lists `blueprint-resolution.test.ts` (hook-guard list). "framework:verify attributes the registered Formspark browser spec to lead-trigger" names `lead-trigger/e2e/formspark-wired.spec.ts` (site-build list). "emdash-kit unit and e2e stay in one lane in order" names `test:e2e:emdash-kit`, which the emdash brief tells the worker to judge. "every dev-build-emdash test file..." asserts `files.length > 30` (59 today). "test:meta-content-coverage is a direct core member..." and "audit-satellite-network halves..." name four scripts. Consequence: an audit with a valid delete verdict gets a red `cheap` from a file it may not edit. Fix, replace the design line "Open for the plan: which case titles change ...": "Cases narrowed here, by title: the rest lanes are four sequential core members; the verify lane namespace is exactly the pinned script names; test:meta-content-coverage is a direct core member; audit-satellite-network halves; emdash-kit unit and e2e stay in one lane; every dev-build-emdash test file (drop the `> 30` floor); wiring checks run under test:wiring-checks (drop the hard file list, keep `verify-aliases.test.ts`); framework:verify attributes the registered Formspark browser spec. After the change no case fails because a named test file or script was deleted together with its line." Add criterion 5: "On a scratch copy where `blueprint-resolution.test.ts` is deleted, `bun run test:wiring-checks` exits 0."
- U3 Criteria 1 to 4 name the test and its cases, which shapes.md refuses. Fix: say `bun run test:wiring-checks` exits 0 or exits 1 naming the script. Criterion 3: "A scratch run of `.claude/hooks/scripts/run-verify-stages.ts` with a failing first stage stops before the second stage and names the failing step."

### renderer-sweep-trigger

- R1 Owned omits the on-demand list entry that `verify-pin-unlock` says this leaf adds. Fix, append to Owned: "and the `record-expectations.ts` entry on the on-demand list".
- R2 Criterion 5 rests on no proof in readiness.yaml. Free observation to add: "`run-fixture-network.ts` imports `RENDERER_VERSION` from `dev-render-satellite/scripts/render-sites` (lines 26, 436) and is run by `test:satellite-fixture-network`, a direct member of `framework:verify:cheap`. Limits: not run."

### verify-root-collapse

- C1 Criterion 6 and the standing-design paragraph drop half of the D4 correction ("or that a kept test imports"). Evidence: `for r in $(git ls-files '.claude/**/run-*-proof.ts'); do git grep -l -F "$(basename $r)" -- '*meta.json' '*evidence.json' '*PROVENANCE.md' | wc -l; done`. Stamp-named: excluded-worker 1, internal-gate-function 2, residue-triage 1, unit-outcome 5. Read only by tests, no stamp: `run-apply-change-proof.ts` (2 hooks tests), `run-docs-identity-proof.ts` (1), `run-offer-reservation-proof.ts` (1), `run-formspark-build-wiring-proof.ts` (6). Consequence: `cheap` is red on the tree unless every reading test is deleted first. Fix, replace criterion 6: "`framework:verify:cheap` fails on a planted `run-x-proof.ts` and passes a `run-*-proof.ts` that a tracked recording stamp names as its capture command or that a tracked test imports or reads (cut-rule D4 correction)."
- C2 Criterion 5 cannot pass on the tree. Evidence: `git ls-files -z | xargs -0 stat -c '%s %n' | awk '$1>524288' | grep -E '/(fixtures|recordings|snapshots|tests?)/' | grep -v ' issues/'` gives 121 files. Two are test sources under `test/`: `dev-cf-workers-deploy/test/deploy-core.test.ts` 763,384 bytes (flags R11 C, protected by A4) and `write-satellite-content/test/verify-network.test.ts` 567,124. Others sit in hooks fixture folders that walk-control wait tests read (`context-delivery` 11 readers, `video-intake` 3), which no leaf may trim. Fix, replace criterion 5: "`framework:verify:cheap` fails on a planted 600 KB data file under a test-data folder (`fixtures/`, `recordings/`, `snapshots/`, `test/`, `tests/`) and passes on the tree. `*.test.*` and `*.spec.*` source files are not counted. The exception list holds only files over 512 KB that a walk-control wait or N1 wait test reads, each with its reader, until those charts. Built and deployed assets are not counted."
- C3 The collapse removes about 200 script lines but owns no test that reads them. Evidence: 15 audit-list test files read a named script from `package.json`, for example `rerun-named-failures.test.ts` (`test:emdash-conversion`), `skills-typecheck-switch.test.ts` (`framework:verify:rest-b`), `hooks-verify-chain.test.ts` (`hooks:verify:core`), `release-drop.test.ts` (`test:stop-census`), `merge-wiring.test.ts`, `disavow-build.test.ts`, `prereq-fails.test.ts`, `playback-lane.test.ts`. Consequence: red `cheap` with no owner. Fix, add to Owned: "the surviving test cases that read a removed script name from `package.json`, edited to the new wiring or deleted, one `Test-Change` line each". Replace the exclusion "no test deletion" with "no test deletion except those cases".
- C4 The brief consumes "serial tags". No audit or spine criterion produces them. Fix, replace "serial tags" in What with: "The serial group's members are decided here by script: a surviving test that starts a browser, a server or a build."
- C5 Criterion 8 cites `framework:verify`, the `merge_checks` command (shapes.md refuses). Fix: delete criterion 8 and add to Exclusions: "the merge-verify wall time before and after is a door step read from the merge rows of this leaf and its base, recorded with no threshold (regrowth 2a)".
- C6 Criterion 7 edits files that are not on main. Evidence: `git status --short learnings` gives ` M learnings/LESSONS.md` and `?? learnings/history/2026-12-04-rerun-unnamed-setup.md`. `git show HEAD:learnings/LESSONS.md | grep -c rerun-unnamed-setup` gives 0. Consequence: a worktree cut from main has neither. Fix: a door step commits both before dispatch. Add to the design: "Precondition (door, on main): the LESSONS line and the history file are committed."
- C7 Criterion 3 offers "release-build tests" as proof. Fix: "(a scratch release build recorded)".

## kept-spines

### All five trim leaves (seo-planning, client-voice, backlink, site-build, satellite)

- S1 What says "trim to what the kept cases read". T3 says "no file that no test reads". The folders are read by tests outside the leaf. Evidence: `git grep -l -F "'ia-spine'" -- '*.test.ts'` plus the `fixtures/ia-spine` form gives 12 other files (hook-lane 3, shared-workflow 3, hook-cli 2, site-build 1, N1 wait 2, walk-control wait 1). Same search: `client-voice-spine` 29 other files in 8 buckets, `composition-spine` 11, `schema-spine` 8, satellite `fixture-network` about 68 in 10 leaves. Consequence: a trim to the spine's own reads turns red tests that the leaf cannot edit, including wait-bucket tests nobody may edit. Fix, replace in each What: "to what any tracked test, capture script or runner reads". Replace T3's "(shown by a deletion run)" with "(shown by a deletion run over every tracked test that names the folder, listed in plan.md)".
- S2 T5 cannot pass as written. Evidence a: `grep -c -iE 'validatePrep|prep.*valid|valid.*prep' .claude/hooks/tests/<spine>.test.ts` gives ia-spine 7, client-voice 4, composition 2 and 0 for backlink-audit, csp, extract-template-family, family-membership, media-intake, schema, satellite-review. "Today's prep validator" does not exist for seven spines. Evidence b: 8 stamps name no model (ia-spine 7 of 25, client-voice 1 of 39), and the design bars re-record and hand-patching. Fix, replace T5: "Each kept model recording carries model, date, commit and capture command, and each kept service answer carries source, date and capture command, in the stamp file it already has. A stamp lacking a fact is listed in the report and not patched. A spine whose folder holds committed capture inputs runs the owning skill's prep script over them at start and fails loud on a mismatch, shown by one tampered input. A spine with no capture inputs records that."

### site-build-spine-trim

- S3 "any fixture folder only these spines read (for example `mockup-video`, `mockup-bundle`)" is false for the example. Evidence: `mockup-video` is also read by one hook-cli and one site-build-audit test and holds 3 files over 512 KB. Consequence: nobody owns it and the collapse size check fails. Fix: "and the folders `mockup-video` and `mockup-bundle`, owned here outright".

### technical-seo-spine

- S4 The plan-stage recordings live in another leaf's folder. Evidence: `capture-seo-planning.ts` line 5 records the technical-SEO planning run into `fixtures/ia-spine/seo-planning/<case>/`. `ia-spine.test.ts` stage 7 (line 6486) already runs `check-seo-plan.ts` (line 6422) over them. `seo-planning-spine-trim` trims that folder in parallel. Consequence: the new spine either reads files a parallel leaf strips, or pays for a capture the grant's stop line forbids. Fix, add to Interfaces: "Plan-stage recordings are `fixtures/ia-spine/seo-planning/` (owned by `seo-planning-spine-trim`, already checked by its stage 7). This spine covers crawl ingest, findings and the plan check over the crawl fixtures. If it reads that folder, state.yaml lists `seo-planning-spine-trim` and the brief names the trimmed recordings as the consumed output."

### walk-replay-fixture-trim

- S5 Criterion 1 covers every file, and the Exclusions say transcripts and manifests stay. Evidence: the folder holds 940 PNGs, 5 `.jsonl` transcripts and about 3,200 other files (`git ls-files .claude/hooks/tests/fixtures/unit-outcome | sed 's/.*\.//' | sort | uniq -c`). Fix, replace criterion 1: "No PNG and no byte copy remains that no manifest names and no test reads, shown by a deletion run. Every manifest-named file, every transcript and every manifest stays at its path."

### seo-planning-spine-trim, client-voice-spine-trim, backlink-spine-trim, satellite-spine-trim

No change beyond S1 and S2.

## test-cuts

### scripted-class-cut

- K1 The design names `classes.py --accept-d` with no path, and the documented rerun writes its output under `issues/`. Evidence: `git status --short issues/chart/lean-tests` gives `?? issues/chart/lean-tests/` (untracked today). Consequence: a worktree has no script, and a rerun as documented dirties `issues/`. Fix, add to the design: "Rerun (the door commits the chart folder first): `S=issues/chart/lean-tests/slots/split-B-scripts; python3 $S/table.py \"$PWD\" > $TMPDIR/table.json; python3 $S/classes.py $TMPDIR/table.json --accept-d > $TMPDIR/classes.json`. A listed file missing from the rerun's P1, P2 or P3 members stays and is reported. Nothing is written under `issues/`."

### All eleven audit leaves (shared A1 to A8 and Owned)

- A-1 A4 and A5 contradict for 11 files flagged both R and C, and for the protected emdash spine (R2). Evidence, from the draft lists: deploy `deploy-core` R11, `redeploy-reconcile` R6, `network-deploy` R2. Emdash `add-offer-sitemap` R7, `local-dev-deadline` R1. Hook-lane `fixture-weave-recorder-repair` R2. Satellite-chain `chain-recorded-audit` R9, `chain-evidence` R3, `chain-capture-private-browser` R2, `chain-evidence-replay` R1, `site-design-chain` R1. A4 demands byte-unchanged, A5 demands delete or cause fix. Fix, A4 start: "Protected files keep every case and are byte-unchanged except a recorded A5 cause fix:".
- A-2 A5's cause fix is often outside ownership. Evidence: `dev-build-emdash/test/add-offer-sitemap.test.ts` is 40 lines. Its server start, restart and publish live in `./helpers/offer-hub-publish` and `../scripts/add-offer`. Owned says "A file outside the list is not edited". Fix, replace that sentence: "A file outside the list is not edited, except the test helper or source lines a recorded A5 cause fix changes, the lane token of a deleted script line, and a `run-*-proof.ts` runner whose last reading test this leaf deletes."
- A-3 Shared fixture folders have no owner. Evidence: folders with files over 512 KB whose readers span leaves: `finished-site-review` (site-build, hook-cli, hook-lane, walk wait), `declared-surfaces`, `internal-gate-function`, `video-intake`, `context-delivery`, `shape-inline-trace`, `keyword-intent`, `recordings/variant-count-proofs`, `integrations/tests/fixtures/dataforseo` (read by `integrations/tests/dataforseo.test.ts`, `ia-spine.test.ts`, 2 hooks tests, 3 N1-wait files). Consequence: A6 "no owned test-data file exceeds 512 KB" skips them, then the collapse check fails. Fix, add to the shared design: "A test-data folder read by tests of several leaves is owned by the audit leaf whose list holds the most reading test files (tie: first by slug). That leaf's deletion run covers every reader. A file a wait-bucket test reads is not trimmed and goes to the collapse exception list."
- A-4 A6 omits the fixtures 1a safety proof for a file that stays but is trimmed. Fix, append to A6: "A file a surviving test still reads is trimmed only with the reading cases' output and `expect` counts unchanged before and after, recorded."
- A-5 A dropped script line can turn another leaf's test red. Evidence: `merge-wiring.test.ts` (shared-workflow) reads `test:cast-draft-changelog`, which hook-lane may drop. `prereq-fails.test.ts` (hook-cli) reads `test:cf-pages-deploy` (deploy). `playback-lane.test.ts` (hook-cli) reads `test:playback-probe`. Fix, add to the shared design: "Before a script line goes, grep tracked tests for its name. A reader in another leaf's list means the line stays for `verify-root-collapse`."

### hook-lane-test-audit

- H1 The seven double-run lines are owned twice. Evidence: by the Owned rule (runner path in the leaf's folders) `test:cf-domain-purchase:fixtures` and `test:lens-connector` are deploy's, `test:cast-draft-changelog`, `validators:verify-render-coverage-fixtures` and `test:satellite-network-blueprint` are shared-workflow's, `test:script-execution-gate` is site-build's (B `areas.json` `runners`). A6 tells those leaves to judge them too. Consequence: deploy deletes a runner whose only other run is hook-lane's protected hygiene case. Fix, add to the Exclusions of deploy, shared-workflow and site-build: "the double-run lines named in `hook-lane-test-audit`'s brief (its verdict)".
- H2 `skills:scan` does not belong here. Evidence: its second run is in `scan-skill-shape.test.ts` (line 536), which is in hook-guard's list, and the hook-guard brief says `skills:scan` stays. The cut-rule correction gives the verdict to the leaf owning the hygiene test. Fix: remove `skills:scan` and `scan-skill-shape.test.ts` from this brief.

### hook-guard-test-audit

- G1 `unit-verdict-blocks.test.ts` is not in this leaf's list (it is in the walk-control wait), yet the brief assigns its cause fix here, Owned bars files outside the list and A4 bars walk-control tests. Fix, add to Owned: "plus `.claude/hooks/tests/unit-verdict-blocks.test.ts` for one recorded cause fix, no verdicts".
- G2 After H2, add to the brief: "the `skills:scan` double run (second run in `scan-skill-shape.test.ts`) is judged here and both stay".

### hook-cli-test-audit

- I1 `blocked-by: verify-pin-unlock` consumes nothing. Evidence: 100 of 100 files run under the `hooks:selftest` folder root, one also under `hooks:parity`, zero custom runner commands (B `areas.json`). A deleted file needs no script edit, and a line that runs only deleted files passes today's pin. Fix: drop it from state.yaml and from the Consumes sentence.
- I2 `removal-pins.test.ts` is in this list, but the shared-workflow brief says it is judged there, and it reads the Formspark runner (line 96) that shared-workflow may delete. Fix: move the file to shared-workflow's list (hook-cli 99, shared-workflow 95).

### shared-workflow-test-audit

- W1 See I2. Also name the held runners so they have an owner. Add to the brief: "The eight `run-*-proof.ts` runners left after step 1 are judged here: a runner goes when no stamp names it and its last reading test is deleted in any leaf."

### emdash-test-audit, deploy-test-audit, site-build-test-audit

No change beyond the shared items. Each depends on a fix above: emdash on U2 (two pins), deploy on C2 (`deploy-core.test.ts` size) and H1, site-build on U2 (Formspark spec pin) and H1.

### satellite-chain-test-audit, satellite-render-test-audit, satellite-plan-test-audit, satellite-content-test-audit

No change beyond the shared items. Satellite-content holds `verify-network.test.ts` (C2).

## Order of importance

1. C1, C2, C3: the collapse cannot go green as written.
2. U2, A-1, A-2: an audit worker hits a red or a rule clash it cannot resolve inside its leaf.
3. S1, A-3, H1: parallel leaves break each other's tests or leave files with no owner.
4. C6, K1: two door commits needed before dispatch.
