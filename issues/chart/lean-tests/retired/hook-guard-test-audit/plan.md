# Plan: hook-guard-test-audit

Slot A, plan.synthesis, 2026-12-05. Delegated run (`implement: subagents`): one rescue unit and audit units first, up to 3 per wave, then objection units, then deletion executors, then one finalization unit.

Standing design: `/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md`. A duplicate goes only after naming the test that still catches the same bug, shown by a planted defect. A batch is judged as a batch. A test guarding a real past regression stays. Verdicts are the auditing worker's model choice, recorded with code and evidence and read by the reviewing seat. No new permanent test is written. Every proof is a record (signposts 3a, akrogon #187 unlanded).

Prerequisites verified at planning: `scripted-class-cut` and `verify-pin-unlock` are `phase: merged`. `.claude/hooks/tests/verify-on-demand.txt` exists on the head. Leaf head = `AKROGON_BASE` = `4445b4bcc4`. All 77 listed files exist with exactly 16,162 lines, every per-file count matching the design. No listed file appears on another leaf design's list (name scan over every `lean-tests/*/*/design.md`: only substring hits such as `paths.test.ts` inside longer names, and `blueprint-resolution.test.ts` cited as a wiring example in `verify-pin-unlock`). `akrogon status hook-guard-test-audit` prints no `Missing:` line, and the design names no credential. No paid or live launch exists anywhere in this leaf.

## Decisions

- D1 — Batch size (open design question). Audit units hold 8 to 15 files and about 2,100 to 2,900 lines, grouped by subject so one worker reads one product area. The two first-batch units are smaller by design: R1 holds the 2 rescued files because A5 orders them first and R1 also does a cause fix, and T1-U1 holds the 4 often-changed never-red files because they are the whole tier. Padding either with later-tier files would blur the A7 first-batch yield. Total: 8 audit units (R1, T1-U1, T2-U1…T2-U6).
- D2 — Wave split (open design question). Audit waves follow the design order: rescued (R1), then often-changed never-red (T1-U1), then the rest. Objection units mirror audit units and run after them. Executors run after their objections. The first batch (R1 + T1-U1) gets its own objection unit O1 and executor X1 early, so the A7 yield is written after X1 and before X2 starts. F1 runs last, alone. "No speed goal" (signposts n2) favors this order over pipelining.
- D3 — Tier membership at planning. R: `unit-verdict-blocks.test.ts` (rescue records: 9 rescues of `T-H`, last 2026-11-25) and `git-ops.test.ts` (1 rescue of `gitStageFiles: timeoutMs is honored and failures never throw`, 2026-11-29), read from `akrogon flaky`. T1 (5+ touches since 2026-11-04 by `git log`, no `akrogon flaky` entry for any case title): `handoff-inputs-checked`, `path-security`, `scan-section-shape-alignment`, `typed-entry` (5 each). `unit-verdict-blocks` has 9 touches but is R. All other 71 files are T2. History sets order and protection only, never the reason for a delete.
- D4 — Reason codes, the brief's list as tokens: `DUP` (duplicate of a named test), `CAUGHT` (a kept end-to-end test catches the same defect), `TEXT` (all asserts are text checks on framework files), `GONE` (tests a deleted part), `NOFAIL` (cannot fail), `KEEP` (names the outcome it guards). Every row carries one line of reason. Code meanings, fixed from the sibling leaf's review (satellite-plan-test-audit review-B F1, F2, F4):
  - `NOFAIL` means no product change can turn the case red on the live contract. A case that is red or broken because its harness drifted is not `NOFAIL`: it is repaired as an outdated expectation or kept.
  - `DUP`/`CAUGHT` premises are checked against the real inputs (same seeds, same config, same code path), not assumed.
  - `TEXT` covers every case whose asserts all read framework source or docs as strings, product source included. A text assert inside a behavior case does not make the case `TEXT` (cut-rule 3a).
  - A case that is a walk-control hook test (waits for lean-walk-control, cut-rule 2a) is `KEEP` with reason "waits for lean-walk-control" plus the outcome it guards.
