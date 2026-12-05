# Plan: satellite-chain-test-audit

Slot A, plan.synthesis, 2026-12-04. Delegated run (`implement: subagents`): three audit units in one wave, three objection units mirroring them, one deletion executor, one finalization unit.

Standing design: `/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md`. Deletion follows its lines verbatim: a duplicate goes only after naming the test that still catches the same bug, shown by a planted defect; a batch is judged as a batch; verdicts are the model's choice of the auditing worker, recorded with reason code and evidence, read by the reviewing seat. No new test is written to prove an absence; every proof is a record (signposts 3a, akrogon #187 unlanded). Because the design locks proofs to records, no permanent criterion test files are planned or committed in this leaf; the red-at-planning requirement is discharged by probe runs of the proof machinery itself, recorded below.

Prerequisite state verified at planning: `scripted-class-cut`, `verify-pin-unlock` and `satellite-spine-trim` are ancestors of the leaf head (commits `4726897681`, `a652cd41a6`/`e96d882246`/`a1c9e261ed`, `9856b47e43`/`b00101ad3f`/`0a31e91ab8`). The trimmed spine `homepage-chain-spine.test.ts` (9 cases) is present on the head and is the stable cross-file catcher for chain-audit verdicts. Ownership overlap check: none of this leaf's 39 files appears on any other leaf design's list (parsed at planning over all `test-cuts`, `kept-spines` and `test-wiring` designs, zero overlaps); all 39 files exist in the worktree.

`akrogon status satellite-chain-test-audit` shows no `Missing:` lines. No proof or step in this leaf needs GOOGLE_OAUTH values: every satellite test replays committed recordings headlessly; no paid or live call is made anywhere in the leaf (`grants: []` empty, none needed).

## Decisions

