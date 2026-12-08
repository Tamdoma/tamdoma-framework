# Plan: satellite-plan-test-audit

Slot A, plan.synthesis, 2026-12-04. Delegated run (`implement: subagents`): audit units parallel up to 3 per wave, then objection units, then deletion units, then one finalization unit.

Standing design: `/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md`. Deletion follows its lines verbatim: a duplicate goes only after naming the test that still catches the same bug, shown by a planted defect; a batch is judged as a batch; verdicts are the model's choice of the auditing worker, recorded with reason code and evidence, read by the reviewing seat. No new test is written to prove an absence; every proof is a record (signposts 3a, akrogon #187 unlanded).

Prerequisite state verified at planning: `scripted-class-cut` merged, `verify-pin-unlock` merged (`.claude/hooks/tests/verify-on-demand.txt` exists on the head), `satellite-spine-trim` merged — all three `blocked-by` leaves are `phase: merged` in their state.yaml. All 57 listed files exist on the leaf head (21d21e649f, identical to `AKROGON_BASE`) with exactly 24,452 lines, matching the design. Leaf ownership overlap check: no file on this leaf's 57-file list appears on any other leaf design's list (parsed at planning against all test-cuts and kept-spines designs, zero overlaps).

## Decisions

- D1 — Worker batch size (open design question): units grouped cohesive by directory at a budget of about 2,200-3,000 lines per unit. Rationale (same as the sibling emdash leaf): an audit worker must read every line it verdicts plus the product source and history behind it; 3,000 test lines plus source is the upper end of one worker turn budget with evidence quality. Two exceptions: `network-plan.test.ts` (5,402 lines, C-flagged protected) is one unit alone — it is protected, so its audit is inventory plus keep verdicts, lighter per line than a deletable file; `dilutor-site-cap.test.ts` (257 lines) is a one-file tail, the T1 ordering constraint's remainder. Total 57 files, 24,452 lines, 11 audit units (6 T1 + 5 T2).
- D2 — Wave split (open design question): three macro-phases, mirroring emdash-test-audit D2. Phase 1 audit waves in the design's order — T0 rescued-by-rerun files first (this leaf has zero R-flagged files, verified against the design list), then T1 often-changed (>=5 touches since 2026-11-04, never-red per rescue records), then T2 the rest. Phase 2 objection waves mirroring the audit partition. Phase 3 deletion executor waves, then the finalization unit F1 alone. No pipelining of deletions under unfinished objections inside the same macro-batch; the design favors reviewable correctness over wall time ("no speed goal" n2). The yield report (A7) is written after the T1 macro-batch's deletions land (X1) and before the T2 executors start — T1 is the leaf's first batch since the rescued batch is empty.
- D3 — Tier membership at planning (30-day window since 2026-11-04, `git log` touch counts): T0 = zero files (no R flags in this leaf). T1 = the 13 files with >=5 touches: network-plan (46x), pool-parity (14x), build-pools (13x), site-draws-preview (11x), topic-facts (9x), build-providers (9x), page-records-e2e (8x), reject-branch (7x), run-satellite-update-replay.test (6x), arch-plan dilutor-fit (6x), appended-page-records-e2e (5x), topic-facts-snapshot (5x), editorial-identity-e2e (5x). T2 = the remaining 41 files (T1-U5+T1-U6 account for 2 of them). The never-red half of the T1 predicate is judged by each audit worker at audit time from `git log`/`gh` history and akrogon's rescue records (`akrogon flaky` output at planning shows no rescue entry for any leaf file since 2026-11-12 — consistent with zero R flags); a file proven red in the window still audits in its wave but the fact is recorded, per the design's "history sets order and protection, never the reason for a delete". Dilutor-site-cap is a T1 file inside a T1 tail unit (T1-U6): its 5 touches put it in T1 even though file count makes it a poor unit-mate anywhere else.
- D4 — Verdict reason codes, the brief's list as tokens: `DUP` (duplicate of a named test), `CAUGHT` (a kept end-to-end test catches the same defect), `TEXT` (all asserts are text checks on framework files), `GONE` (tests a deleted part), `NOFAIL` (cannot fail), `KEEP` (kept, naming the outcome it guards). Every verdict row carries one line of reason. `DUP`/`CAUGHT` rows name the catcher test or file. `network-plan.test.ts` rows are forced KEEP by protection (A4) — the audit still enumerates every case and names the outcome each guards, since that inventory feeds review and the collapse leaf.
- D5 — Verdict table format, one file per audit unit at `<leaf>/implementation/verdicts/<unit>.md` (worker-written, absolute path write allowed, never committed — `issues/` artifacts live only in the registered checkout). Per owned file in the unit: one `## file: <repo path> inventory: <n>` section where `<n>` is the live case count the worker enumerates, followed by `- case: <exact test title>` inventory lines (one per case) and then per-case `- verdict: <case title> | code: <CODE> | reason: <one line>` rows, extended with `| catcher: <path>` for DUP/CAUGHT, `| plant: <run-check log path>` where a plant was required, `| objection: <text> | answer: <text>` filled by the objection pass, and `| fix: <cause one-liner>` for cause-fixed cases (none expected — no R files). Whole-file uniform verdicts still enumerate every case row (the completeness check counts rows). Case-inventory edge case: `acceptance.test.ts` (629 lines) contains zero `test()` registrations — its assertions run at module scope; the worker inventories its assertion groups as named cases (the audit decides per group), or verdicts it as one whole-file case with code and reason; the table format supports either since inventory is worker-enumerated.
- D6 — Plant procedure (A2), required exactly for: every `DUP`/`CAUGHT` delete, and every delete of a case touching login and access, money and spend, data loss, or an outside service. Risk areas present in this leaf at planning: the decommission tests exercise teardown/data-loss behavior (`runTeardown`, worker hosting deletion); discard tests exercise refusals around destructive operations; nothing in this leaf exercises login or money directly — auditors re-judge per case. Not required for `TEXT`/`GONE`/`NOFAIL` deletes. Plant shape: a real defect in the product source or harness input the case exercises — chosen per case, recorded in one line — applied in a scratch copy, never committed anywhere. Scratch: `rsync -a --exclude=node_modules --exclude=.git <leaf worktree>/ <scratch>/` plus a `node_modules` symlink, `git init` + one base commit, `AKROGON_BASE=HEAD` when the test reads it. Scratch root per unit: `/home/ivan/.akrogon/scratch-satplan-audit-<unit>`. Evidence per plant: (a) the deleted-candidate test red under the plant, run by exact file invocation `bun test --isolate ./<path>` (Playwright specs via their script command), (b) the named catcher red under the same plant, (c) a control green of the deleted candidate on the pristine scratch base after revert (`git checkout -- .`). Batch planting: several deletes in one file that share one defect catch share one plant only when the same defect really exercises each case; otherwise one plant per defect. All runs through `akrogon run-check --name plant-<file>-<n> -- ...`.
- D7 — Objection pass (A3): five objection units mirroring audit units: O1 = T1-U1 + T1-U2, O2 = T1-U3 + T1-U4, O3 = T1-U5 + T1-U6 + T2-U1, O4 = T2-U2 + T2-U3, O5 = T2-U4 + T2-U5. The objection worker is a different agent than the batch's auditor. Per delete verdict in its covered tables it records either a substantive challenge with evidence or a concurrence line stating what it verified; per all-keep batch (a file with zero delete verdicts) it challenges the weakest keep. Rubber-stamping is a reviewable defect: each objection names what it read (file, lines, git log, or a re-run command). The answer cites evidence — history row, plant output, or a fresh re-run — or reverses the verdict (`verdict` row edited to KEEP with the objection as the recorded reason). Reversed verdicts need no plant. Objection units write the objection/answer fields into the same `<unit>.md` verdict tables; no copies are made.
- D8 — Deletion executors: three units (X1 for the T1 audit units' files, X2/X3 splitting the T2 files). Executors re-verify at execution time that the verdict table's case enumeration matches the live file (a unit whose audit evidence no longer matches the live file returns a mismatch for the stale rows instead of deleting blind). They delete whole files whose every case is a delete verdict, and edit files removing individual delete-verdict cases; protected files are never touched (D9). Executors never edit `package.json`, never delete shared fixtures (D11). A case edit in a file that itself survives carries no plant requirement beyond what the audit already recorded.
- D9 — Protected list inside this leaf (A4): `network-plan.test.ts` (C flag — caught a real defect). Byte-unchanged on the leaf diff except a recorded A5 cause fix (no R flags, so no cause fix is expected). Verified at planning: no walk-control replay files, no step-bench files (`.claude/workflow/scripts/lib/session-trace.ts`, `capture-seo-planning.ts`, `capture-website.ts` do not exist in this leaf's areas and no leaf file reads their inputs), no renderer sweep files, no kept-spine files in the leaf's list — the leaf files that read `fixture-network/` read it as input data only; the fixture tree itself is never edited, trimmed or deleted by this leaf (it belongs to the spine/chain leaves).
- D10 — A5 handling: vacuous. Zero files are R-flagged in this leaf's list. Recorded proof: the design list carries no R flag, and `akrogon flaky` rescue records since 2026-11-12 contain no leaf file case (checked at planning). The A5 report table is one line stating this, no cause fixes.
- D11 — Fixture rule: executors delete a fixture file only when the audit of the deleting tests plus a fresh whole-repo `git grep` shows no surviving reader anywhere in the repo. Known cross-leaf readers at planning: (a) `.claude/skills/write-satellite-content/test/verify-network.test.ts` (satellite-content-test-audit's file) reads `arch-discover-providers/test/fixtures/` — this leaf never deletes those files while that reader lives; (b) `.claude/workflow/scripts/fixtures/pilot-trials/` (2.7 MB) is read by LEAF files (provider-paths-cwd, topic-facts-snapshot, topic-ownership-check, dilutor-site-cap, site-draws-preview, topic-ownership-plan) AND by files outside every leaf list (`.claude/hooks/tests/satellite-trial.test.ts`, `satellite-trial-ledger.test.ts`, `write-satellite-publish-cadence/test/run-real-inputs.ts`, `run-satellite-live-replay.ts` itself). No leaf is assigned pilot-trials by any audit design — recorded as a gap for `verify-root-collapse`; this leaf never trims or deletes inside it. The shared-fixture deletion pass sits in F1: after all executor units land, F1 reruns the grep for fixture dirs the leaf's survivors still read, deletes orphan fixtures owned by this leaf (inside the five skill test dirs and `workflow/scripts/fixtures/satellite-update-replay/`), and records the deletion run over every tracked test that reads each folder (green before/after). No fixture inside the leaf's own dirs exceeds 512 KB today (size scan green at planning, recorded), so the fixture trim burden is orphan deletion only.
- D12 — `package.json` ownership, centralized in F1. The lines this leaf owns: `test:satellite-network-plan` (dir scan), `test:satellite-anatomy` (dir scan), `test:provider-discovery` (dir scan), `test:entity-identity` (dir scan), `test:satellite-update-discard` (dir scan), `test:satellite-network-decommission` (run-fixtures + dir scan), `test:satellite-shutdown-proof` (custom runner wrapper), `test:satellite-update-replay-fixtures` (single file, in no verify lane), `test:e2e:satellite-live-replay` and `test:e2e:satellite-update-replay` (both in no verify lane and absent from `verify-on-demand.txt` — wired nowhere, matching the U flags), `replay:satellite-update`, `replay:satellite-cadence` (custom runner invocations, in no verify lane). Executor verdict tables carry `| scriptline: <verdict>` annotations for the lines their files feed. F1 performs the edits: (a) a dir-scan line is cut only when its whole directory of leaf files is deleted — the lane token in `framework:verify:*` goes with it, verdict recorded; (b) surviving-but-unwired files are added to `.claude/hooks/tests/verify-on-demand.txt` when their script line is cut, per the verify-pin-unlock mechanism; (c) `replay:` lines and the two `test:e2e:` lines die with their runner/spec verdicts. Before cutting any script line F1 greps tracked tests for its name; a reader in another leaf's list means the line stays for `verify-root-collapse` (design verbatim).
- D13 — Custom-runner verdicts (A6): the leaf owns four custom runner scripts: `run-satellite-update-replay.ts` (replay:satellite-update), `run-satellite-cadence-capture.ts` (replay:satellite-cadence), `admin-satellite-network-decommission/test/shutdown-proof.ts` (test:satellite-shutdown-proof), `admin-satellite-network-decommission/test/run-fixtures.ts` (inside test:satellite-network-decommission). `run-satellite-live-replay.ts` is NOT leaf-owned (no package.json line runs it, no leaf test files it — `check-satellite-live-replay.ts` imports its types, and `.claude/workflow/scripts/lib/consumer-exclusions.ts` lists it): the two e2e spec files are verdicted on their own merits, but the runner itself stays untouched; the audit records a recommended disposition for the runner+spec pair in the report, never a deletion. Same standing for `check-satellite-live-replay.ts` and the `lib/satellite-trial*.ts` files: outside ownership, recorded not edited. Neither runner is a `run-*-proof.ts` (the no-proof cheap check is unaffected), and no recording stamp names any of them (grep at planning). Survivor runners stay exactly as written (wiring 2a). Runner verdicts use the same D4 codes, recorded in the verdict tables.
- D14 — The two Playwright spec files (`satellite-live-replay.spec.mjs`, `satellite-update-replay.spec.mjs`): both are U-flagged and their scripts are wired nowhere. Their execution requires evidence dirs written by `run-satellite-live-replay.ts` trials / `run-satellite-update-replay.ts` replay output over live network data — neither reproducible from committed inputs at audit time (pilot-trials snapshot holds `files/`, `manifest.json` and recordings, not dist trees with the spec's expected layout). Their audit verdicts rest on what they uniquely guard (status codes, links, 404, console cleanliness of replayed dist output) versus what the kept chain spine covers; the auditor reads the chain leaf's spine evidence before any CAUGHT verdict. If verdicted KEEP, F1 wires them per D12(b) into `verify-on-demand.txt` or leaves the line, per the verdict table — the scripts' current wired-nowhere state is itself recorded as a wiring finding in the report.
- D15 — Trailer generation by script (A8): F1 generates the `Test-Change` trailer lines with one python invocation reading the verdict tables: for each deleted or edited-by-executors test file (and each deleted fixture path under a `test/` or `fixtures/` segment, per akrogon `test-files.ts` classification), emit `Test-Change: <exact repo path> <code> — <short reason citation>` — one single line per file, never wrapped (lesson 2026-10-24). F1 pastes the generated block into commit messages mechanically. Deletion commits are per-executor-unit; each commit carries the trailers for exactly the files it touches. F1 verifies coverage with `git log --format=%(trailers:key=Test-Change,valueonly,unfold) AKROGON_BASE..HEAD` set-compared against the executor-touched paths.
- D16 — No new permanent test is written anywhere in this leaf. Every done-criterion is proven by records of direct command invocations (the verdict-table completeness parser run as `python3`, `git diff` path-scoped reads, `git log` trailer extraction, `bun test` file invocations, the size scan), exactly as the leaf family established (scripted-class-cut D9, emdash-test-audit D16). The completeness parser is a one-shot script over the report artifact, not machinery: it validates record keys and reference resolution only, and asserts nothing about verdict correctness (model choice, read by B).
- D17 — Serial members note for `verify-root-collapse`: survivors that start a browser, server or build are recorded per file in the verdict tables (`| resources: browser|server|build` annotation on the file header line) so the collapse leaf can decide serial membership by script. Known at planning: both `e2e/*.spec.mjs` (browser+server), `probe-source.test.ts` (server), `build-pools.test.ts`/`pool-parity.test.ts`/`provider-exclusion.test.ts` spawn pool builds, the e2e-family files (`page-records-e2e`, `editorial-identity-e2e`, `appended-page-records-e2e`, `one-client-link-e2e`) spawn bun processes, `run-satellite-*.test.ts` spawn replay runs. Workers correct this annotation as they audit.
- D18 — Docs: `.claude/workflow/AREA.md` and `.claude/workflow/scripts/fixtures/pilot-trials/snapshot/README.md` both document `run-satellite-live-replay.ts` trial commands. If (and only if) the audit outcome removes or rewires anything these lines describe, the doc line is edited in the same commit — F1 greps `AREA.md`, the pilot-trials READMEs and `.claude/README.md` for `run-satellite-live-replay`, `satellite-live-replay`, `satellite-update-replay` at execution time and records what it found. No other agent or human doc is affected: deleting tests does not stale skill docs, which describe product behavior not test inventory.
- D19 — Cross-unit catcher stability (carried forward from emdash implement notes, adopted at planning): a `DUP`/`CAUGHT` verdict may name as its catcher only (a) a case inside the same file, (b) a case inside a file in the same audit unit, (c) the protected `network-plan.test.ts` (never deletable), or (d) a file the citing unit itself audits and verdicts KEEP. Catchers must never be cross-unit unprotected files, because an independent unit may delete the cited catcher and collapse the redundancy proof. Executors re-verify the catcher still exists at execution time; a broken citation returns a mismatch instead of deleting.

## Read-first paths

1. This leaf's `design.md` — the 57-file list with flags, ownership rules, exclusions.
2. `issues/chart/lean-tests/forks/cut-rule.md`, `flaky.md`, `fixtures.md`, `wiring.md` verbatim sections inside `design.md` — the verdict rule, the plant rule, the fixture rules.
3. `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — the protected C-flag file; what "caught a real defect" means here (read its `git log` before auditing anything it could catch).
4. `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` — the trimmed spine fixture tree leaf files read as input; what CAUGHT verdicts may cite.
5. `.claude/workflow/scripts/run-satellite-update-replay.ts` + `run-satellite-cadence-capture.ts` — the two replay runners; what the workflow tests test and what stays live-only.
6. `.claude/workflow/AREA.md` and `.claude/workflow/scripts/check-satellite-live-replay.ts` — the live-replay web around the two U-flagged spec files.
7. `package.json` verify lanes (`framework:verify:rest-a/b/c/d`) and the twelve script lines of D12/D13.
8. `.claude/hooks/tests/verify-on-demand.txt` and the on-demand section of `.claude/hooks/tests/verify-aliases.test.ts` — the mechanism F1 uses for surviving-but-unwired files.
9. `/home/ivan/Work/infra/akrogon/src/test-files.ts` — the trailer classification for fixture paths.
10. `learnings/LESSONS.md` — read at planning; relevant to workers: 2026-12-01 NODE_ENV leak into spawned builds (plant runs that build must strip/override NODE_ENV), 2026-09-13 `bun test` needs `./` prefix, 2026-10-16 no `git stash` in worker worktrees, 2026-10-24 staged pool bytes drift sibling draws — a test staging pool bytes inside `fixture-network` or skill pools must revert them inside the arm, 2026-10-24 `Test-Change:` trailers parse only as single lines, 2026-11-12 grep a changed function across all `*.test.ts` and run every hit, 2026-11-19 read child bun test results via `--reporter=junit` not console lines, 2026-11-29 drift-locked plan values: `network-plan.ts` `checkDrift` halts on changed recorded entries — plants against plan logic must account for drift-locking.
11. `docs/reference-index.md` — grounding index; `.claude/workflow/AREA.md` is the linked workflow entry point (read, see item 6).

## Needed interfaces

- `akrogon run-check --name <label> -- <cmd>` for every recorded run inside workers and seats.
- `bun test --isolate ./<path>` per-file invocation; Playwright specs through their `package.json` script bodies.
- `git worktree`-free scratch copies per D6.
- No credentials needed: `akrogon status satellite-plan-test-audit` prints no `Missing:` lines; the declared GOOGLE_OAUTH names are consumed only by live capture paths this leaf never executes. No paid launches anywhere in the leaf.

## File/criterion checklist — waves

Batch partition (computed at planning, cohesive by directory, exact line counts):

- T1-U1: `arch-plan-satellite-network/test/network-plan.test.ts` — 5,402 lines, 1 file, protected. Own unit per D1.
- T1-U2: `arch-discover-providers/test/build-pools.test.ts` (1,321), `build-providers.test.ts` (796), `topic-facts-snapshot.test.ts` (90) — 2,207 lines, 3 files.
- T1-U3: `arch-plan-satellite-network/test/dilutor-fit.test.ts` (1,053), `site-draws-preview.test.ts` (820), `appended-page-records-e2e.test.ts` (762) — 2,635 lines, 3 files.
- T1-U4: `arch-discover-providers/test/pool-parity.test.ts` (1,697), `arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts` (524), `arch-define-entity/test/editorial-identity-e2e.test.ts` (422) — 2,643 lines, 3 files.
- T1-U5: `workflow/scripts/run-satellite-update-replay.test.ts` (686), `run-satellite-cadence-capture.test.ts` (359), `admin-satellite-discard/test/reject-branch.test.ts` (477), `arch-discover-providers/test/topic-facts.test.ts` (574), `arch-discover-providers/test/dilutor-fit.test.ts` (174) — 2,270 lines, 5 files.
- T1-U6: `arch-plan-satellite-network/test/dilutor-site-cap.test.ts` (257) — 1 file tail (T1 remainder).
- T2-U1: `arch-plan-satellite-network/test/init.test.ts` (1,239), `init-early-check.test.ts` (358), `one-client-link-e2e.test.ts` (70) — 1,667 lines, 3 files.
- T2-U2: `arch-plan-satellite-network/test/link-allocator.test.ts` (428), `schema-mapper.test.ts` (517), `slot-planner.test.ts` (139), `topic-ownership-plan.test.ts` (250), `about-titles-plan.test.ts` (82), `artifact-contracts.test.ts` (208) — 1,624 lines, 6 files.
- T2-U3: `arch-discover-providers/test/about-titles.test.ts` (185), `path-scope.test.ts` (112), `probe-source.test.ts` (100), `provider-exclusion.test.ts` (301), `provider-paths-cwd.test.ts` (183), `provider-paths.test.ts` (237), `topic-ownership-absent.test.ts` (87), `topic-ownership-check.test.ts` (105), `topic-ownership.test.ts` (581) — 1,891 lines, 9 files.
- T2-U4: `arch-differentiate-satellite-anatomy/test/acceptance.test.ts` (629), `contact-fallback.test.ts` (55), `maps-read.test.ts` (191), `provider-contract.test.ts` (208), `question-records.test.ts` (239), plus `arch-define-entity/test/about-title-catalog.test.ts` (80), `business-name-pool-input.test.ts` (27), `business-name.test.ts` (139), `generate-persona.test.ts` (437), `select-identity.test.ts` (228) — 2,233 lines, 10 files.
- T2-U5: `admin-satellite-discard/test/body-binding-gate.test.ts` (123), `discard-update.test.ts` (138), `edge-cases.test.ts` (77), `intent-approve.test.ts` (255), `late-case.test.ts` (44), `refusals.test.ts` (160), `restart.test.ts` (100), `admin-satellite-network-decommission/test/delete-worker-hosting.test.ts` (250), `link-resolution.test.ts` (193), `shutdown-proof.test.ts` (23), `workflow/scripts/e2e/satellite-live-replay.spec.mjs` (113), `e2e/satellite-update-replay.spec.mjs` (47), `fixtures/satellite-update-replay/fixtures-verify.test.ts` (100) — 1,623 lines, 13 files. The satellite lifecycle unit: discard, decommission, replay specs and replay fixtures, where the D14 runner/spec judgment lives.

T1 total 15,414 lines / 16 files; T2 total 9,038 lines / 41 files.

Wave schedule:

| Wave | Units | Content |
|------|-------|---------|
| W1 | T1-U1, T1-U2, T1-U3 | audit + verdicts + plants |
| W2 | T1-U4, T1-U5, T2-U1 | audit + verdicts + plants |
| W3 | T1-U6, T2-U2, T2-U3 | audit + verdicts + plants |
| W4 | T2-U4, T2-U5, O1 | audit finish + objections on T1-U1+T1-U2 |
| W5 | O2, O3 | objections on T1-U3+T1-U4 (O2) and T1-U5+T1-U6+T2-U1 (O3) |
| W6 | O4, O5, X1 | objections on T2-U2+T2-U3 (O4) and T2-U4+T2-U5 (O5); X1 executes T1 deletions (needs O1+O2+O3, disjoint from T2 tables) |
| W7 | X2, X3 | T2 deletions (X2: T2-U1+T2-U2 files; X3: T2-U3+T2-U4+T2-U5 files) |
| W8 | F1 | package.json edits, shared-fixture sweep, trailer-script verification, final yield totals, final fold of report.md |

Dependencies: O1 needs T1-U1+T1-U2 (W1); O2 needs T1-U3+T1-U4 (W1-W2); O3 needs T1-U5 (W2), T1-U6 (W3), T2-U1 (W2); O4 needs T2-U2+T2-U3 (W3); O5 needs T2-U4+T2-U5 (W4); X1 needs O1+O2+O3; X2/X3 need O3+O4+O5; F1 needs all executors. The yield report is written after X1 lands (end of W6) and before X2/X3 start (A7: T1 is this leaf's first batch — the rescued batch is empty). Units inside one wave have disjoint owned paths (verified in the partition — no file appears in two units; objection units own only table fields, disjoint by mirror), no shared test resource (plants run in per-unit scratch roots; tests use `mkdtempSync` scratch dirs and ephemeral ports — verified `probe-source` binds an ephemeral loopback port, decommission fixtures run inside `mkdtemp` roots), and no unit consumes another same-wave unit's output.

### Audit unit content (each T*-U*)

Owns: its listed files' verdict tables and plant evidence; writes nothing in the worktree. Steps: read every owned file and the product source it exercises; enumerate live cases (`bun test` inventory or source read — including module-scope assertion groups for `acceptance.test.ts`); check `git log` history rows per file; write the verdict table per D5 with resources annotations (D17) and scriptline annotations (D12); run plants per D6 for required verdicts; record everything through `akrogon run-check`. No deletion, no test edits, no `package.json`.

### Objection unit content (O1-O5)

Owns: objection/answer fields of its covered verdict tables. Steps per D7. No worktree edits.

### Deletion executor content (X1-X3)

Owns: deletion/edit execution of its batches' files. Steps per D8: re-verify live cases match the verdict inventory; re-verify cited catchers still exist (D19); `git rm` whole-delete files; edit surviving files removing delete-verdict cases; run each edited surviving file's `bun test` green after edit (expect-count comparison where cases were removed — count drops exactly by the removed cases, output otherwise unchanged); commit per unit with script-generated trailers (D15). Never touch protected files, `package.json`, shared fixtures, or anything outside the owned list.

### Finalization unit F1

Owns: `package.json` script lines, `.claude/hooks/tests/verify-on-demand.txt`, shared-fixture sweep inside leaf-owned dirs, yield report, trailer verification, runner/spec disposition records, doc-line edits per D18. Steps per D11, D12, D14, D15; write the A7 yield report (files and cases deleted/kept/fixed for the first macro-batch T1, written after X1 lands; totals updated at end) and fold all verdict tables' summaries into `implementation/report.md`.

Restart boundaries (slow-run leaf): any audit unit's verdict table is durable outside git — a re-run of the pass re-delegates only units without a complete table; objection answers likewise; executor commits are idempotent by re-verification; scratch roots are disposable.

## Done-criterion proofs

All proofs are records of direct command invocations run on the committed leaf head at implement end, each through `akrogon run-check` (sizes: seconds unless noted). Rerun trigger for every proof: any new commit on the leaf touching the leaf areas — rerun on the new head.

### A1 — every case verdicted with reason code and one-line reason

- Model-choice reading recorded per the standing-design line: verdict correctness is the auditing model's choice, proven by nothing mechanical; the reviewing seat reads the tables. The record (the verdict tables) gets function checks only.
- Function proof command: the appendix parser (A1-parser below), recreated under `$TMPDIR` and run as `python3 <parser> <leaf>/implementation/verdicts`. Green condition at implement end: every listed file has a verdict-table section, verdict rows >= inventory cases, no case without a verdict, no verdict row naming a non-inventory case, no duplicate rows, codes in the fixed set, reasons non-blank, catcher/plant fields present where required. Product failure it catches: silent gaps in audit coverage — a file or case never judged, or forged coverage.
- Red-at-planning evidence, all three required shapes recorded:
  - absence red: `check plan-a1-completeness-red: 1 implementation/check-plan-a1-completeness-red-1796416365414-2462523.log` — exit 1, no verdict table section for any of the 57 files (run against an empty directory).
  - deliberate-break red: `check plan-a1-forge-probe: 1 implementation/check-plan-a1-forge-probe-1796416416643-2661838.log` — a forged set with one of network-plan's 120 inventory cases silently unverdicted fails naming the exact gap (`119 verdict rows < 120 inventory cases`, `inventory cases without verdict: case 120`).
  - positive control: `check plan-a1-positive-probe: 0 implementation/check-plan-a1-positive-probe-1796416418856-2661975.log` — a complete forged set passes (`A1 COMPLETE: all 57 files verdicted`), so the check is not unconditionally red. Probe directories were deleted after capture; only the logs remain.
- Condition trace: the criterion's conditions are completeness (every case), valid codes, non-blank reasons — all enumerable states of the record, checked over the real artifact. No retained code path can violate them after the fact (the tables are static artifacts); a count over passing cases is never claimed. The forge probe is the temporary-edit red case for the completeness condition. Size: seconds.

### A2 — plant records for DUP/CAUGHT and risk-area deletes

- Proof command: the completeness parser validates `| plant:` fields exist on every DUP/CAUGHT delete row; risk-area delete rows carry `| risk: <area>` and the parser is extended at implement end to require `| plant:` on those too. The plant logs themselves are read by B (run-check paths cited in the tables). Product failure it catches: a redundancy delete with no demonstrated catcher — the exact failure mode the operator's rule exists against.
- Condition trace: "the planted defect makes the deleted test red and the named catcher red" is proven per plant by the run pair itself; the control-green after revert proves the plant, not drift, caused the red. These are recorded runs, not permanent tests — a violation cannot exist after the evidence is recorded. Size: minutes per plant batch (recorded as wall time in the report). Rerun trigger: none after recording (records), unless a verdict changes in objection.

### A3 — objection + answer per delete and per all-keep batch

- Proof command: parser check that every delete-verdict row and every all-keep file section carries `objection:` and `answer:` non-blank. Function check on the record; the adversarial quality is B's read. Size: seconds.

### A4 — protected files byte-unchanged except recorded A5 cause fixes

- Protected here: `network-plan.test.ts` only (D9).
- Proof command: `git diff $AKROGON_BASE...HEAD --stat -- .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — output must be empty, and `git diff --name-status` over the whole leaf showing no deletion line for the path. Green at planning trivially (no commits yet); the implement-end record is the proof. The check's sensitivity is structural — any byte change inside the leaf diff shows in `--stat`; no forge probe is meaningful beyond that since the command is one direct git invocation on the real boundary. Size: seconds.

### A5 — R files handled first

- Vacuous (D10): zero R-flagged files. Proof: one line in the report naming the zero count, plus the `git log`/`akrogon flaky` evidence read at planning. No command beyond the read. Size: seconds.

### A6 — runner verdicts recorded; orphan fixtures gone; trims output-stable; nothing over 512 KB

- Proof commands: (a) the size scan — green at planning over the leaf test roots (`check plan-a6-size-green: 0 implementation/check-plan-a6-size-green-1796416434336-2662946.log`) and shown red at planning under a planted 600 KB test-data file (`check plan-a6-size-red: 1 implementation/check-plan-a6-size-red-1796416435136-2663270.log`, `OVER 512KB: ...planned-size-probe.bin (614400)` — plant file removed and unstaged after capture, verified absent); same one-liner rerun green at implement end; (b) the F1 fixture deletion-run records: for each leaf-owned fixture folder, `bun test` invocations of every surviving reader file green before and after the deletion, plus the whole-repo `git grep` showing no remaining reader; (c) runner verdict coverage: parser check that all twelve D12 lines and the four D13 runners have verdict rows in the final tables; (d) trim stability where any trim happens: the reading cases' output and expect counts before/after, recorded as paste pairs. Product failure caught: deleting a fixture a survivor reads (red test surfaces immediately in the deletion run) and silent fixture bloat regrowth (size scan). Size: seconds for the scan, minutes for the deletion runs. The exception path (a file that cannot go under 512 KB with every reader passing) is reported to `verify-root-collapse` with its reader named — no such file exists in this leaf at planning.

### A7 — yield report after the first batch

- Proof: the yield section exists in `implementation/report.md` with files/cases deleted, kept, fixed for T1, written after X1 lands and before X2/X3 start — proven by report content plus commit ordering. Mechanical: report-existence check by read, not script. Size: seconds.

### A8 — one Test-Change line per deleted or modified test file, script-written

- Proof command: `git log --format=%(trailers:key=Test-Change,valueonly,unfold) $AKROGON_BASE..HEAD` output set-compared (one python `-c` invocation) against the executor-touched and F1-touched test-classified paths from `git diff --name-status AKROGON_BASE...HEAD`, using akrogon `test-files.ts` semantics (segment in `test/tests/fixtures` or `*.test.*`/`*.spec.*` basename). Green condition: exact set equality. This is the identical extraction akrogon's merge gate enforces, so a pass here cannot fail there. The generation-by-script evidence is the python invocation recorded in the report. The single-line shape is enforced by construction (D15) per the 2026-10-24 lesson. Size: seconds.

## Model-choice readings recorded under the standing-design line

- Verdict correctness per case (A1 substance): model's choice of the auditing worker; the record is the verdict table; function checks only; what stays unproven: whether each verdict is right — B reads tables, history rows and plant outputs.
- Objection quality (A3 substance): model's choice of the objecting worker; function checks only for presence and non-blankness.
- Runner and spec dispositions (A6/D13/D14 substance): same reading as case verdicts.
None of these buy any paid call; the leaf has no paid or live run.

## Appendix: A1 parser (canonical text, write to `$TMPDIR` at implement end)

```python
import re, glob, sys, os
leaf = '/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-plan-test-audit'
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

- N1 — Design count vs live tree: the design's per-file line annotations match the live tree exactly at planning (24,452 lines, 57 files). Case-count annotations total approximately 500; workers enumerate live cases at audit time; drift between design counts and live counts is expected and handled by inventory-at-audit-time.
- N2 — `acceptance.test.ts` has zero registered `test()` cases; its assertions execute at module scope, so a failing assert fails the file load. Whether module-scope asserts are `NOFAIL`-adjacent or genuine guards is the auditor's per-group judgment, inventory enumerated per D5.
- N3 — Both e2e spec scripts and both `replay:` lines are wired nowhere (no verify lane, not in `verify-on-demand.txt`). This leaf records the wiring finding and verdicts them; it does not silently delete or silently wire — the verdict decides, F1 executes, the collapse leaf owns final wiring.
- N4 — `run-satellite-live-replay.ts` and its satellite-trial web are outside leaf ownership; the audit of the two spec files cannot delete the runner. If the specs die, the runner becomes orphaned tooling — recorded for `verify-root-collapse`, not deleted here.
- N5 — The `pilot-trials` fixture folder (2.7 MB) has readers in hooks tests and `write-satellite-publish-cadence` outside every audit leaf; no leaf is assigned it. Gap recorded for `verify-root-collapse`; this leaf never trims it.
- N6 — `arch-discover-providers/test/fixtures/` is read cross-leaf by `write-satellite-content/test/verify-network.test.ts`; deletion runs must cover that reader or leave the files.
- N7 — No conflicts between brief and design found at planning; the design's "rescued tests first" order is satisfied vacuously (no R files), and the first-batch yield reads on T1.

## Implementation notes

(none yet)