- D5 — Verdict record format. One file per audit unit at `<leaf>/implementation/verdicts/<unit>.md`, written by the worker, never committed. Per owned file: a header `## file: <repo path> inventory: <n>`, then one `- case: <exact test title>` line per live case, then one `- verdict: <case title> | code: <CODE> | reason: <one line>` row per case. Optional fields on the same row: `| catcher: <path>` (`DUP`/`CAUGHT`), `| risk: <area>` (login and access, money and spend, data loss, outside service), `| plant: <run-check log path(s)>`, `| objection: <text> | answer: <text>` (filled by the objection unit), `| fix: <cause one-liner>`, `| scriptline: <package.json script name>`. A file with no delete verdict carries one `- objection: <text> | answer: <text>` line for its all-keep batch. Template literals or dynamic titles are inventoried as written in source (for example `${c.batch} ${c.kind}`), and a parameterized group counts as one case per `test(` call. Each file header may carry `resources: browser|server|build|spawn` for `verify-root-collapse` serial membership. Runner verdicts use `## runner: <path> inventory: 1` with one `whole runner` case. The checker in the appendix reads exactly this format.
- D6 — Plant procedure (A2). Required for every `DUP`/`CAUGHT` delete and every delete with a `risk:` field. Each case's auditor sets `risk:` per case; candidates at planning: `path-security`, `spec-sandbox-paths`, `secret-field-registry`, `skill-invocation-guard` (access), `effort-guard`, `effort-preflight` (spend), `git-ops`, `ensure-spec-exists`, `strategy-output-relocation`, `temp-project-root` (data loss), `browser-*` and `default-browser-policy` (outside service). The planted defect is a real defect in the product source or input the case exercises, chosen per case and stated in one line. Scratch: `mkdir <scratch> && git -C <leaf worktree> archive HEAD | tar -x -C <scratch>`, symlink `node_modules`, `git init` with one base commit, so plants never see another unit's uncommitted work. Scratch root per unit: `/home/ivan/.akrogon/scratch-hgta-<unit>`. Evidence per plant, every run through `akrogon run-check --name plant-<unit>-<file>-<n>-<role>`: (a) the candidate case red under the plant (`bun test --isolate ./<path> -t '<title regex>'`), (b) the named catcher red under the same plant, (c) the candidate green on the reverted scratch. A risk-area case that cannot be made red by any plant cannot meet A2 and is kept (sibling check.fix F3: risk-area vacuous deletes are not allowed). Plant runs strip `NODE_ENV` (`env -u NODE_ENV`, lesson 2026-12-01) and always use the `./` path prefix (lesson 2026-09-13).
- D7 — Objection pass (A3). Objection units O1…O4 are separate agents from the auditors. For each delete row: a substantive challenge naming what it read (file lines, history, a rerun) or a concurrence stating what it checked. For each all-keep file: a challenge to the weakest keep. The answer cites evidence or reverses the verdict to `KEEP` (reversed rows need no plant). Objections are written into the same verdict file.
- D8 — Deletion executors X1…X3. Before deleting, each re-reads its files and checks the live case list still equals the verdict inventory, and that each cited catcher still exists (D11). A mismatch returns to A instead of deleting. Whole files are `git rm`'d only when every case is a delete verdict. Otherwise only the delete-verdict cases are removed, plus imports and helpers that become unused inside that file. Each edited surviving file runs `bun test --isolate ./<path>` through `akrogon run-check` before and after the edit, with pass count lower by exactly the removed cases and no new failure. Executors never touch protected files, `package.json`, fixtures or files outside their units. One commit per executor, with trailers from D13.
- D9 — Protected (A4): `validate-yaml-frontmatter.test.ts` (C flag) gets inventory and `KEEP` rows only and stays byte-unchanged. `unit-verdict-blocks.test.ts` gets `KEEP` rows only (brief: cause fix only, never a delete verdict). The step-bench file `.claude/workflow/scripts/lib/session-trace.ts` is imported by `writer-proof`, `motion-probe-judgment` and `video-intake-recordings` and must not change. `capture-seo-planning.ts` and `capture-website.ts` live under the ia-spine and client-voice-spine fixture trees, outside this leaf, and are not read by any listed file. No kept spine, walk-control replay or renderer sweep file is on the list. The skills:scan double run (`T-LIVE` plus `T-LIVE-CLI` in `scan-skill-shape.test.ts`, which spawns `scan-skill-shape.ts --json` and human mode, lines 526-540) is recorded `KEEP` on both runs as the brief locks. The scan scripts `skills:scan`, `sections:scan`, `scan-mojibake.ts` and `scan-context-loading.ts` stay. `sections:scan`'s second run in `scan-section-shape-alignment.test.ts` (`T05 CLI emits JSON`) is audited like any case.
- D10 — A5 handling, unit R1, first wave.
  - `unit-verdict-blocks.test.ts`, `T-H`: find the cause of the rescued failure and fix it in the owning test, its helper (`.claude/hooks/tests/harness/*`) or product source (`verification-gates`, `residue-triage`, `skill-completion`, `hook-state`). The failure logs of the 9 rescues are gone (the paths in `issues/verify-runs.jsonl` no longer exist), so the worker reproduces first: run `T-H` under the same conditions as `hooks:selftest` (`--isolate --parallel=8` with the full hooks dir), or reason from shared state (the triage store `readTriageProblems()`, the gate `always-fail`, cache resets, CLAUDE_PROJECT_DIR load order, lesson 2026-10-17). The proof is the forced cause: a temporary edit that makes the named cause certain turns `T-H` red, and after the fix the same forced condition leaves it green. Both runs are recorded through `akrogon run-check`. Only the cause-fix lines change in this file.
  - `git-ops.test.ts`, `gitStageFiles: timeoutMs is honored…`: the auditor chooses between delete under A2 (a plant with candidate and catcher red, and `risk: data loss` since it guards `index.lock` cleanup) or a cause fix with forced-cause proof like `T-H`. Its other 10 cases are audited normally.
  - If a cause cannot be found or forced, R1 returns that to A with what it tried. A records it as an open limitation in the report and the leaf does not claim A5 for that file.