- D1 — Worker batch size (open design question): 8 to 25 files per worker as the design offers, cohesive by test family at a budget of about 2,700 lines per unit. 39 files, 8,001 lines, three audit units of 10, 9 and 20 files. The chain family's cross-file redundancy surface is held inside single units so catcher citations stay intra-unit (D6).
- D2 — Wave split (open design question): four waves. W1 audits U1+U2+U3 together (all R files are handled in wave 1 — within each unit they are read and verdicted before any T2 file, per D9). W2 objections O1+O2+O3 mirroring 1:1. W3 one executor X doing the T0 batch first, then the yield report, then the T2 batch. W4 finalization F1. Strict macro-order, no pipelining of deletions under unfinished objections, same reasoning as the emdash sibling: the design favors reviewable correctness over wall time (signposts n2, no speed goal). Total 11 units including F1.
- D3 — Tier membership measured at planning (30-day window since 2026-11-04): T0 = the 8 R-flagged files. T1 (changed five or more times in 30 days and never red) is EMPTY: the three files with >=5 touches in window (`chain-recorded-audit` 5, `chain-capture-private-browser` 5, `body-binding` 5) are all R-flagged already — they went red, so they fail the never-red clause. Verified by `git log --since=2026-11-04` counts over all 39 files at planning. T2 = the remaining 31 files. Ordering is history-driven exactly as the design states: history sets order, never the verdict.
- D4 — Verdict reason codes, the brief's list as tokens: `DUP` (duplicate of a named test), `CAUGHT` (a kept end-to-end test catches the same defect), `TEXT` (all asserts are text checks on framework files), `GONE` (tests a deleted part), `NOFAIL` (cannot fail), `KEEP` (kept, naming the outcome it guards). Delete verdicts are `DUP`/`CAUGHT`/`TEXT`/`GONE`/`NOFAIL`; `KEEP` is keep.
- D5 — Verdict table format, one file per audit unit at `<leaf>/implementation/verdicts/<unit>.md` (worker-written, absolute path write, never committed — `issues/` artifacts live only in the registered checkout). Per owned file: one `## file: <repo path> inventory: <n>` header where `<n>` is the live case count the worker enumerates (chainTest files register one bun `test()` per chainTest call — count them), followed by `- case: <exact test title>` inventory lines, then per-case `- verdict: <case title> | code: <CODE> | reason: <one line>` rows, extended with `| catcher: <path>` for DUP/CAUGHT, `| plant: <run-check log path>` where a plant was required, `| risk: <area>` when the case touches login and access, money and spend, data loss or an outside service, `| objection: <text> | answer: <text>` filled by the objection pass, `| fix: <cause one-liner>` for cause-fixed R-file cases. All-keep files additionally carry `- batch-objection: <text>` and `- batch-answer: <text>` lines. Whole-file uniform verdicts still enumerate every case row. `| resources: browser|server|build` is annotated on the file header line for survivors starting any of those (input for `verify-root-collapse` serial membership, wiring fork). Known at planning: the chainTest files spawn sequential child `bun test` processes but no browser/server of their own; `run-fixture-network.ts` pipelines render through the fixture renderer (build-like); workers correct annotations as they audit.
- D6 — Catcher stability: a `DUP`/`CAUGHT` verdict may name as its catcher only (a) a case inside the same file, (b) a case inside a file in the same audit unit, (c) a protected file (`chain-recorded-audit`, `chain-evidence.test`, `chain-capture-private-browser`, `chain-evidence-replay`, `site-design-chain`, `chain-timeout`, `v2-close-order`), or (d) the kept spine `homepage-chain-spine.test.ts` (owned by the merged satellite-spine-trim leaf, trimmed to kept outcomes S/H — never deletable by any test-cuts leaf). Catchers must never be cross-unit unprotected files (emdash implementation note 2026-12-04, adopted). A case whose only catcher is an unprotected file outside its unit stays KEEP with the note recorded — deletion unproven is worse than a kept garbage candidate. Executors re-verify the catcher still exists at execution time; a broken citation returns a mismatch instead of deleting.
- D7 — Plant procedure (A2), required exactly for: every `DUP`/`CAUGHT` delete, and every delete of a case the auditor marks `| risk:` (login and access, money and spend, data loss, or an outside service — for this leaf concretely: the domain-purchase and deploy-preflight steps of the fixture network are the money/outside-service surfaces; ledger overwrite and evidence deletion paths are the data-loss surface). Not required for `TEXT`/`GONE`/`NOFAIL` deletes. Plant shape: a real defect in the product source or harness input the case exercises, applied in a scratch copy, never committed. Scratch: `rsync -a --exclude=node_modules --exclude=.git <leaf worktree>/ <scratch>/` plus a `node_modules` symlink, `git init` + one base commit, `AKROGON_BASE=HEAD` where the test reads it. Scratch root per unit: `/home/ivan/.akrogon/scratch-satellite-audit-<unit>`. Evidence per plant: (a) the deleted-candidate test red under the plant by exact invocation `bun test --isolate ./<path>` (chainTest cases via `-t <exact title>` — one case at a time since each chainTest case spawns the whole pipeline), (b) the named catcher red under the same plant, (c) a control green of the deleted candidate on the pristine base after `git checkout -- .`. Batch planting: several deletes sharing one defect share one plant only when the same defect genuinely exercises each case. Cost control matters here: chain replay cases are expensive (tens of seconds each); prefer one defect per file that its cases genuinely share. All runs through `akrogon run-check --name plant-<file>-<n> -- ...`.
- D8 — Objection pass (A3): three objection units mirroring the audit units 1:1 (O1 = U1's tables, O2 = U2's, O3 = U3's). The objection worker is a different agent than the batch's auditor. Per delete verdict it records either a substantive challenge with evidence or a concurrence line stating what it verified; per all-keep file it challenges the weakest keep (`batch-objection`/`batch-answer` lines). Rubber-stamping is a reviewable defect: each objection names what it read (file, lines, git log, or a re-run command). The answer cites evidence — history row, plant output, or a fresh re-run — or reverses the verdict to KEEP with the objection as the recorded reason. Reversed verdicts need no plant.
- D9 — R-file handling and cause fixes (A5): within every audit unit the R files are read, diagnosed and verdicted BEFORE the unit's T2 files; U1 and U3 both start work in wave 1 so every R file is in flight first. Five of the eight R files are C-protected (`chain-recorded-audit` R9, `chain-evidence` R3, `chain-capture-private-browser` R2, `chain-evidence-replay` R1, `site-design-chain` R1) — they can never be deleted, so their only outcomes are cause-fix or diagnosed-keep. The other three (`rework-content-review` R2, `body-binding` R1, `run-fixture-network` R1) may be deleted under the normal rules; any case not deleted gets its rescue cause diagnosed and fixed. Cause diagnosis input: `akrogon flaky` rows (consulted at planning — the heavy repeat offenders are `chain recorded audit` cases rescued 7-8x on 2026-11-25/12-01/12-02, `recorded replay` rescued 8x on 2026-12-02, `site-design chain stages` cases rescued 1-2x), the file's `git log` since 2026-11-12, and whether the satellite-spine-trim R2 silent-skip loudening (merged `9856b47e43`, 2026-12-04) already addresses the mechanism. A rescue whose cause is already fixed by the merged spine-trim commits is recorded as such with the two commits named — no new fix; the rescue rows predate the trim (measured at planning: all chain-rescue rows are 2026-12-02 or earlier, the trim landed 2026-12-04). Fresh flaky rows after the trim date on the same cases mean the fix did not take and the cause is re-diagnosed. Fixes land in the owning test, helper or product source with the failure shown under the forced cause and gone after, run-check citations recorded. Fix edits outside owned test files are confined to test helpers under `test/` and the product lines the verdict row names.
- D10 — Protected list inside this leaf (A4): `chain-recorded-audit.test.ts`, `chain-evidence.test.ts`, `chain-capture-private-browser.test.ts`, `chain-evidence-replay.test.ts`, `site-design-chain.test.ts`, `chain-timeout.test.ts`, `v2-close-order.test.ts` (all C), plus the kept spine `homepage-chain-spine.test.ts` (not on this leaf's list — never edited here). Byte-unchanged on the leaf diff except recorded A5 cause fixes. No walk-control replay, step-bench or renderer-sweep files exist in this leaf's areas (verified at planning by the owned-file list).
- D11 — Deletion executor X (one unit): re-verifies at execution time that each verdict table's case enumeration matches the live file (stale rows return a mismatch instead of blind deletion). Deletes whole files whose every case is a delete verdict; edits surviving files removing individual delete-verdict cases, running each edited file green after with expect counts dropping exactly by the removed cases. Order inside X: (1) T0 files first (`rework-content-review`, `body-binding`, `run-fixture-network` — protected R files never deletion candidates), (2) the A7 yield report written and committed, (3) T2 files. Never touches protected files, `package.json`, or fixture folders outside F1's sweep (D14).
- D12 — `package.json` runner verdicts (A6), recorded in the final table by F1 with evidence from the audit tables. Owned surface decided at planning by the ownership rule (lines running only leaf files, or custom runners whose script path lies in the leaf folder): `test:satellite-fixture-network` (custom runner `run-fixture-network.ts`, lives in the leaf folder, in `framework:verify:cheap`), `test:satellite-ledger-write-paths`, `test:satellite-ledger-instructions`, `test:satellite-ledger-concurrency` (single-file lines running only leaf files — verified at planning they appear in NO verify lane and no test asserts them: they are unwired script lines whose files still run inside `test:satellite-network`, prime double-run candidates under correction B2/B3), `test:satellite-network` (the directory scan over the leaf folder — it also runs the spine `homepage-chain-spine.test.ts`, so it does not run "only" leaf files; verdict recorded but the line is expected to survive as written per wiring 2a). Excluded as not owned: `chain-evidence:capture`, `replay:satellite-update`, `replay:satellite-cadence` (capture/replay entry points, not test runners), `test:satellite-network-blueprint` and `test:satellite-network-paths` (runner script paths outside the leaf folder — workflow/hooks areas). Before any script line goes, grep tracked tests for its name; a reader in another leaf's list means the line stays for `verify-root-collapse` (design verbatim). A cut line's lane token goes with it; deletion of every file a line scans means the line goes too. Survivors stay exactly as written (wiring 2a, forecloses converting to bun test).
- D13 — Fixture rule: this leaf never trims `fixture-network/`, `fixture-network-bookstore/`, `three-theme-network/` — the spine leaf trimmed the first and no audit brief assigns the others to this leaf (shared fixture rule: trimmed only by the leaf it is assigned to; no audit design assigns any of these). What this leaf does: files orphaned BY THIS LEAF'S OWN DELETIONS are deleted in F1's final sweep, proven by a fresh whole-repo `git grep` showing no surviving reader and a deletion run over every tracked test that reads the folder (green before/after the deletion). `fixtures/` (frozen-configs, blueprint-integration-fixture) readers: cross-leaf grep at planning shows `fixtures/` paths referenced by hooks tests — subfolder-level ownership decided per subfolder at execution time by reader analysis; orphan candidates only ever deleted when zero readers remain. `fixture-network-bookstore` is read by `arch-discover-providers/test/build-providers.test.ts` outside this leaf and `three-theme-network` by `hooks/tests/record-topic-ownership.test.ts` outside this leaf (grep at planning) — files read by those survivors are never deleted here regardless of this leaf's deletions.
- D14 — 512 KB scan (A6): at planning the leaf test root holds zero tracked files over 524,288 bytes (probe run below, green). F1 reruns the scan at implement end over `test/`-family paths the leaf owns or assigned folders. Largest observed candidate: `fixture-network` tree total 7.1 MB in aggregate but no single file over 512 KB (post-spine-trim state). No exception-list report to `verify-root-collapse` is expected.
- D15 — Trailer generation by script (A8): F1 generates `Test-Change` trailer lines with one python invocation reading the verdict tables: for each deleted or edited test-classified path (akrogon `test-files.ts` semantics: segment in `test/tests/fixtures` or `*.test.*`/`*.spec.*` basename — includes fixture files deleted under `test/` trees), emit `Test-Change: <exact repo path> <code> — <short reason citation>`. Deletion commits are per-batch inside X (T0 commit, T2 commit(s)); each carries the trailers for exactly the paths it touches. F1 verifies coverage with `git log --format=%(trailers:key=Test-Change,valueonly,unfold)` set-compared against executor-touched paths. Batch trailer commits as empty commits are acceptable for mass fixture deletions (satellite-spine-trim pattern, its line 147).
- D16 — No new permanent test is written anywhere in this leaf. Every done-criterion is proven by records of direct command invocations (the verdict-table completeness parser run as `python3` over a `$TMPDIR` copy, `git diff` path-scoped reads, `git log` trailer extraction, `bun test` file invocations, the size scan), exactly as the emdash sibling's D16 established for this leaf family. The completeness parser validates record keys and reference resolution only; it asserts nothing about verdict correctness (model choice, read by B). R-file cause fixes prove by fail-before/pass-after records on existing tests, never new files.
- D17 — Orphaned non-test helpers: `chain-test.ts`, `chain-evidence.ts`, `chain-font-fixture.ts`, `run-fixture-network.ts` are not test files (not on the audit list, no Test-Change surface) but live in the leaf folder. If audit deletions orphan any of them entirely, the executor records the orphaning in the report; `run-fixture-network.ts` deletion belongs to the runner verdict (D12) — if `test:satellite-fixture-network` is cut AND no surviving test imports the runner AND no recording stamp names it as capture command, the runner is deleted with it (leaf architecture: a `run-*`-family runner whose last reading test this leaf deletes). `homepage-chain-spine.test.ts` imports `run-fixture-network.ts` — the spine survives, so the runner is expected to survive as import-target even if its script line is cut. The audit decides.
- D18 — Docs: the only affected doc is `fixture-network/README.md` — IF the executor deletes fixture files it names, the README's statements are corrected in the same commit (it is the fixture tree's inventory doc and a false inventory is worse than an ownership nicety; the spine leaf is merged). No other agent or human doc is affected: SKILL.md files describe product behavior, not test inventory; no owned test is a doc-linked proof. F1 greps `README.md` and the satellite-network workspace docs for any path it deletes.
- D19 — `chain-recorded-audit.test.ts` rescue events: the brief notes it holds 9 rescue events (R9). Its cases are protected, so the audit outcome is constrained to keep; the A5 work is diagnosis plus cause fix. At planning, `akrogon flaky` shows its heaviest rows on 2026-11-25 through 2026-12-02, all predating the spine-trim merge — D9's already-fixed reading applies pending the worker's verification.

## Read-first paths

1. This leaf's `design.md` — the 39-file list with flags, ownership rules, exclusions.
2. `issues/chart/lean-tests/forks/cut-rule.md`, `flaky.md`, `fixtures.md`, `wiring.md` verbatim sections inside `design.md` — the verdict rule, the plant rule, the fixture rules.
3. `.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` + `run-fixture-network.ts` — the trimmed spine's kept outcomes; what "kept end-to-end test" means here, needed for every CAUGHT verdict.
4. `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` — fixture tree inventory, step table, capture commands.
5. `.claude/workspaces/seo/satellite-network/test/chain-test.ts` — the chainTest self-respawn harness; how chain cases isolate, and why per-case plant invocation uses `-t`.
6. `issues/open/lean-tests/kept-spines/satellite-spine-trim/plan.md` — the kept-outcome decisions S2/S3/H8, the R1-R3 runner trims and D6 fixture trim, so audit verdicts never re-litigate what the spine leaf already cut or kept.
7. `package.json` verify lanes (`framework:verify:cheap`, `framework:core-lane-b`, `framework:verify:rest-*`) and the owned script lines of D12.
8. `.claude/hooks/tests/verify-on-demand.txt` and `.claude/hooks/tests/verify-aliases.test.ts` — the on-demand mechanism for surviving-but-unwired files (this leaf currently lists only the cf-pages smoke entry).
9. `/home/ivan/Work/infra/akrogon/src/test-files.ts` — the trailer classification for fixture paths.
10. `learnings/LESSONS.md` — read at planning; relevant to workers: 2026-12-01 NODE_ENV leak into spawned builds (plant runs that build must strip/override NODE_ENV), 2026-09-13 `bun test` needs `./` prefix, 2026-10-16 no `git stash` in worker worktrees, 2026-11-01 plants must target a state a checker can verify from declared inputs, 2026-11-21 no `.rejects`/`.resolves` wrappers on browser-heavy async (chain replays).
11. `docs/reference-index.md` — grounding index; the satellite fixture spine entry (fixture-network README) is the leaf's one index-listed doc.
12. `issues/open/lean-tests/test-cuts/emdash-test-audit/plan.md` — sibling precedent for table format, plant discipline, parser shape.

## Needed interfaces

- `akrogon run-check --name <label> -- <cmd>` for every recorded run inside workers and seats.
- `akrogon flaky` (no flags) — retry history rows per test title; already consulted at planning.
- `bun test --isolate ./<path>` per-file invocation; `-t <exact title>` for single chainTest cases.
- `git worktree`-free scratch copies per D7.
- No credentials needed: `akrogon status satellite-chain-test-audit` prints no `Missing:` lines; the declared GOOGLE_OAUTH names are consumed only by live runners this leaf never executes. No paid launches anywhere in the leaf.

## File/criterion checklist — waves

Batch partition (computed at planning, cohesive by family, D1):

- U1 (wave 1) — chain replay family, 10 files, ~2,214 lines: `chain-recorded-audit.test.ts` (R9 C), `chain-evidence.test.ts` (R3 C), `chain-capture-private-browser.test.ts` (R2 C), `chain-evidence-replay.test.ts` (R1 C), `site-design-chain.test.ts` (R1 C), `run-fixture-network.test.ts` (R1), `chain-timeout.test.ts` (C), `chain-capture-font-gate.test.ts`, `chain-capture-refresh.test.ts`, `chain-design-close.test.ts`. Cause-fix owner for all chain-family A5 work.
- U2 (wave 1) — v2 lifecycle family, 9 files, ~3,206 lines: `rework-content-review.test.ts` (R2), `body-binding.test.ts` (R1), `v2-bindings.test.ts`, `v2-blocked-entry.test.ts`, `v2-close-order.test.ts` (C), `v2-entry-phases.test.ts`, `v2-parallel.test.ts`, `v2-resume.test.ts`, `update-cycle.test.ts`. Cause-fix owner for rework/body-binding A5 work. (update-cycle exercises the same v2 phase machinery; the line overage over the ~2,700 budget is accepted against splitting the catcher surface.)
- U3 (wave 1) — fixture-network artifact + ledger + config family, 20 files, ~2,581 lines: `fixture-network-bookstore.test.ts`, `phases-run-fixture-network.test.ts`, `topic-ownership-fixtures.test.ts`, `unit-outcomes-declared.test.ts`, `deployed-snapshot.test.ts`, `homepage-chain-review.test.ts`, `audit-ttl-reader.test.ts`, `client-target-url.test.ts`, `page-records.test.ts`, `pool-paths.test.ts`, `site-nav-routes.test.ts`, `three-theme-network.test.ts`, `ledger-schema.test.ts`, `legacy-config-compat.test.ts`, `satellite-ledger-cli.test.ts`, `satellite-ledger-concurrency.test.ts`, `satellite-ledger-core.test.ts`, `satellite-ledger-instructions.test.ts`, `satellite-ledger-write-paths.test.ts`, `satellite-tokens-modes.test.ts`. No R files; no C files.

Wait — file count check: U1 10 + U2 9 + U3 20 = 39. Verified against the design list at writing (python recount, zero missing, zero extra).

Wave schedule:

| Wave | Units | Content |
|------|-------|---------|
| W1 | U1, U2, U3 | audits + verdicts + plants + cause fixes (R files first inside each unit, D9) |
| W2 | O1, O2, O3 | objections mirroring U1/U2/U3 (D8) |
| W3 | X | deletions: T0 batch first, yield report committed, then T2 batch (D11) |
| W4 | F1 | runner verdicts and package.json edits, orphan-fixture sweep, 512 KB rescan, trailer verification, final yield totals, fold of report.md |

Dependencies: O1/O2/O3 need their mirror unit's complete table; X needs all objections; F1 needs X. Units inside one wave have disjoint owned paths (no file appears in two units — verified in the partition), no shared test resource (plants run in per-unit scratch roots; chain tests use `createTempProjectRoot` tmpdirs and the chainTest self-respawn isolates per process), and no unit consumes another same-wave unit's output. U3's 20 files are within the 8-25 design bound; its line count is low because the ledger/config files are small — worker budget holds.

### Audit unit content (each U)

Owns: its listed files' verdict tables and plant evidence; writes nothing in the worktree except the R-file cause fixes (D9). Steps: read R files first; read every owned file and the product source it exercises; enumerate live cases; check `git log` history rows and `akrogon flaky` rows per file; write the verdict table per D5 with resources annotations; run plants per D7; record everything through `akrogon run-check`. No deletion, no test edits beyond cause fixes, no `package.json`.

### Objection unit content (O1-O3)

Owns: objection/answer fields of its mirror verdict tables. Steps per D8. No worktree edits.

### Executor content (X)

Owns: deletion/edit execution of all delete verdicts. Steps per D11: re-verify live cases match the verdict inventory; T0 files (`rework-content-review`, `body-binding`, `run-fixture-network` — only their delete-verdicted cases/files) first; commit T0 batch with script-generated trailers; write the A7 yield report into `implementation/report.md` and commit; then T2 batch. `git rm` whole-delete files; edit surviving files removing delete-verdict cases; run each edited surviving file green after edit with expect-count comparison.

### Finalization unit F1

Owns: `package.json` owned script lines (D12), orphan-fixture sweep (D13), 512 KB rescan (D14), trailer generation verification (D15), runner-file orphan record (D17), README/doc grep (D18), final yield totals and fold of all verdict summaries into `implementation/report.md`.

Restart boundaries (slow-run leaf): verdict tables are durable outside git — a re-run of the pass re-delegates only units without a complete table; objection answers likewise; executor commits are idempotent by re-verification; scratch roots are disposable.

## Done-criterion proofs

All proofs are records of direct command invocations run on the committed leaf head at implement end, each through `akrogon run-check` (sizes: seconds unless noted). Rerun trigger for every proof: any new commit on the leaf touching the leaf areas — rerun on the new head.

### A1 — every case verdicted with reason code and one-line reason

- Model-choice reading recorded per the standing-design line: verdict correctness is the auditing model's choice, proven by nothing mechanical; the reviewing seat reads the tables. The record (the verdict tables) gets function checks only.
- Function proof command: the appendix parser (A1-parser below), recreated under `$TMPDIR` and run as `python3 <parser> <leaf>/implementation/verdicts`. Green condition at implement end: every listed file has a verdict-table section, verdict rows >= inventory cases, no case without a verdict, no verdict row naming a non-inventory case, no duplicate rows, codes in the fixed set, reasons non-blank, catcher/plant/objection/answer fields present where required, protected files carry only KEEP verdicts, all-keep files carry batch-objection/batch-answer. Product failure it catches: silent gaps in audit coverage or forged coverage; a delete verdict smuggled onto a protected file.
- Red-at-planning evidence, all three required shapes recorded against the canonical parser:
  - absence red: `check plan-probes-canonical: 0 implementation/check-plan-probes-canonical-1796416714265-2684066.log` — absence exit 1, `no verdict table section:` for all 39 files today.
  - deliberate-break red: same log — forge exit 1, a forged table with one of `chain-recorded-audit.test.ts`'s two inventory cases silently unverdicted fails naming the exact gap (`1 verdict rows < 2 inventory cases`, `inventory cases without verdict: synthetic case 1`).
  - positive control: same log — positive exit 0, `A1 COMPLETE: all 39 files verdicted`; a complete forged set passes, so the check is not unconditionally red. (An earlier probe iteration, `check plan-probes-batch`, additionally recorded the same absence and forge reds against the pre-canonical parser plus the A6 size scans; the canonical run above is the one of record. Probe directories under `$TMPDIR` are deleted after capture; only the logs remain.)
- Condition trace: the criterion's conditions are completeness (every case), valid codes, non-blank reasons — all enumerable states of the record, checked over the real artifact. No retained code path can violate them after the fact (the tables are static artifacts); a count over passing cases is never claimed. The forge probe is the temporary-edit red case for the completeness condition; it was discarded after capture and never committed. Size: seconds.

### A2 — plant records for DUP/CAUGHT and risk-area deletes

- Proof command: the parser validates `| plant:` fields exist on every DUP/CAUGHT delete row and every `| risk:`-marked delete row; the plant logs themselves are read by B (run-check paths cited in the tables). Product failure it catches: a redundancy delete with no demonstrated catcher — the exact failure mode the operator's rule exists against.
- Condition trace: "the planted defect makes the deleted test red and the named catcher red" is proven per plant by the run pair itself; the control-green after revert proves the plant, not drift, caused the red. These are recorded runs, not permanent tests — a violation cannot exist after the evidence is recorded. Size: minutes per plant batch (chain replay cases are the expensive ones — recorded as wall time in the report). Rerun trigger: none after recording (records), unless a verdict changes in objection.

### A3 — objection + answer per delete and per all-keep batch

- Proof command: parser check that every delete-verdict row carries `objection:`/`answer:` non-blank and every all-keep file section carries `batch-objection:`/`batch-answer:` lines. Function check on the record; the adversarial quality is B's read. Size: seconds.

### A4 — protected files byte-unchanged except recorded A5 cause fixes

- Proof command: `git diff $AKROGON_BASE...HEAD --stat --` over the seven protected paths — output empty or exactly the recorded cause-fix hunks, matched against the report's A5 table; plus `git diff --name-status` over the whole leaf showing no deletion lines for these paths; plus the parser's protected-file KEEP-only check (A1). Green at planning trivially; the implement-end record is the proof. Size: seconds.

### A5 — R files handled first, causes fixed with fail-forced/gone-after

- Proof: records in the report per R file: the diagnosis (including the already-fixed-by-spine-trim reading where it applies, D9), the forced-failure run (red) and the post-fix run (green), run-check citations. Mechanical check: parser-style validation that the A5 table has one row per R file with non-blank cause and both run citations (or the merged-fix citation). Whether the fix is the true cause is the model's choice, read by B. The order condition ("handled first") is proven by commit ordering: `git log --format='%ct %h %s' --reverse AKROGON_BASE..HEAD` showing T0 cause-fix/deletion commits preceding T2 deletion commits, plus the wave schedule itself. Size: minutes for the forced runs (chain replays); recorded as wall time.

### A6 — runner verdicts recorded; orphan fixtures gone; trims output-stable; nothing over 512 KB

- Proof commands: (a) the size scan — at planning green: `check plan-probes-batch: 0 implementation/check-plan-probes-batch-1796415698951-2056210.log` records zero files over 524,288 bytes under the leaf test root, and the deliberate-break scan over a scratch root holding a 600,000-byte blob fails as designed (scan exit 1), so the scan is not vacuously green. F1 reruns the same scan at implement end; (b) the F1 fixture deletion-run records where deletions happen: `bun test` invocations of every surviving reader file green before and after, plus the `git grep` showing no remaining reader; (c) runner verdict coverage: parser-style check that all five D12 lines have verdict rows in the final table with codes and reasons; (d) trim stability where any trim happens: the reading cases' output and expect counts before/after, recorded as paste pairs. Product failure caught: deleting a fixture a survivor reads (red test surfaces immediately in the deletion run) and silent fixture bloat regrowth (size scan). Size: seconds for the scan, minutes for the deletion runs. Exception path (a file that cannot go under 512 KB): reported to `verify-root-collapse` with its reader named — none expected (D14).

### A7 — yield report after the first batch

- Proof: the yield section exists in `implementation/report.md` with files/cases deleted, kept, fixed for the T0 batch, written after X's T0 commit and before its T2 batch — proven by report content plus commit ordering (`git log` sequence: T0 deletion commit → yield-report commit → T2 deletion commits). Mechanical: report-existence check by read, not script. Size: seconds.

### A8 — one Test-Change line per deleted or modified test file, script-written

- Proof command: `git log --format=%(trailers:key=Test-Change,valueonly,unfold) $AKROGON_BASE..HEAD` output set-compared (one python invocation) against the executor-touched and F1-touched test-classified paths from `git diff --name-status AKROGON_BASE...HEAD`, using akrogon `test-files.ts` semantics. Green condition: exact set equality. This is the identical extraction akrogon's merge gate enforces, so a pass here cannot fail there. The generation-by-script evidence is the python invocation recorded in the report. Size: seconds.

## Model-choice readings recorded under the standing-design line

- Verdict correctness per case (A1 substance): model's choice of the auditing worker; the record is the verdict table; function checks only; what stays unproven: whether each verdict is right — B reads tables, history rows and plant outputs.
- Objection quality (A3 substance): model's choice of the objecting worker; function checks only for presence and non-blankness.
- Cause-fix correctness (A5 substance): the diagnosis is a model judgment; the fail-before/pass-after runs (or the merged-fix citation) are the mechanical evidence.
- Runner verdicts (A6 substance): same reading as case verdicts.
None of these buy any paid call; the leaf has no paid or live run.

## Appendix: A1 parser (canonical text, write to `$TMPDIR` at implement end)

```python
import re, glob, sys, os
leaf = '/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-chain-test-audit'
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
            covered[cur] = {'inv': int(m.group(2)), 'cases': [], 'rows': [], 'file': path, 'batch_obj': False, 'batch_ans': False}
            continue
        if cur and re.match(r'^- batch-objection: \S', ln): covered[cur]['batch_obj'] = True; continue
        if cur and re.match(r'^- batch-answer: \S', ln): covered[cur]['batch_ans'] = True; continue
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
            if row['code'] != 'KEEP' and '| risk:' in ln and '| plant:' not in ln: errors.append(cur + ': risk-area delete row without plant: ' + row['case'])
            if row['code'] != 'KEEP' and '| objection:' not in ln: errors.append(cur + ': delete row without objection: ' + row['case'])
            if row['code'] != 'KEEP' and '| answer:' not in ln: errors.append(cur + ': delete row without answer: ' + row['case'])
protected = {f for f in listed if 'chain-recorded-audit' in f or 'chain-evidence.test' in f or 'chain-capture-private-browser' in f or 'chain-evidence-replay' in f or 'site-design-chain' in f or 'chain-timeout' in f or 'v2-close-order' in f}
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
    if f in protected:
        bad = [r['case'] for r in c['rows'] if r['code'] != 'KEEP']
        if bad: errors.append(f + ': protected file carries non-KEEP verdict: ' + '; '.join(bad[:3]))
    if len(c['rows']) and all(r['code'] == 'KEEP' for r in c['rows']):
        if not c['batch_obj'] or not c['batch_ans']:
            errors.append(f + ': all-keep batch without batch-objection/batch-answer')
if errors:
    print('A1 INCOMPLETE')
    for e in errors[:25]: print(' ', e)
    sys.exit(1)
print('A1 COMPLETE: all', len(listed), 'files verdicted')
```

## Notes for review

- N1 — The design's per-file "cases" counts were statically parsed; three files (`chain-evidence-replay`, `site-design-chain`, `site-nav-routes`) show 0 because their cases are registered through the `chainTest()` helper, not literal `test(` calls. Workers enumerate live cases at audit time; drift between design counts and live counts is expected and handled by inventory-at-audit-time.
- N2 — T1 is empty (D3): the ordering tiers collapse to T0-then-T2 for this leaf. The yield report's "first batch" is therefore the rescued-file batch exactly as the brief names it.
- N3 — `test:satellite-network` also runs `homepage-chain-spine.test.ts` (another leaf's file). The runner verdict is still recorded (D12) but the expected outcome is keep-as-written: the line is the scan spine+audit survivors run under, and wiring 2a says survivors are not rewritten.
- N4 — The three unwired `test:satellite-ledger-*` single-file lines are double-run candidates (their files run inside `test:satellite-network` too). Cutting them is NOT a deletion of coverage; but per correction B2/B3 the judgment belongs to the runner-verdict pass with the hygiene consideration recorded — no wiring test asserts these lines exist (verified at planning: `verify-aliases.test.ts` never names them), so cutting them breaks nothing mechanical.
- N5 — `chain-recorded-audit.test.ts` is R9 AND protected: protection wins, all rows keep; the A5 diagnosis is where the rescue budget gets repaid. If the diagnosis shows the rescues were the silent-skip mechanism the spine trim already fixed (D9), the fix is the citation, not new code.
- N6 — No conflict found between brief and design; design adds the ownership/exclusion architecture the brief implies. One recorded tension: the brief says fixtures "no surviving test reads are gone" while the shared-fixture rule forbids this leaf trimming folders assigned elsewhere — resolved per D13: this leaf deletes only what its own deletions orphan, in unassigned or solely-owned folders.
- N7 — U2 at 9 files / ~3,206 lines exceeds the ~2,700-line budget; accepted against splitting the v2 catcher surface, same reasoning as the emdash sibling's 3,792-line unit.

## Implementation notes

- 2026-12-06, check.fix A, F3: the satellite-ledger-instructions KEEP verdict was redone as TEXT with check-issue B's named evidence (design cut-rule 3a, wording/intent rule, regex-only case) and executed as a whole-file deletion; verdict table and runner notes updated in place. This changes no locked decision — it executes the brief's own verdict machinery on corrected input.

- 2026-12-05, check.repair B, F2: A1 uses the canonical appendix with only `if len(row['reason']) < 8` / `blank or trivial reason` replaced by `if not row['reason']` / `blank reason`, per brief A1 and standing design's nonblank-only record rule. Old inner parser red: review-b-reason-length. Corrected parser green on the same 39 inventories, and blank-reason/missing-verdict breaks red: repair-b-f2-record-parser-v2. Commands and full citations are in review-B.md. No other parser check changes.
