# Plan: emdash-test-audit

Slot A, plan.synthesis, 2026-12-04. Delegated run (`implement: subagents`): audit units parallel up to 3 per wave, then objection units, then deletion units, then one finalization unit.

Standing design: `/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md`. Deletion follows its lines verbatim: a duplicate goes only after naming the test that still catches the same bug, shown by a planted defect; a batch is judged as a batch; verdicts are the model's choice of the auditing worker, recorded with reason code and evidence, read by the reviewing seat. No new test is written to prove an absence; every proof is a record (signposts 3a, akrogon #187 unlanded).

Prerequisite state verified at planning: `scripted-class-cut` merged (4726897681 is an ancestor of the leaf head), so the tree is already without class files; `verify-pin-unlock` merged, `.claude/hooks/tests/verify-on-demand.txt` exists on the head with the migrated cf-pages entry. Leaf ownership overlap check: no file on this leaf's 98-file list appears on any other leaf design's list (parsed at planning, zero overlaps).

## Decisions

- D1 — Worker batch size (open design question): units are grouped cohesive by directory at a budget of about 2,700-3,000 lines per unit, floor 8 files, ceiling 25 files. Rationale: an audit worker must read every line it verdicts plus the product source and history behind it; 3,000 test lines plus source is the upper end of what one worker turn budget holds with evidence quality. Total 98 files, 30,687 lines, 1,224 live-run case inventory entries, 12 audit units.
- D2 — Wave split (open design question): three macro-phases. Phase 1 audit waves (W1-W5) in the design's order — T0 rescued-by-rerun files first, then T1 often-changed (>=5 touches in 30 days) never-R files, then T2 the rest. Phase 2 objection waves (W5-W7), units mirroring the audit partition one-to-one so each objection depends only on finished inputs. Phase 3 deletion waves (W8-W9) of three larger executor units, then the finalization unit F1 (W10) alone. Strict macro-order, no pipelining of deletions under unfinished objections: objections re-open audit evidence, and a deletion overlapping its own batch's objection would delete files whose verdicts are still challengeable; the design favors reviewable correctness over wall time ("no speed goal" n2), though the mirroring keeps the pipeline tight where dependencies allow. The yield report (A7) is written after the first macro-batch's deletions land (T0+T1 = X1 in W8) and before X2/X3 start.
- D3 — Tier membership measured at planning (30-day window = since 2026-11-04): T0 = the 8 R-flagged files. T1 = 13 files with >=5 touches: write-profile (17x), first-boot (12x), acceptance-labels (10x), unit/compare (9x), emdash-profile (8x), served-rest-routes (7x), fixture-dispose (6x), route-buckets (6x), worker-response, build-seed, launch-sequence, served-page-proof, emdash-build-site (5x each). T2 = the remaining 77 files. Ordering is history-driven exactly as the design states: history sets order, never the verdict.
- D4 — Verdict reason codes, the brief's list as tokens: `DUP` (duplicate of a named test), `CAUGHT` (a kept end-to-end test catches the same defect), `TEXT` (all asserts are text checks on framework files), `GONE` (tests a deleted part), `NOFAIL` (cannot fail), `KEEP` (kept, naming the outcome it guards). Every verdict row carries one line of reason. `DUP`/`CAUGHT` rows name the catcher test or file. Delete verdicts are `DUP`/`CAUGHT`/`TEXT`/`GONE`/`NOFAIL`; `KEEP` is keep.
- D5 — Verdict table format, one file per audit unit at `<leaf>/implementation/verdicts/<unit>.md` (worker-written, absolute path write allowed, never committed — `issues/` artifacts live only in the registered checkout). Per owned file in the unit: one `## file: <repo path> inventory: <n>` section where `<n>` is the live case count the worker enumerates, followed by `- case: <exact test title>` inventory lines (one per case) and then per-case `- verdict: <case title> | code: <CODE> | reason: <one line>` rows, extended with `| catcher: <path>` for DUP/CAUGHT, `| plant: <run-check log path>` where a plant was required, `| objection: <text> | answer: <text>` filled by the objection pass, and `| fix: <cause one-liner>` for cause-fixed R-file cases. Whole-file uniform verdicts still enumerate every case row (the completeness check counts rows). A case that is one of several inside a kept file keeps or goes individually; deleting individual cases means editing the test file, which only the deletion executor does.
- D6 — Plant procedure (A2), required exactly for: every `DUP`/`CAUGHT` delete, and every delete of a case touching login and access, money and spend, data loss, or an outside service (the auditing worker judges whether a case touches a risk area from what it exercises; that judgment is part of the verdict row's evidence). Not required for `TEXT`/`GONE`/`NOFAIL` deletes. Plant shape: a real defect in the product source or harness input the case exercises — chosen per case, recorded in one line — applied in a scratch copy, never committed anywhere. Scratch: `rsync -a --exclude=node_modules --exclude=.git <leaf worktree>/ <scratch>/` plus a `node_modules` symlink, `git init` + one base commit, `AKROGON_BASE=HEAD` when the test reads it. Scratch root per unit: `/home/ivan/.akrogon/scratch-emdash-audit-<unit>` (btrfs, same reasoning as verify-pin-unlock D7). Evidence per plant: (a) the deleted-candidate test file red under the plant, run by exact file invocation `bun test --isolate ./<path>` (Playwright specs via their script command), (b) the named catcher red under the same plant, (c) a control green of the deleted candidate on the pristine scratch base after revert (`git checkout -- .` — hand cleanup of untracked plant files is not needed when the plant edits tracked files only). Batch planting: several deletes in one file that share one defect catch share one plant only when the same defect really exercises each case; otherwise one plant per defect. Worker cost control: prefer one defect per file that its cases genuinely share. All runs through `akrogon run-check --name plant-<file>-<n> -- ...`.
- D7 — Objection pass (A3): five objection units mirroring audit units one-to-one: O1 = T0-U1 + T1-U1, O2 = T1-U2 + T1-U3, O3 = T2-U1 + T2-U2, O4 = T2-U3 + T2-U4 + T2-U5, O5 = T2-U6 + T2-U7 + T2-U8 + T2-U9. The objection worker is a different agent than the batch's auditor. Per delete verdict in its covered tables it records either a substantive challenge with evidence or a concurrence line stating what it verified; per all-keep batch (a file with zero delete verdicts) it challenges the weakest keep. Rubber-stamping is a reviewable defect: each objection names what it read (file, lines, git log, or a re-run command). The answer cites evidence — history row, plant output, or a fresh re-run — or reverses the verdict (`verdict` row edited to KEEP with the objection as the recorded reason). Reversed verdicts need no plant. Objection units write the objection/answer fields into the same `<unit>.md` verdict tables; no copies are made.
- D8 — Deletion executors: three units (X1 for the T0+T1 audit units' files, X2/X3 splitting the T2 files). Executors re-verify at execution time that the verdict table's case enumeration matches the live file (a unit whose audit evidence no longer matches the live file returns a mismatch for the stale rows instead of deleting blind). They delete whole files whose every case is a delete verdict, and edit files removing individual delete-verdict cases; protected files are never touched (D9). Executors never edit `package.json`, never delete shared fixtures (D11), never edit `build-seed.test.ts` or the `IMAGE_TOO_LARGE` negative fixture (owned by F1, D14). A case edit in a file that itself survives carries no plant requirement beyond what the audit already recorded.
- D9 — Protected list inside this leaf (A4): `add-offer-sitemap.test.ts` (C), `local-dev-deadline.test.ts` (C), `spine.test.ts` (kept spine). Byte-unchanged on the leaf diff except a recorded A5 cause fix. No walk-control replay, step-bench or renderer-sweep files exist in this leaf's areas (verified at planning by the owned-file list). Kept-spine leaf ownership: `spine.test.ts` stays whole in this leaf; its trim belongs to no leaf (the emdash spine is a runner-driven spine, not one of the hooks spines the kept-spine leaves trim).
- D10 — A5 cause-fix handling: T0 files are audited first; for each case not deleted under A2 rules, the rescue cause is diagnosed from `git log`/`gh` history of the file and the retry history akrogon recorded, fixed in the owning test, helper or product source, with the failure shown under the forced cause (the plant-style reproduction of the original flake condition where reproducible, or the recorded historical failure output when the cause is not reproducible by force, with the reasoning written) and gone after the fix. Protected files get cause fixes only. Cause fixes land in the T0 audit worker's own worktree with the rest of its unit; product-source edits are confined to files no other unit's verdicts depend on reading (test helpers under `test/helpers/`, the kit `local-dev.ts`). If two T0 cases share one cause file, one worker owns both — the T0 batch is a single unit for this reason.
- D11 — Fixture rule: executors delete a fixture file only when the audit of the deleting tests plus a fresh whole-repo `git grep` shows no surviving reader. `export-raw.sql` (fleet fixtures) is also read by `admin-factory-update/test/release-strays.fixtures.ts` outside this leaf — it is never deleted here even if every fleet test that reads it goes; the fact is recorded in the report. No other cross-leaf readers of this leaf's fixture dirs exist (grep at planning). The final shared-fixture deletion pass sits in F1: after all executor units land, F1 reruns the grep for fixture dirs the leaf's survivors still read, deletes orphan fixtures, and records the deletion run over every tracked test that reads each folder (`bun test` on each surviving reader file, green before/after).
- D12 — `package.json` ownership, centralized in F1: executor verdict tables carry `| scriptline: <verdict>` annotations for the lines their files feed. F1 performs the edits: (a) if `test:e2e:emdash-kit` or `test:e2e:emdash-conversion` is cut — delete the script definition and its lane token in `framework:verify:rest-a`, and add its spec file path plus config to `.claude/hooks/tests/verify-on-demand.txt` if the file survives as invocable, per the verify-pin-unlock mechanism; if the file is deleted too, nothing is listed. (b) `test:emdash-conversion`, `test:emdash-kit`, `test:emdash-fleet` are directory scans — deleting files inside them needs no edit; the line itself is cut only if its whole directory of leaf files is deleted, in which case the lane token goes too and the script line's verdict is recorded as cut. (c) `test:cf-workers-deploy` names files explicitly — delete only the file tokens of deleted files. (d) `spine:emdash` is protected. Before cutting any script line F1 greps tracked tests for its name; a reader in another leaf's list means the line stays for `verify-root-collapse` (design verbatim).
- D13 — Custom-runner and live-runner verdicts: this leaf owns no `run-*-proof.ts` custom runner command (verified at planning: no `package.json` script or verify lane references any runner inside the leaf's skill dirs; the `run-*.ts` files in `dev-build-emdash/scripts/` and `admin-emdash-fleet/scripts/` are product CLI entry points exercised by tests, not test runners). The runner verdict surface is therefore exactly: `test:emdash-conversion`, `test:emdash-kit`, `test:emdash-fleet`, `test:e2e:emdash-kit`, `test:e2e:emdash-conversion`, `spine:emdash`, plus the `test/live/` one-off leaf-proof scripts (`cache-proof-live.ts`, `fresh-bringup-live.ts`, `launch-recovery-live.ts`, `cache-proof-report.ts`) which are outside `package.json` and outside the leaf's editable ownership — F1 records a recommended disposition for them in the report (they are committed paid-proof runners whose leaf windows closed) but does not delete them, since deleting product-adjacent proof scripts no test reads is `verify-root-collapse`/script-cleanup scope, not this leaf's ownership. Survivor runners stay exactly as written (wiring 2a).
- D14 — `gallery-1.jpg` runtime generation in F1: the 20 MB negative fixture `.claude/skills/dev-build-emdash/test/negative/build-seed/IMAGE_TOO_LARGE/files/public/images/gallery-1.jpg` is deleted and `build-seed.test.ts`'s `applyNegative` gains a generation branch: when the negative code is `IMAGE_TOO_LARGE`, generate the image at test time with `sharp` (already a dependency, imported in product `crawl-compare.ts`): a noise-filled `raw` buffer of dimensions sized to exceed 20 MB after jpeg encoding (e.g. 2600x2600x3 random bytes, quality 100 — noise compresses poorly, lands over 20 MB deterministically), written into the scratch project's `public/images/gallery-1.jpg`. The harness keeps any committed files in the negative dir if present, so generation only fills the absent file. The IMAGE_TOO_LARGE case (and the add-offer negative cases reading the same fixture tree, if any) pass after with output and expect counts unchanged. Proof: the case run before the edit (with committed fixture) and after (fixture deleted, generated) both green with the same `IMAGE_TOO_LARGE` output assertions — recorded.
- D15 — Trailer generation by script (A8): F1 generates the `Test-Change` trailer lines with one python invocation reading the verdict tables: for each deleted or edited-by-executors test file (and each deleted fixture path under a `test/` segment, per akrogon `test-files.ts` classification), emit `Test-Change: <exact repo path> <code> — <short reason citation>`. F1 pastes the generated block into commit messages mechanically. Deletion commits are per-executor-unit; each commit carries the trailers for exactly the files it touches. F1 verifies coverage with `git log --format=%(trailers:key=Test-Change,valueonly,unfold) AKROGON_BASE..HEAD` set-compared against the executor-touched paths.
- D16 — No new permanent test is written anywhere in this leaf. Every done-criterion is proven by records of direct command invocations (the verdict-table completeness parser run as `python3 -c`, `git diff` path-scoped reads, `git log` trailer extraction, `bun test` file invocations, the size scan), exactly as scripted-class-cut D9 established for this leaf family. The completeness parser is a one-liner over the report artifact, not machinery: it validates record keys and reference resolution only, and asserts nothing about verdict correctness (model choice, read by B). R-file cause fixes prove by fail-before/pass-after records on existing tests, never new files.
- D17 — Serial members note for `verify-root-collapse`: survivors that start a browser, server or build are recorded per file in the verdict tables (`| resources: browser|server|build` annotation on the file header line), so the collapse leaf can decide serial membership by script without re-reading. Files known at planning: both `e2e.spec.ts` files (browser+server+build), `local-dev*.test.ts` (server), `served-*.test.ts` (server), `first-boot`/`launch-*`/`upgrade`/`go-live-checks` families spawn builds. Workers correct this annotation as they audit.
- D18 — Docs: no agent or human doc edits are planned. Deleting tests does not stale skill docs (SKILL.md/kit docs describe product behavior, not test inventory). Exception: if a cause fix or the `applyNegative` generation change alters a documented command or behavior, the owning skill's doc line is updated in the same commit — the F1 worker greps `dev-build-emdash` kit docs for `IMAGE_TOO_LARGE` and the fixture path at execution time.

## Read-first paths

1. This leaf's `design.md` — the 98-file list with flags, ownership rules, exclusions.
2. `issues/chart/lean-tests/forks/cut-rule.md`, `flaky.md`, `fixtures.md`, `wiring.md` verbatim sections inside `design.md` — the verdict rule, the plant rule, the fixture rules.
3. `.claude/skills/dev-build-emdash/test/spine.test.ts` + `scripts/spine.ts` — the protected spine shape; what "end-to-end kept test" means in this area, needed for CAUGHT verdicts.
4. `.claude/skills/dev-build-emdash/test/e2e.spec.ts` and `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts` — the two Playwright cases and what they uniquely cover (read before any CAUGHT verdict against them).
5. `.claude/skills/dev-build-emdash/test/live/README.md` — the live-proof scripts' status.
6. `package.json` verify lanes (`framework:verify`, `:core`, `:rest-a`, `:rest-d`) and the seven script lines of D12/D13.
7. `.claude/hooks/tests/verify-on-demand.txt` and the on-demand excuse section of `.claude/hooks/tests/verify-aliases.test.ts` — the mechanism F1 uses for surviving-but-unwired files.
8. `.claude/skills/dev-build-emdash/test/build-seed.test.ts` `applyNegative` — the generation insertion point.
9. `/home/ivan/Work/infra/akrogon/src/test-files.ts` — the trailer classification for fixture paths.
10. `learnings/LESSONS.md` — read at planning; relevant to workers: 2026-12-01 NODE_ENV leak into spawned builds (plant runs that build must strip/override NODE_ENV), 2026-09-13 `bun test` needs `./` prefix, 2026-10-16 no `git stash` in worker worktrees, 2026-11-01 plants must target a state a checker can verify from declared inputs.
11. `docs/reference-index.md` — grounding index; no emdash-specific AREA pages exist (checked at planning).

## Needed interfaces

- `akrogon run-check --name <label> -- <cmd>` for every recorded run inside workers and seats.
- `bun test --isolate ./<path>` per-file invocation; Playwright specs through their `package.json` script bodies.
- `sharp` (package.json dependency) for runtime image generation.
- `git worktree`-free scratch copies per D6.
- No credentials needed: `akrogon status emdash-test-audit` prints no `Missing:` lines; the declared GOOGLE_OAUTH names are consumed only by live runners this leaf never executes. No paid launches anywhere in the leaf.

## File/criterion checklist — waves

Batch partition (computed at planning, cohesive by directory, D1-D3):

- T0-U1 (wave 1): the 8 R files — `emdash-kit/local-dev-deadline.test.ts` (R1 C), `emdash-kit/local-dev.test.ts` (R1), `dev-build-emdash/test/crawl-compare.test.ts` (R1), `static-parity.test.ts` (R5), `client-acceptance.test.ts` (R1), `route-fidelity.test.ts` (R2), `spine.test.ts` (R2, protected), `add-offer-sitemap.test.ts` (R7 C). 2,615 lines, 37 cases. Cause-fix owner for all A5 work.
- T1-U1 (wave 1): `emdash-kit/worker-response.test.ts`, `emdash-kit/fixture-dispose.test.ts`, `dev-build-emdash/test/first-boot.test.ts`. 2,304 lines, 80 cases.
- T1-U2 (wave 1): `dev-build-emdash/test/write-profile.test.ts`, `launch-sequence.test.ts`. 2,509 lines, 103 cases.
- T1-U3 (wave 2): `dev-build-emdash/test/build-seed.test.ts` (verdicts only — no edits, owned by F1), `acceptance-labels.test.ts`, `route-buckets.test.ts`, `served-rest-routes.test.ts`, `served-page-proof.test.ts`, `unit/compare.test.ts`, `dev-cf-workers-deploy/test/emdash-profile.test.ts`, `emdash-build-site.test.ts`. 3,792 lines, 144 cases.
- T2-U1 (wave 2): fleet heavy — `restore-drill`, `health-checks`, `backup-site`, `run-backup`, `register`, `wrangler-pin`. 2,952 lines, 165 cases.
- T2-U2 (wave 2): fleet light — `schedule-install`, `plan-watch`, `setup`, `fleet`, `backup-store`, `watch-install`, `export-tool`, `run-health`, `health-rules`, `alert-test`, `fleet-lock`, `fleet-file-inputs`. 2,069 lines, 108 cases.
- T2-U3 (wave 3): emdash-kit remainder — `adapters`, `block-map`, `cache-provider`, `seed`, `sitemap-builder`, `baseline`, `cache-response`, `fixture`, `queries`, `worker-redirects`, `local-dev-replace`, `site-settings`, `schema-slug`. 2,142 lines, 104 cases.
- T2-U4 (wave 3): `emdash-kit/e2e.spec.ts` plus `dev-build-emdash/test/route-cli.test.ts`, `upgrade.test.ts`. 2,570 lines, 69 cases.
- T2-U5 (wave 3): `dev-build-emdash/test/launch-recovery.test.ts`, `go-live-checks.test.ts`, `end-offer.test.ts`, `add-offer.test.ts`. 2,726 lines, 84 cases.
- T2-U6 (wave 4): `content-update.test.ts`, `launch-preflight.test.ts`, `content-fix-flow.test.ts`, `add-offer-publish.test.ts`, `import.test.ts`. 2,333 lines, 82 cases.
- T2-U7 (wave 4): `dev-build-emdash/test/e2e.spec.ts`, `fixture-structure.test.ts`, `content-update-lock.test.ts`, `convert-fit.test.ts`, `fill-local.test.ts`, `export.test.ts`. 2,039 lines, 38 cases.
- T2-U8 (wave 5): gates+small — `simple-banner`, `removal-persistence`, `markdown-roundtrip`, `contrast`, `verify-emdash-compare`, `json-ld-route-map`, `import-validators`, `placeholder-worker`, `gates/sitemap-emdash`, `gates/dist-dir`, `gates/script-execution-base-url`, `gates/run-gates`, `gates/script-dist-binding`, `gates/coverage-dist-root`, `gates/image-dist-report`, `gates/conversion-dist-root`, `helpers/copy-fixture`, `live/cache-proof-live`, `unit/emdash-api`, `unit/block-mapping`, `unit/capture`, `unit/redirect-split`, `unit/offer-content`, `unit/step-record`, `unit/offer-registry`. 2,850 lines, 150 cases.
- T2-U9 (wave 5): `unit/normalize.test.ts`, `unit/offer-routes.test.ts`, `unit/labels.test.ts`. 180 lines, 22 cases. (Below the 8-file floor — accepted tail exception, merged into no other unit because every neighbor is at its line or file budget; tiny-unit cost is one worker launch.)

Wave schedule:

| Wave | Units | Content |
|------|-------|---------|
| W1 | T0-U1, T1-U1, T1-U2 | audit + verdicts + plants + (T0: cause fixes) |
| W2 | T1-U3, T2-U1, T2-U2 | audit + verdicts + plants |
| W3 | T2-U3, T2-U4, T2-U5 | audit + verdicts + plants |
| W4 | T2-U6, T2-U7 | audit + verdicts + plants |
| W5 | T2-U8, T2-U9, O1 | audit finish + objections on T0-U1+T1-U1 |
| W6 | O2, O3 | objections on T1-U2+T1-U3 (O2) and T2-U1+T2-U2 (O3) |
| W7 | O4, O5 | objections on T2-U3..T2-U5 (O4) and T2-U6..T2-U9 (O5) |
| W8 | X1 | deletions for T0+T1 files; yield report written after X1 lands |
| W9 | X2, X3 | deletions for T2 files (X2: T2-U1, T2-U2, T2-U3 files plus `emdash-kit/e2e.spec.ts`; X3: T2-U4 minus the e2e spec, T2-U5 through T2-U9) |
| W10 | F1 | package.json edits, shared-fixture sweep, gallery-1.jpg generation, trailer-script verification, final yield totals, final fold of report.md |

Dependencies: O1 needs W1's tables; O2 needs T1-U3 (W2); O3 needs W2's tables; O4 needs W3's tables; O5 needs W4-W5's tables; X1 needs O1+O2; X2/X3 need O3+O4+O5; F1 needs all executors. Units inside one wave have disjoint owned paths (no file appears in two units — verified in the partition; objection units own only table fields, disjoint by mirror), no shared test resource (plants run in per-unit scratch roots; tests use ephemeral free ports — verified `freePort()` in local-dev tests and e2e specs), and no unit consumes another same-wave unit's output.

### Audit unit content (each T*-U*)

Owns: its listed files' verdict tables and plant evidence; writes nothing in the worktree except T0-U1's cause fixes. Steps: read every owned file and the product source it exercises; enumerate live cases (`bun test` inventory or source read); check `git log` history rows per file; write the verdict table per D5 with resources annotations (D17); run plants per D6 for required verdicts; record everything through `akrogon run-check`. No deletion, no test edits, no `package.json`.

### Objection unit content (O1-O3)

Owns: objection/answer fields of its covered verdict tables. Steps per D7. No worktree edits.

### Deletion executor content (X1-X3)

Owns: deletion/edit execution of its batches' files. Steps per D8: re-verify live cases match the verdict inventory; `git rm` whole-delete files; edit surviving files removing delete-verdict cases; run each edited surviving file's `bun test` green after edit (expect-count comparison where cases were removed — count drops exactly by the removed cases, output otherwise unchanged); commit per unit with script-generated trailers (D15). Never touch protected files, `package.json`, `build-seed.test.ts` case bodies beyond verdict execution — note: `build-seed.test.ts` edits are excluded from executors entirely (F1 owns the file because of D14), so any delete verdicts inside build-seed are executed by F1 alongside the generation change.

### Finalization unit F1

Owns: `package.json` script lines, `.claude/hooks/tests/verify-on-demand.txt`, `build-seed.test.ts` + the `IMAGE_TOO_LARGE` negative fixture, shared-fixture sweep, yield report, trailer verification, live-runner disposition record. Steps per D11, D12, D14, D15; write the A7 yield report (files and cases deleted/kept/fixed for the first macro-batch T0+T1, then updated totals at end) and fold all verdict tables' summaries into `implementation/report.md`.

Restart boundaries (slow-run leaf): any audit unit's verdict table is durable outside git — a re-run of the pass re-delegates only units without a complete table; objection answers likewise; executor commits are idempotent by re-verification; scratch roots are disposable.

## Done-criterion proofs

All proofs are records of direct command invocations run on the committed leaf head at implement end, each through `akrogon run-check` (sizes: seconds unless noted). Rerun trigger for every proof: any new commit on the leaf touching the leaf areas — rerun on the new head.

### A1 — every case verdicted with reason code and one-line reason

- Model-choice reading recorded per the standing-design line: verdict correctness is the auditing model's choice, proven by nothing mechanical; the reviewing seat reads the tables. The record (the verdict tables) gets function checks only.
- Function proof command: the appendix parser (A1-parser below), recreated under `$TMPDIR` and run as `python3 <parser> <leaf>/implementation/verdicts`. Green condition at implement end: every listed file has a verdict-table section, verdict rows >= inventory cases, no case without a verdict, no verdict row naming a non-inventory case, no duplicate rows, codes in the fixed set, reasons non-blank, catcher/plant fields present where required. Product failure it catches: silent gaps in audit coverage — a file or case never judged, or forged coverage.
- Red-at-planning evidence, all three required shapes recorded:
  - absence red: `check plan-a1-completeness-red: 1 implementation/check-plan-a1-completeness-red-1796411967704-492371.log` — exit 1, 98 of 98 files uncovered today (run with the probe-version parser; the appendix parser reports the same absence).
  - deliberate-break red: `check plan-a1-forge-probe: 1 implementation/check-plan-a1-forge-probe-1796412400090-578990.log` — a forged table covering `spine.test.ts` with one of its two inventory cases silently unverdicted fails naming the exact gap (`1 verdict rows < 2 inventory cases`, `inventory cases without verdict: spine rewrites routes`). The parser was then pointed at the forged dir only, so the mass of other file errors in that log are expected noise from the same run.
  - positive control: `check plan-a1-positive-probe: 0 implementation/check-plan-a1-positive-probe-1796412413931-580271.log` — a complete forged set passes, so the check is not unconditionally red. Probe directories were deleted after capture; only the logs remain.
- Condition trace: the criterion's conditions are completeness (every case), valid codes, non-blank reasons — all enumerable states of the record, checked over the real artifact. No retained code path can violate them after the fact (the tables are static artifacts); a count over passing cases is never claimed. The forge probe is the temporary-edit red case for the completeness condition. Size: seconds.

### A2 — plant records for DUP/CAUGHT and risk-area deletes

- Proof command: the completeness parser extension validates `| plant:` fields exist on every DUP/CAUGHT delete row and every delete row the auditor marked risk-area; the plant logs themselves are read by B (run-check paths cited in the tables). Mechanical half: grep-count of plant logs cited vs required rows. Product failure it catches: a redundancy delete with no demonstrated catcher — the exact failure mode the operator's rule exists against.
- Condition trace: "the planted defect makes the deleted test red and the named catcher red" is proven per plant by the run pair itself; the control-green after revert proves the plant, not drift, caused the red. These are recorded runs, not permanent tests — a violation cannot exist after the evidence is recorded. Size: minutes per plant batch (recorded as wall time in the report). Rerun trigger: none after recording (records), unless a verdict changes in objection.

### A3 — objection + answer per delete and per all-keep batch

- Proof command: parser check that every delete-verdict row and every all-keep file section carries `objection:` and `answer:` non-blank. Function check on the record; the adversarial quality is B's read. Size: seconds.

### A4 — protected files byte-unchanged except recorded A5 cause fixes

- Proof command: `git diff $AKROGON_BASE...HEAD --stat -- .claude/skills/dev-build-emdash/test/spine.test.ts .claude/skills/dev-build-emdash/test/add-offer-sitemap.test.ts .claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts` — output must be empty or exactly the recorded cause-fix hunks, matched against the report's A5 table. Plus `git diff --name-status` over the whole leaf showing no deletion lines for these paths. Green at planning trivially (no commits yet); the implement-end record is the proof. Size: seconds.

### A5 — R files handled first, causes fixed with fail-forced/gone-after

- Proof: records in the report per R file: the diagnosis, the forced-failure run (red) and the post-fix run (green), run-check citations. Mechanical check: parser validation that the A5 table has one row per R file with non-blank cause and both run citations. Whether the fix is the true cause is the model's choice, read by B. The order condition ("handled first") is proven by the wave schedule itself plus commit timestamps: proof command `git log --format='%ct %h %s' --reverse AKROGON_BASE..HEAD` showing T0 cause-fix/deletion commits preceding T2 deletion commits. Size: minutes for the forced runs (build-spawning tests); recorded as wall time.

### A6 — runner verdicts recorded; orphan fixtures gone; trims output-stable; nothing over 512 KB

- Proof commands: (a) the size scan run red at planning — `check plan-a6-size-red: 1 implementation/check-plan-a6-size-red-1796411968254-492372.log` (`gallery-1.jpg` 20,971,521 bytes present today) — rerun green at implement end over the three leaf test roots with the same one-liner; (b) the F1 fixture deletion-run records: for each fixture folder, `bun test` invocations of every surviving reader file green before and after the deletion, plus the `git grep` showing no remaining reader; (c) runner verdict coverage: parser check that all seven D12/D13 lines have verdict rows in the final table; (d) trim stability where any trim happens: the reading cases' output and expect counts before/after, recorded as paste pairs. Product failure caught: deleting a fixture a survivor reads (red test surfaces immediately in the deletion run) and silent fixture bloat regrowth (size scan). Size: seconds for the scan, minutes for the deletion runs. The exception path (a file that cannot go under 512 KB) is reported to `verify-root-collapse` with its reader named — no such file is expected in this leaf after the jpg generation (largest remaining candidate ~184 KB).

### A7 — yield report after the first batch

- Proof: the yield section exists in `implementation/report.md` with files/cases deleted, kept, fixed for T0+T1, written after X1 lands and before X2/X3 start — proven by report content plus commit ordering. Mechanical: report-existence check by read, not script. Size: seconds.

### A8 — one Test-Change line per deleted or modified test file, script-written

- Proof command: `git log --format=%(trailers:key=Test-Change,valueonly,unfold) $AKROGON_BASE..HEAD` output set-compared (one python `-c` invocation) against the executor-touched and F1-touched test-classified paths from `git diff --name-status AKROGON_BASE...HEAD`, using akrogon `test-files.ts` semantics (segment in `test/tests/fixtures` or `*.test.*`/`*.spec.*` basename). Green condition: exact set equality. This is the identical extraction akrogon's merge gate enforces, so a pass here cannot fail there. The generation-by-script evidence is the python invocation recorded in the report. Size: seconds.

## Model-choice readings recorded under the standing-design line

- Verdict correctness per case (A1 substance): model's choice of the auditing worker; the record is the verdict table; function checks only; what stays unproven: whether each verdict is right — B reads tables, history rows and plant outputs.
- Objection quality (A3 substance): model's choice of the objecting worker; function checks only for presence and non-blankness.
- Cause-fix correctness (A5 substance): the diagnosis is a model judgment; the fail-before/pass-after runs are the mechanical evidence.
- Runner verdicts (A6 substance): same reading as case verdicts.
None of these buy any paid call; the leaf has no paid or live run.

## Appendix: A1 parser (canonical text, write to `$TMPDIR` at implement end)

```python
import re, glob, sys, os
leaf = '/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/emdash-test-audit'
verdict_dir = sys.argv[1] if len(sys.argv) > 1 else leaf + '/implementation/verdicts'
design = open(leaf + '/design.md').read()
listed = []
for line in design.splitlines():
    m = re.match(r'^- `(\.claude/[^`]+)` \((\d+) lines, (\d+) cases\)', line)
    if m: listed.append(m.group(1))
valid_codes = {'DUP','CAUGHT','TEXT','GONE','NOFAIL','KEEP'}
covered = {}
errors = []
for path in sorted(glob.glob(os.path.join(verdict_dir, '*.md'))):
    cur = None
    for ln in open(path):
        m = re.match(r'^## file: (\S+) inventory: (\d+)', ln)
        if m:
            cur = m.group(1)
            covered[cur] = {'inv': int(m.group(2)), 'cases': [], 'rows': [], 'file': path}
            continue
        m = re.match(r'^- case: (.+)$', ln)
        if m and cur: covered[cur]['cases'].append(m.group(1).strip()); continue
        m = re.match(r'^- verdict: (.+?) \| code: (\w+) \| reason: (.+?)(\||$)', ln)
        if m and cur:
            row = {'case': m.group(1).strip(), 'code': m.group(2), 'reason': m.group(3).strip(), 'raw': ln}
            covered[cur]['rows'].append(row)
            if row['code'] not in valid_codes: errors.append(cur + ': invalid code ' + row['code'])
            if len(row['reason']) < 8: errors.append(cur + ': blank or trivial reason on ' + row['case'])
            if row['code'] in ('DUP','CAUGHT') and '| catcher:' not in ln: errors.append(cur + ': ' + row['code'] + ' row without catcher: ' + row['case'])
            if row['code'] in ('DUP','CAUGHT') and '| plant:' not in ln: errors.append(cur + ': ' + row['code'] + ' row without plant: ' + row['case'])
for f in listed:
    if f not in covered:
        errors.append('no verdict table section: ' + f)
        continue
    c = covered[f]
    if len(c['rows']) < c['inv']:
        errors.append(f + ': ' + str(len(c['rows'])) + ' verdict rows < ' + str(c['inv']) + ' inventory cases')
    rowcases = {r['case'] for r in c['rows']}
    missing = [x for x in c['cases'] if x not in rowcases]
    if missing: errors.append(f + ': inventory cases without verdict: ' + '; '.join(missing[:3]))
    extra = [r['case'] for r in c['rows'] if r['case'] not in set(c['cases'])]
    if extra: errors.append(f + ': verdict rows naming no inventory case: ' + '; '.join(extra[:3]))
    if len(rowcases) != len(c['rows']): errors.append(f + ': duplicate verdict rows')
if errors:
    print('A1 INCOMPLETE')
    for e in errors[:25]: print(' ', e)
    sys.exit(1)
print('A1 COMPLETE: all', len(listed), 'files verdicted')
```

## Notes for review

- N1 — The brief lists 30,687 lines but the parsed case inventory totals 1,224 cases across the live tree; the design list says "cases" counts that sum to 1,224 as well (the brief's per-file annotations are the design's). Workers enumerate live cases at audit time; drift between design counts and live counts (files changed since a68771f027) is expected and handled by inventory-at-audit-time.
- N2 — `test:emdash-conversion` directory-scans `dev-build-emdash/test/`, which includes `live/cache-proof-live.test.ts` (pure logic, no deploy — verified by reading) and the skip-under-bun Playwright specs. The audit covers all of these as listed.
- N3 — `spine.test.ts` is protected in this leaf and is not in any kept-spines leaf list; if the audit shows it redundant the correct disposition is still keep (protection wins), recorded as a note for the chart, never a delete.
- N4 — The objection units re-open audit evidence after auditors finish; verdict drift between audit-time and objection-time inside one macro-batch is impossible (no commits land between audit and objection within the leaf; the rebase at implement start is before all units). Executor staleness is handled by re-verification per D8.
- N5 — T2-U9 is a 3-file tail unit below the 8-file floor; merging it into T2-U8 would exceed the 25-file ceiling. Accepted as the cheaper defect.

## Implementation notes

- 2026-12-05 (check.repair B): brief A2 requires candidate-red/catcher-red proof for risk-area deletions even when their code is TEXT. Complete the three fleet safety-scan records with behavioral scratch defects and existing surviving catchers; this limits D6's TEXT exemption to deletions outside A2's risk areas. Brief A5 also requires a forced production-boot failure and recovery record. The A1 proof command will use the appendix parser with its reason-length condition replaced by nonblankness, as standing design's model-choice line requires; equivalence is checked on the same 98 files and a deliberately missing verdict record.

- 2026-12-04 (implement): cross-unit catcher stability constraint, refines D6/D8. A `DUP`/`CAUGHT` verdict may name as its catcher only: (a) a case inside the same file, (b) a case inside a file in the same audit unit, (c) the protected spine `spine.test.ts`, or (d) a file the citing unit itself audits and verdicts KEEP. Catchers must never be cross-unit unprotected files, because an independent unit may delete the cited catcher and collapse the redundancy proof. Executors re-verify the catcher still exists at execution time; a broken citation returns a mismatch instead of deleting.
- 2026-12-04 (implement): worker worktree bookkeeping. Workers write verdict tables directly into the registered checkout path `<leaf>/implementation/verdicts/` (absolute write, outside any git tree — issue artifacts never enter git). Audit and objection workers commit nothing; only T0-U1 (cause fixes) and the executors commit in their worktrees.

- 2026-12-05 (check.repair B): A1 command correction complete. Extract the appendix parser and apply `implementation/repair-b-f3-parser.patch`, replacing the eight-character reason gate with nonblankness. Old command green: `check-repair-b-f3-old-1796436071278-1254101.log`. Corrected current command green: `check-repair-b-f3-final-1796436294114-1275344.log`. Both reject the same missing-row input (`check-repair-b-f3-missing-old-1796436135099-1260740.log`, `check-repair-b-f3-missing-corrected-1796436135243-1260858.log`); corrected command also rejects a blank reason (`check-repair-b-f3-blank-corrected-1796436293960-1275213.log`). All logs are under implementation/. Same 98 files and inventory rows are checked.