- D11 — Catcher stability. A `DUP`/`CAUGHT` row may name as catcher only: a case in the same file, a file in the same audit unit that the unit verdicts `KEEP` for the cited case, a protected file (D9), or a kept spine or kept end-to-end test owned by a kept-spine leaf. Never an unprotected file in another unit, since that unit may delete it. Executors re-check that the catcher still exists.
- D12 — Fixtures and size (A6), unit F1 after all executors.
  - Assigned folders: `.claude/hooks/tests/fixtures/context-delivery/` (27 files, 4.1 MB) and `video-intake/` (25 files, 1.6 MB). Readers found by `git grep` at planning:
    - context-delivery: `context-delivery.test.ts` (this leaf), `context-delivery-recordings.test.ts` (shared-workflow-test-audit), `stop-refusal.test.ts` (reads `recordings/batch-slot/transcript.jsonl`), `subagent-stop-handler.test.ts` (reads `host-reminder-entry.jsonl`), and the script `.claude/workflow/scripts/check-context-acceptance.ts`.
    - video-intake: `video-intake-recordings.test.ts` (this leaf), `media-intake-spine.test.ts` (kept spine, reads two `verdict.json`), the script `.claude/workflow/scripts/record-mockup-video.ts`, and the capture script `video-intake/scripts/record.ts`.
  - Over 512 KB at planning: `context-delivery/recordings/new-site/transcript.jsonl` (935,078 bytes), `video-intake/recordings/quality-acceptable/child-transcript.jsonl` (626,877), `video-intake/recordings/quality-degraded/child-transcript.jsonl` (673,701).
  - F1 trims each to the entries readers use (fixtures 1a: compact tool-event files). It runs every reader before and after, through `akrogon run-check`, with pass count, `expect` count (from `--reporter=junit` assertion counts, lesson 2026-11-19) and output unchanged. For the two scripts it compares the outputs they write. A file that cannot be trimmed with every reader unchanged, and whose remaining reader waits for lean-walk-control or N1, is reported to `verify-root-collapse` with that reader named. A file that cannot be trimmed whose reader waits for neither is an open limitation recorded in the report, and A6 is not claimed for it.
  - Orphans: a fixture file inside the two folders, or one read only by a deleted case, is deleted when a fresh `git grep` over every tracked test and script finds no reader. F1 records the deletion run (every reader of the folder green before and after).
  - Recording stamps (`meta.json`, `README.md`) are not hand-patched (fixtures B5).
- D13 — Trailers (A8). One script, written by F1 from the appendix's trailer generator, reads the verdict files and `git diff --name-status` for a commit's paths. It prints one line per test-classified path (akrogon `src/test-files.ts`: a `test`, `tests` or `fixtures` segment or a `.test.`/`.spec.` basename; every path under `.claude/hooks/tests/` qualifies, fixtures and helpers included): `Test-Change: <path> <codes> — hook-guard-test-audit verdicts <unit>, <n> cases removed` for executor edits, `… A5 cause fix: <one line>` for R1's edits, `… fixture trim, readers unchanged` or `… orphan fixture, no reader` for F1. Each trailer is one unwrapped line (lesson 2026-10-24). R1, X1…X3 and F1 each run it before committing.
- D14 — `package.json` and wiring, centralized in F1. This leaf owns no whole script line. `hooks:selftest` runs the whole hooks dir and is shared with other leaves. If `blueprint-resolution.test.ts` is deleted, F1 removes only its path token from `test:wiring-checks` and its `--path-ignore-patterns` token from `hooks:selftest`, since a missing path breaks those commands. No other script changes. Before removing a token F1 greps tracked tests for it. `.claude/hooks/selftest-timings.json` is runner-written and not edited, following scripted-class-cut, which deleted hooks tests and left it.
- D15 — Custom runners (A6). Runners in this leaf's folder that are not files of another leaf: `scan-context-loading.ts` (`hooks:verify-libraries`) and `scan-mojibake.ts` (`hooks:verify-mojibake`) get `KEEP` as the brief locks. `test-satellite-network-paths.ts` (`test:satellite-network-paths`, in `framework:verify:rest-a`) is named by no other design. This leaf audits it under D4 and records the verdict. If the verdict is a delete, F1 removes the file, its script line and its lane token, after grepping that no other leaf's list or kept test reads it. `video-intake/scripts/record.ts` is the recording's capture command, not a `package.json` runner, and stays. Survivors stay exactly as written (wiring 2a).
- D16 — Docs. Docs naming a listed file today: `.claude/docs/validation.md` (`hooks-selftest-hermeticity`, `paths`, `spec-sandbox-paths`), `.claude/skills/_template/SKILL.md`, `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md` and `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md` (`unit-execution-lanes`), `.claude/hooks/tests/fixtures/audit-phase-inputs/ia.md` (`audit-phase-inputs`). F1 edits only a doc line that names a file this leaf deletes, in the same commit. `learnings/history/*` is history and is not edited. Otherwise no agent or human doc is affected: test deletions do not change product behavior that docs describe.
- D17 — No new permanent test (signposts 3a). Every criterion is proven by records of direct commands: the appendix checker over the verdict files, `git diff`, `git log` trailer extraction, `bun test` file runs and the size scan. The checker validates record shape and references only. It says nothing about whether a verdict is right.

## Read-first paths

1. This leaf's `brief.md` and `design.md`: the 77-file list, flags, ownership, exclusions, the cut-rule, flaky, fixtures and wiring decisions.
2. `issues/open/lean-tests/test-cuts/satellite-plan-test-audit/review-B.md`: the four Fixes on the sibling leaf (NOFAIL misuse, false DUP premise, risk-area vacuous delete, TEXT exception). D4 and D6 encode them.
3. `docs/reference-index.md`, then `.claude/hooks/AREA.md` (hooks entry point, how `hooks:selftest` runs).
4. `.claude/guides/testing.md`: test conventions.
5. `.claude/hooks/tests/harness/temp-project-root.ts` and `harness/index.ts`: the isolation every hooks test uses, the first suspect for `T-H`.
6. `.claude/hooks/tests/unit-verdict-blocks.test.ts:383-430` (`T-H`) and `git-ops.test.ts:124-147`.
7. `package.json` lines `hooks:selftest`, `test:wiring-checks`, `hooks:verify-libraries`, `hooks:verify-mojibake`, `test:satellite-network-paths`, `framework:verify:rest-a`, `framework:verify:cheap`.
8. `.claude/hooks/tests/verify-on-demand.txt`: the on-demand list (verify-pin-unlock).
9. `/home/ivan/Work/infra/akrogon/src/test-files.ts`: which paths need a trailer.
10. `learnings/LESSONS.md` lines read at planning and relevant here: 2026-09-13 (`./` prefix), 2026-09-26 (file order in a shared `bun test` process), 2026-10-16 (no `git stash` in worker worktrees), 2026-10-17 (multi-file failures from the CLAUDE_PROJECT_DIR load-order race: retry solo or `--isolate`), 2026-10-24 (single-line trailers), 2026-11-19 (read child results with `--reporter=junit`), 2026-12-01 (`NODE_ENV` leak into spawned builds), 2026-12-05 (a widened timeout through a property the callee never reads passes every check: relevant to the `git-ops` timeout fix).
11. `issues/verify-runs.jsonl` rows with `rerun.failures` naming `T-H` (9 rows): dates, leaves and sibling slow tests at rescue time. The logs themselves are gone.

## Needed interfaces

- `akrogon run-check --name <label> -- <cmd>` for every recorded run. `akrogon log <path>` to read one back.
- `bun test --isolate ./<path> [-t '<regex>']` per file, `--reporter=junit --reporter-outfile=<f>` where counts matter.
- `git -C <worktree> archive HEAD | tar -x -C <scratch>` for plant scratch copies (D6).
- `akrogon flaky` for rescue records.
- No credentials and no paid launches.

## Units and waves

Partition (computed at planning, every file in exactly one unit, line counts exact):

- R1 (2 files, 820 lines): `unit-verdict-blocks` (protected, cause fix), `git-ops`. Owns the cause-fix edits to these two files and the helper or product lines the fix needs.
- T1-U1 (4 files, 629 lines): `handoff-inputs-checked`, `path-security`, `scan-section-shape-alignment`, `typed-entry`.
- T2-U1 handoff and validators (15 files, 2,271 lines): `handoff`, `handoff-fit`, `handoff-input-contract`, `handoff-route`, `validate-handoff-fixtures`, `validate-handoff-schema-at-most-one`, `validate-handoff-schema-landing`, `validate-handoff-schema-variant-inputs`, `override-validator`, `recipe-validator`, `run-manifest-validator`, `frontmatter-fence-closure`, `validate-yaml-frontmatter` (protected), `validate-body-blocks`, `validate-partner-identity`.
- T2-U2 browser, context and transcripts (13 files, 2,409 lines): `browser-default-chain`, `browser-path-policy`, `browser-policy`, `default-browser-policy`, `motion-probe-judgment`, `context-delivery`, `context-embed`, `context-pages`, `writer-proof`, `video-intake-recordings`, `effort-guard`, `effort-preflight`, `log-facts-contract`. Holds both readers of the assigned fixtures that are on this list.
- T2-U3 registries and paths (12 files, 2,654 lines): `pack-manifest-shared`, `pack-registry`, `paths`, `rule-path`, `registry-path-normalization`, `skill-registry`, `subroutine-registry`, `spec-sandbox-paths`, `temp-project-root`, `content-path-matching`, `secret-field-registry`, `skill-invocation-guard`.
- T2-U4 blueprint routing and admission (11 files, 2,351 lines): `blueprint-resolution`, `apply-change-routes`, `direct-variant-route`, `analytics-preflight-election`, `activate-before-scaffold`, `admission-skill-catalog`, `thin-admission`, `strategy-output-relocation`, `custom-page-registration`, `satellite-config-gate`, `unit-execution-lanes`.
- T2-U5 engine, ledgers and small contracts (12 files, 2,139 lines): `ensure-spec-exists`, `audit-phase-inputs`, `backlink-run-identity`, `business-record-lane-delivery`, `engine`, `rule-pipeline-order`, `halt-signal`, `block-ledger`, `hash-canonical`, `posttool-read`, `formspark-offer-path`, `landing-writer-contract`.
- T2-U6 contracts, scans and page and parallel rules (8 files, 2,889 lines): `contracts-verify`, `scan-skill-shape` (skills:scan double run kept, D9), `hooks-selftest-hermeticity`, `page-assembly-fidelity-carrier`, `page-data-annotations-dispatch`, `page-line-contract`, `parallel-execution-rule`, `validate-parallel-execution`. Also audits the runner `test-satellite-network-paths.ts` and records `KEEP` rows for `scan-context-loading.ts` and `scan-mojibake.ts` (D15).

All paths are under `.claude/hooks/tests/` with suffix `.test.ts`.

| Wave | Units | Work |
|------|-------|------|
| W1 | R1, T1-U1, T2-U1 | R1: A5 cause fix and its proof, plus verdicts for both files. Others: audit, verdicts, plants. |
| W2 | O1, T2-U2, T2-U3 | O1 objects to R1 and T1-U1. Audits continue. |
| W3 | X1, T2-U4, T2-U5 | X1 deletes for R1 and T1-U1 and writes the A7 first-batch yield. Audits continue. |
| W4 | T2-U6, O2, O3 | O2 objects to T2-U1 and T2-U2, O3 to T2-U3 and T2-U4. |
| W5 | O4, X2 | O4 objects to T2-U5 and T2-U6. X2 deletes for T2-U1…T2-U4. |
| W6 | X3 | X3 deletes for T2-U5 and T2-U6. |
| W7 | F1 | Fixtures (D12), wiring (D14), runner deletion if verdicted (D15), docs (D16), final checker run, trailer check, size scan, final yield, report fold. |

Dependencies: O1 needs R1 and T1-U1. X1 needs O1. O2 needs T2-U1 and T2-U2. O3 needs T2-U3 and T2-U4. O4 needs T2-U5 and T2-U6. X2 needs O2 and O3. X3 needs O4. F1 needs X1, X2 and X3. Units in one wave own disjoint paths: audit and objection units write only their own verdict files and per-unit scratch roots. R1 is the only W1 writer in the worktree, and executors write only their own units' test files. No shared test resource: hooks tests build their own temp project roots, and plants run in per-unit scratch copies of committed HEAD (D6), so X1's commit in W3 cannot reach a W3 audit's plant. No same-wave unit reads another's output.

Restart boundaries: a verdict file with every section complete is durable outside git, so a rerun re-delegates only units without a complete file. Objection fields likewise. An executor re-verifies before deleting, so a rerun after a partial commit only redoes what is left. Scratch roots are disposable.

### Audit unit steps (R1, T1-U1, T2-U*)

Read each owned file and the product source it exercises. List the live cases. Read `git log` for each file and the fix history of each case it might guard (a case guarding a real past regression stays). Write the verdict file per D5. Run plants per D6 for every row that needs one. Write nothing in the worktree, except R1's cause fix.

### Objection unit steps (O1…O4)

Per D7. Write only objection and answer fields.

### Executor steps (X1…X3)

Per D8, commit with D13 trailers. X1 also writes the A7 yield section in `implementation/report.md`: files and cases deleted, kept and fixed for R1 and T1-U1.

### F1 steps

Per D12, D13, D14, D15, D16. Then run every proof below on the final head and fold the verdict summaries and the final yield into `implementation/report.md`.

## Done-criterion proofs

All proofs run on the committed leaf head at implement end through `akrogon run-check`. Rerun trigger for each: any new leaf commit touching `.claude/hooks/`, `package.json` or the verdict files.

### A1 — every case has a verdict, code and reason

- Model-choice reading (standing-design model-choice line): whether each verdict is right is the auditor's choice. No case holds an expected verdict. The reviewing seat reads the verdict files, history rows and plant logs at `<leaf>/implementation/verdicts/*.md` and `<leaf>/implementation/check-plant-*.log`. Unproven by anything mechanical: whether each verdict is correct.
- Record function check: `python3 <tmp>/hgta-records.py <leaf>/implementation/verdicts` (appendix). It passes when every listed file and the three runners have a section, case lines equal the inventory, every case has exactly one row, codes are in the fixed set and reasons are not blank. Failure it catches: a file or case never judged, or a row naming a case that does not exist. Size: seconds.
- Planning red and green (probe sets built from the live case titles, deleted after capture):
  - empty dir, red: `check plan-records-empty: 1 implementation/check-plan-records-empty-1796454258518-99433.log` (`RECORDS INCOMPLETE 80`, "no section" for every file)
  - one verdict row dropped (`T-I1` of `unit-verdict-blocks`), red: `check plan-records-broken: 1 implementation/check-plan-records-broken-1796454258662-204425.log` (`unit-verdict-blocks.test.ts: cases without verdict: T-I1: …`)
  - complete all-KEEP set, green: `check plan-records-complete: 0 implementation/check-plan-records-complete-1796454258958-204781.log` (`RECORDS COMPLETE: 77 files and 3 runners`)
- Condition trace: the conditions are completeness, valid code and non-blank reason. They are states of a static record, and the checker reads the final record. The dropped-row probe is the temporary edit that violates completeness.

### A2 — plant records for DUP/CAUGHT and risk-area deletes

- The checker requires `| plant:` on every `DUP`/`CAUGHT` row and every delete row with `| risk:`, and `| catcher:` on every `DUP`/`CAUGHT` row. Red at planning on a `DUP` row with catcher and no plant: `check plan-records-delete-no-plant: 1 implementation/check-plan-records-delete-no-plant-1796454258803-204574.log` (`apply-change-routes.test.ts / repair kind resolves …: no plant`)
- Which plants are real (candidate red, catcher red, candidate green after revert) is read by B from the cited logs. The logs are the record, so nothing can break the condition after they exist. Whether a case is risk-area is the auditor's choice (D6), read by B. Size: minutes per plant.
- Condition from D6: a risk-area case with no red candidate is kept. A row that is `NOFAIL` with `risk:` and a green candidate is a defect B checks in the plant log.

### A3 — objection and answer per delete and per all-keep batch

- The checker requires `| objection: … | answer: …` on every delete row and one batch objection line on every all-keep section. The complete probe set passes with batch lines, so the probes cover the presence check. Quality of objections is a model choice read by B. Size: seconds.

### A4 — protected files unchanged

- Command: `git diff --exit-code "$AKROGON_BASE" HEAD -- .claude/hooks/tests/validate-yaml-frontmatter.test.ts .claude/workflow/scripts/lib/session-trace.ts` exits 0. Then `git diff "$AKROGON_BASE" HEAD -- .claude/hooks/tests/unit-verdict-blocks.test.ts` shows only the lines named in R1's recorded cause fix, read by B against the report. The checker refuses any delete verdict on the two protected files.
- Red at planning on a one-byte edit to `validate-yaml-frontmatter.test.ts`: `check plan-a4-red: 1 implementation/check-plan-a4-red-1796454260334-206225.log` (run in a scratch clone at `4445b4bcc4` with a commit adding one byte, so the leaf worktree was never edited). Green: `check plan-a4-green: 0 implementation/check-plan-a4-green-1796454260447-206306.log` (same clone, a commit touching only `git-ops.test.ts`). Size: seconds.

### A5 — R files handled first

- Proof is R1's record in `implementation/report.md`: for `T-H` (and `git-ops` if fixed) the named cause, the forced-cause run red, and the same forced run green after the fix, both `akrogon run-check` logs. If `git-ops` is deleted instead, its plant per D6. Order is shown by R1 in W1 and the commit order (R1's commit before any executor commit, `git log --reverse $AKROGON_BASE..HEAD`). Size: minutes, unknown for reproducing `T-H`.
- Condition trace: "failure gone after" is checked under the forced cause, not by a count of green runs, since a count does not prove the cause is gone. A fix that only widens a retry or timeout without naming a cause does not meet A5 (flaky 1a: retries hide failures).

### A6 — runner verdicts, orphan fixtures, trims, size

- (a) Runner verdicts: the checker requires sections for the three runners and refuses a delete verdict on the two locked scans.
- (b) Size: `git ls-files -z .claude/hooks/tests/fixtures/context-delivery .claude/hooks/tests/fixtures/video-intake | xargs -0 stat -c '%s %n' | awk '$1>524288{print; bad=1} END{exit bad}'`. It is red at planning on the real tree with the three transcripts (`check plan-a6-size-red: 1 implementation/check-plan-a6-size-red-1796454260853-206660.log`). It must be green at implement end, or every remaining file is listed in the report as handed to `verify-root-collapse` with its reader (D12).
- (c) Orphans and trims: F1's before and after reader runs (D12), read by B.
- Failure it catches: deleting or trimming a fixture a surviving reader needs (the reader goes red in the after run), and an oversized test-data file left behind. Size: seconds for the scan, minutes for the reader runs.

### A7 — first-batch yield

- The yield section in `implementation/report.md`, written by X1, exists before X2's commit (commit order plus the report's dated line). Read by B. Size: seconds.

### A8 — one Test-Change line per deleted or modified test file, script-written

- Command (appendix trailer check): the set of test-classified paths in `git diff --name-status "$AKROGON_BASE"...HEAD` must equal the set of paths in `git log --format='%(trailers:key=Test-Change,valueonly,unfold)' "$AKROGON_BASE"..HEAD`, one line each. This is the same extraction akrogon's merge gate uses. Red at planning in a scratch clone where one commit deletes `formspark-offer-path.test.ts` with no trailer: `check plan-a8-red: 1 implementation/check-plan-a8-red-1796454260575-206392.log` (`< .claude/hooks/tests/formspark-offer-path.test.ts`). Green after the same commit carries the generated trailer: `check plan-a8-green: 0 implementation/check-plan-a8-green-1796454260713-206513.log`. The generator's invocation is recorded in each committing unit's report section. Size: seconds.

## Model-choice readings

- Each case's verdict, each risk tag, each catcher choice, each objection and answer, each runner disposition: model choices recorded in the verdict files, read by B. Function checks only.
- The `T-H` and `git-ops` cause: not a model choice. It is proven by the forced-cause run pair.

## Appendix A: record checker

Canonical text, copied to `$TMPDIR/hgta-records.py` at implement end:

```python
import re, glob, sys, os
leaf = '/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit'
verdict_dir = sys.argv[1]
listed = [m.group(1) for m in (re.match(r'^- `(\.claude/hooks/tests/[^`]+)` \(\d+ lines', l) for l in open(leaf + '/design.md')) if m]
runners = ['.claude/hooks/tests/scan-context-loading.ts', '.claude/hooks/tests/scan-mojibake.ts', '.claude/hooks/tests/test-satellite-network-paths.ts']
keep_only = {'.claude/hooks/tests/validate-yaml-frontmatter.test.ts', '.claude/hooks/tests/unit-verdict-blocks.test.ts'} | set(runners[:2])
codes = {'DUP', 'CAUGHT', 'TEXT', 'GONE', 'NOFAIL', 'KEEP'}
secs, errors = {}, []
for path in sorted(glob.glob(os.path.join(verdict_dir, '*.md'))):
    cur = None
    for ln in open(path):
        m = re.match(r'^## (?:file|runner): (\S+) inventory: (\d+)', ln)
        if m:
            cur = m.group(1); secs[cur] = {'inv': int(m.group(2)), 'cases': [], 'rows': [], 'batch_obj': False, 'deletes': 0}; continue
        if cur is None: continue
        m = re.match(r'^- case: (.+)$', ln)
        if m: secs[cur]['cases'].append(m.group(1).strip()); continue
        if re.match(r'^- objection: \S.*\| answer: \S', ln): secs[cur]['batch_obj'] = True; continue
        m = re.match(r'^- verdict: (.+?) \| code: (\w+) \| reason: ([^|]*)', ln)
        if m:
            case, code, reason = m.group(1).strip(), m.group(2), m.group(3).strip()
            secs[cur]['rows'].append(case)
            tag = cur + ' / ' + case
            if code not in codes: errors.append(tag + ': invalid code ' + code)
            if len(reason) < 8: errors.append(tag + ': blank reason')
            if code != 'KEEP':
                secs[cur]['deletes'] += 1
                if cur in keep_only: errors.append(tag + ': delete verdict on a protected file')
                if not re.search(r'\| objection: \S[^|]*\| answer: \S', ln): errors.append(tag + ': delete without objection and answer')
                if code in ('DUP', 'CAUGHT') and '| catcher: ' not in ln: errors.append(tag + ': no catcher')
                if (code in ('DUP', 'CAUGHT') or '| risk: ' in ln) and '| plant: ' not in ln: errors.append(tag + ': no plant')
for f in listed + runners:
    s = secs.get(f)
    if s is None: errors.append('no section: ' + f); continue
    rows, cases = s['rows'], s['cases']
    if len(cases) != s['inv']: errors.append(f + ': ' + str(len(cases)) + ' case lines != inventory ' + str(s['inv']))
    miss = [c for c in cases if c not in rows]
    if miss: errors.append(f + ': cases without verdict: ' + '; '.join(miss[:3]))
    extra = [r for r in rows if r not in cases]
    if extra: errors.append(f + ': verdicts naming no case: ' + '; '.join(extra[:3]))
    if len(set(rows)) != len(rows): errors.append(f + ': duplicate verdict rows')
    if s['deletes'] == 0 and not s['batch_obj']: errors.append(f + ': all-keep section without objection and answer')
if errors:
    print('RECORDS INCOMPLETE', len(errors))
    for e in errors[:30]: print(' ', e)
    sys.exit(1)
print('RECORDS COMPLETE:', len(listed), 'files and', len(runners), 'runners')
```

## Appendix B: trailer check

```sh
git diff --name-status "$AKROGON_BASE"...HEAD | awk '{print $NF}' | grep -E '(^|/)(test|tests|__tests__|fixtures|__fixtures__|spec|specs|testdata)/|\.(test|spec|e2e)\.|_test\.' | sort -u > "$TMPDIR/hgta-touched"
git log --format='%(trailers:key=Test-Change,valueonly,unfold)' "$AKROGON_BASE"..HEAD | awk 'NF{print $1}' | sort -u > "$TMPDIR/hgta-cited"
diff "$TMPDIR/hgta-touched" "$TMPDIR/hgta-cited"
```

Exit 0 means equal sets. The trailer generator (D13) prints, for each path in a commit's `git diff --cached --name-status` that passes the same pattern, `Test-Change: <path> <codes from the verdict file> — hook-guard-test-audit <unit>: <reason>`.

## Notes for review

- N1 — Brief and design agree. The brief's "8 rescues" for `unit-verdict-blocks` reads 9 in `akrogon flaky` today (one more since the design snapshot). It does not change the plan.
- N2 — The `T-H` failure logs no longer exist, so R1 must reproduce the failure. If it cannot, A5 stays open for that file and is reported, not claimed (D10).
- N3 — `test-satellite-network-paths.ts` lies in `.claude/hooks/tests/` and is claimed by no design. This leaf takes it under the design's "custom runners whose script path lies in these folders". The sibling hook leaves (`hook-lane-test-audit`, `hook-cli-test-audit`) share the folder. Their designs do not name it, so no double claim exists at planning.
- N4 — `context-delivery-recordings.test.ts` (shared-workflow-test-audit) and `media-intake-spine.test.ts` (kept spine) read the assigned folders. F1's trims must keep them unchanged, and this leaf never edits them.
- N5 — The 512 KB `cheap` check itself lands in `verify-root-collapse`. A6's size scan here is a one-line command over the assigned folders.

## Implementation notes

### 2026-12-05 (implement start)

- Refresh: rebased onto `origin/main` `3b481fb0de`, `AKROGON_BASE` now `3b481fb0de` (planned at `4445b4bcc4`). `git diff --stat 4445b4bcc4 3b481fb0de -- .claude/hooks package.json` is empty, so the partition, counts and fixture facts stand.
- Unit numbering for worker worktrees `<worktree_store>/hook-guard-test-audit-u<N>`: u1 R1, u2 T1-U1, u3 T2-U1, u4 O1, u5 T2-U2, u6 T2-U3, u7 X1, u8 T2-U4, u9 T2-U5, u10 T2-U6, u11 O2, u12 O3, u13 O4, u14 X2, u15 X3, u16 F1.
- The appendix checker is kept at `<leaf>/implementation/hgta-records.py` so workers can self-check. The final proof runs that same file.
- Shared audit rules for all audit units are in `<leaf>/implementation/audit-common.md` (copied from D4, D5, D6, D9, D11). Workers are subagents; their report is their final message.
- Field text in a verdict row never contains `|`, since the checker splits fields on it.
