# Plan: hook-lane-test-audit

Slot A, plan.synthesis, 2026-12-05. Delegated run (`implement: subagents`): one A5 cause-fix unit and audit units first, up to 3 per wave, then objection units, then deletion executors, then one finalization unit.

Standing design: `/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md`. A duplicate goes only after naming the test that still catches the same bug, shown by a planted defect. A batch is judged as a batch. A test guarding a real past regression stays. Verdicts are the auditing worker's model choice, recorded with code and evidence and read by the reviewing seat. No new permanent test is written. Every proof is a record (signposts 3a, akrogon #187 unlanded).

Prerequisites verified at planning: `scripted-class-cut`, `verify-pin-unlock`, `seo-planning-spine-trim`, `client-voice-spine-trim` and `site-build-spine-trim` are all `phase: merged`. Leaf head = `AKROGON_BASE` = `3b481fb0de`. All 49 listed files exist with exactly 23,459 lines, and every per-file line and case count matches the design (case count by the checker's own extractor, Appendix A). `.claude/hooks/tests/verify-on-demand.txt` exists. `akrogon status hook-lane-test-audit` prints no `Missing:` line, and the design names no credential. No paid or live launch exists anywhere in this leaf.

## Decisions

- D1 — Batch size (open design question). Audit units hold 9 or 10 files, inside the design's 8-to-25 range, grouped by subject so one worker reads one product area. U1 is the whole first batch (the R file plus the 9 often-changed never-red files, 10 files, 7,762 lines). It is the largest unit, but 906 of its lines are the protected R file, which gets inventory and `KEEP` rows only. Splitting it would put a unit under 8 files. The A5 cause fix is its own unit R1, which is not an audit batch.
- D2 — Wave split (open design question). Waves follow the design order: rescued and often-changed first (R1, U1), then the rest. Objection units run after their audit units. Executors run after their objections. The first batch gets its own objection unit O1 and executor X1 early, so the A7 yield is written after X1 and before X2 commits. F1 runs last, alone. "No speed goal" (signposts n2) favors this order over pipelining.
- D3 — Tier membership at planning.
  - R: `fixture-weave-recorder-repair.test.ts` (R2 C). Rescues since 2026-11-12 in `issues/verify-runs.jsonl`: `F3: chrome-only recording reaches the real chrome repair handoff without page sessions` (2026-12-01, leaf `trigger-build-variables`, timed out at 30,016 ms) and `gate-after-repair: surviving novel outside findings refuse without fixture changes` (2026-12-02, leaf `accepted-complaints-survive-edits`, timed out at 30,027 ms). Both logs are gone. Solo on the base the cases take 2 to 9 s (`check plan-fwr-durations: 0 implementation/check-plan-fwr-durations-1796455981154-743641.log`: F3 6.1 s, gate-after-repair 4.3 s, whole file 51.8 s).
  - T1 (5+ touches since 2026-11-05 by `git log`, no case name in any first-run or rerun failure in `issues/verify-runs.jsonl` since then): `site-media-publisher`, `batch-lane-fixtures`, `finished-site-review`, `image-slot-assignment`, `republish`, `check-writing-pages`, `heading-only-extraction`, `recording-driver-inputs`, `local-area-facts`. `gate-repairs-adapter`, `review-copy-edit`, `batch-scripts`, `family-resolver`, `map-unit-types` and `section-field-roles` have 5+ touches but a recorded red, so they are T2.
  - All other 39 files are T2. History sets order and protection only, never the reason for a delete.
- D4 — Reason codes, the brief's list as tokens: `DUP` (duplicate of a named test), `CAUGHT` (a kept end-to-end test catches the same defect), `TEXT` (all asserts are text checks on framework files), `GONE` (tests a deleted part), `NOFAIL` (cannot fail), `KEEP` (names the outcome it guards). Every row carries one non-blank line of reason. Code meanings, fixed from the sibling leaves' reviews:
  - `NOFAIL` means no product change can turn the case red on the live contract. A case that is red or broken because its harness drifted is not `NOFAIL`. It is repaired as an outdated expectation or kept (satellite-plan review-B F1).
  - `DUP`/`CAUGHT` premises are checked against the real inputs (same seeds, same config, same code path), not assumed (satellite-plan review-B F2).
  - `TEXT` covers every case whose asserts all read framework source or docs as strings, product source and instruction Markdown included. A text assert inside a behavior case does not make the case `TEXT` (cut-rule 3a, satellite-chain review-B F3).
  - A case guarding a real past regression is `KEEP`, even when a plant shows another test also catches it. The auditor reads each case's introducing commit and any fix commit or issue it names (`git log -S '<title words>' -- <file>`, then `git show`). A case written with or after a product fix for a recorded failure guards a regression (satellite-render review-B F2-F6, all five deletes restored in check.fix).
  - A walk-control hook test (waits for lean-walk-control, cut-rule 2a) is `KEEP` with reason "waits for lean-walk-control" plus the outcome it guards. Candidate at planning: `rendered-review-case-labels.test.ts`, which reads `fixtures/unit-outcome/rendered-review/` walk-control replays.
- D5 — Verdict record format. One file per audit unit at `<leaf>/implementation/verdicts/<unit>.md`, written by the worker, never committed. Per owned file: a header `## file: <repo path>`, then one row per case: `- verdict: <case title> | code: <CODE> | reason: <one line>`. The case title is exactly what `python3 <leaf>/implementation/hlta-records.py --inventory <path>` prints after `- case: ` (the literal title, or the whitespace-normalized expression for a computed title such as `writer.name + ' routes scratch through os.tmpdir()' + …`). Two cases with the same source title get two rows. Optional fields on the same row: `| catcher: <path> <case title>` (`DUP`/`CAUGHT`), `| risk: <area>` (login and access, money and spend, data loss, outside service), `| plant: <run-check log path(s)>`, `| regression: <commit or none found>`, `| objection: <text> | answer: <text>` (filled by the objection unit), `| fix: <cause one-liner>`. A file with no delete verdict carries one `- objection: <text> | answer: <text>` line for its all-keep batch. A file header may carry `resources: browser|server|build|spawn` for `verify-root-collapse` serial membership. Runner verdicts use `## runner: <package.json script name>` with one `whole runner` row. Field text never contains `|`. The checker (Appendix A) reads exactly this format.
- D6 — Plant procedure (A2). Required for every `DUP`/`CAUGHT` delete and every delete with a `risk:` field. The auditor sets `risk:` per case. Candidates at planning: `site-media-publisher`, `republish` (outside service, data loss), `csp-compiler`, `csp-effective-policy` (access: served security headers), `photo-intake-optimizer`, `video-intake-optimizer`, `fixture-install`, `scratch-root-inventory`, `scratch-writer-isolation` (data loss), `test:cf-domain-purchase:fixtures` (money and spend). The planted defect is a real defect in the product source or input the case exercises, chosen per case and stated in one line. Scratch: `mkdir <scratch> && git -C <leaf worktree> archive HEAD | tar -x -C <scratch>`, symlink `node_modules`, `git init` with one base commit, so plants never see another unit's uncommitted work. Scratch root per unit: `/home/ivan/.akrogon/scratch-hlta-<unit>`. Evidence per plant, every run through `akrogon run-check --name plant-<unit>-<file>-<n>-<role>`: (a) the candidate case red under the plant (`bun test --isolate ./<path> -t '<title regex>'`), (b) the named catcher red under the same plant, (c) the candidate green on the reverted scratch. A risk-area case that no plant can make red cannot meet A2 and is kept (emdash review-B F1). Plant runs strip `NODE_ENV` (`env -u NODE_ENV`, lesson 2026-12-01) and always use the `./` path prefix (lesson 2026-09-13).
- D7 — Objection pass (A3). Objection units O1…O4 are separate agents from the auditors. For each delete row: a substantive challenge naming what it read (file lines, history, a rerun) or a concurrence stating what it checked, always including whether the case guards a past regression (D4). For each all-keep file: a challenge to the weakest keep. The answer cites evidence or reverses the verdict to `KEEP` (reversed rows need no plant). Objections are written into the same verdict file.
- D8 — Deletion executors X1…X3. Before deleting, each re-reads its files and checks the inventory still matches (`hlta-records.py` green on its units' files) and that each cited catcher still exists (D11). A mismatch returns to A instead of deleting. A whole file is `git rm`'d only when every case is a delete verdict. Otherwise only the delete-verdict cases are removed, plus imports and helpers that become unused inside that file. Each edited surviving file runs `env -u NODE_ENV bun test --isolate ./<path>` through `akrogon run-check` before and after the edit, with pass count lower by exactly the removed cases and no new failure. Executors never touch protected files, `package.json`, fixtures, `verify-on-demand.txt` or files outside their units. One commit per executor, with trailers from D13.
- D9 — Protected (A4).
  - C files, inventory and `KEEP` rows only, byte-unchanged: `batch-scripts.test.ts`, `gate-repairs-adapter.test.ts`, `review-copy-edit.test.ts`. `fixture-weave-recorder-repair.test.ts` (R and C): `KEEP` rows only, and only R1's recorded cause-fix lines may change.
  - Step-bench files, byte-unchanged: `.claude/workflow/scripts/lib/session-trace.ts` (imported by `fixture-weave-recorder-repair`, `finished-site-review`, `scratch-writer-isolation`), `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` (read by `recording-driver-inputs`), `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts`, and the inputs they read. No listed file is a kept spine, walk-control replay or renderer sweep file.
  - Hygiene cases holding the runner second runs (brief B2), `KEEP` only: `scratch-root-inventory.test.ts` cases `coverage fixture drivers leave no .tmp or generated files inside the committed fixture trees` and `script-execution gate self-test writes no report files under the committed fixture tree`, and `scratch-writer-isolation.test.ts`'s writer-loop case. Their writer entries for the six runners stay unchanged.
  - The checker refuses any delete verdict on these files and cases.
- D10 — A5 handling, unit R1, first wave. `fixture-weave-recorder-repair.test.ts` is also C, so it cannot be deleted (brief A5): cause fix only.
  - Both rescues are 30 s per-test timeouts (`hooks:selftest` runs `--timeout=30000 --isolate --parallel=8`) for cases that take 4 to 6 s alone. The worker finds why these cases slow 5 to 7 times under parallel load: the work each case does per run (child `bun` spawns, tree copies, the real verify-network call, `session-trace` reads), shared state between parallel files (lesson 2026-10-17 load order), or a wait on a resource other files hold.
  - Proof is the forced cause: a reproducible condition that makes the named cause certain (for example CPU pinning with `taskset` plus N parallel copies of the file, or the specific contended resource held) turns the case red at the 30 s limit. After the fix, the same forced condition leaves it green. Both runs go through `akrogon run-check`, and the pair is recorded per rescued case.
  - Widening a timeout, adding a retry, or moving the file to a serial group is not a cause fix (flaky 1a: retries hide failures; lesson 2026-12-05 on dead timeout properties). The fix lands in the owning test, its helper or product source, and only the cause-fix lines change in this file.
  - If a cause cannot be found or forced, R1 returns that to A with what it tried. A records it as an open limitation in the report, and the leaf does not claim A5.
- D11 — Catcher stability. A `DUP`/`CAUGHT` row may name as catcher only: a case in the same file, a file in the same audit unit that the unit verdicts `KEEP` for the cited case, a protected file or hygiene case (D9), or a kept spine or kept end-to-end test owned by a kept-spine leaf. Never an unprotected file in another unit, since that unit may delete it. Executors re-check that the catcher still exists.
- D12 — Runner double runs (A6, brief B2). U2 audits the six commands, since their second runs sit in U2's hygiene files:
  - `test:script-execution-gate` (runner `verify-script-execution.js --self-test`, second run in `scratch-root-inventory` `script-execution gate self-test…`, lane `framework:verify:rest-b`).
  - `validators:verify-render-coverage-fixtures` (runner `render-paragraph-coverage/scripts/verify-fixtures.ts`, second run in `scratch-root-inventory` `coverage fixture drivers…`, lane `rest-d`).
  - `test:cast-draft-changelog` (`cast-draft-changelog/test/run-fixtures.ts`, writer loop, lane `rest-c`).
  - `test:cf-domain-purchase:fixtures` (`dev-cf-domain-purchase/test/run-fixtures.ts`, writer loop, called from `test:cf-domain-purchase` in `rest-b`).
  - `test:satellite-network-blueprint` (`test-satellite-network-blueprint.ts`, writer loop, lane `rest-b`).
  - `test:lens-connector`, its first command only (`dev-lens-connector/scripts/verify-connector-fixtures.ts`, writer loop, lane `rest-c`). The `bun test --isolate ./.claude/skills/dev-lens-connector/test/` half is not this leaf's.
  - Each hygiene run asserts the runner's exit 0 (`exitCodes ?? [0]`, `status` 0), so it fails whenever the script line would. A line goes as `DUP` with the hygiene case as catcher and a D6 plant: a defect in the runner's subject makes `bun run <script>` red and the hygiene case red.
  - `test:cast-draft-changelog` stays whatever the verdict: `merge-wiring.test.ts` reads its name and is on `verify-root-collapse`'s list (design rule B A-5). Its row is `KEEP` with that reason and any plant result, and F1 lists it in the report for `verify-root-collapse`.
  - Before removing a line, F1 greps tracked files for the script name again. At planning, the only other hits are `merge-wiring.test.ts` (cast-draft-changelog) and `.claude/workspaces/seo/satellite-network/runbook.md:110` (satellite-network-blueprint, a doc, D16).
- D13 — Trailers (A8). Every committing unit (R1, X1…X3, F1) runs `python3 <leaf>/implementation/hlta-trailer-lines.py <worktree> <unit> [--note '<one line>']` on its staged diff and pastes its output as the commit's final trailer block. It prints one line per staged test-classified path (akrogon `src/test-files.ts`: a `test`, `tests`, `fixture(s)` segment or a `.test.`/`.spec.` basename). Every path under `.claude/hooks/tests/` qualifies, fixtures and `verify-on-demand.txt` included. Verdict-backed paths cite their codes, unit and removed count. Others take `--note` (R1: `A5 cause fix: <cause>`, F1: `fixture trim, readers unchanged`, `orphan fixture, no reader` or `runner line <name> removed, hygiene case is its only run`). It exits 1 on a staged test path with neither. Each trailer is one unwrapped line (lesson 2026-10-24).
- D14 — `package.json` and wiring, centralized in F1. For each runner line with a `DUP` verdict, F1 removes the script line and its lane token (`test:cf-domain-purchase:fixtures`: its token in `test:cf-domain-purchase`; `test:lens-connector`: only the `bun … verify-connector-fixtures.ts && ` prefix, the line stays). F1 also adds the runner file to `.claude/hooks/tests/verify-on-demand.txt` with a `# hook-lane-test-audit:` comment naming the hygiene case that is now its only run. That entry is the in-tree protection record, and it is what `verify-aliases.test.ts`'s orphan check (`test:wiring-checks`, in `cheap`) needs when a covered file loses its script. This leaf owns no other script line: every listed file runs only through the shared `hooks:selftest`. `.claude/hooks/selftest-timings.json` is runner-written and not edited.
- D15 — Fixtures and size (A6), unit F1 after all executors.
  - Assigned folders: `finished-site-review/` (172 files, 6.66 MB), `url-rule-local/` (9 files, 618 KB), `url-rule-national/` (9 files, 645 KB). Owned because only a listed file reads it: `fixture-weave-recorder/` (8 KB, read by the protected R file).
  - Readers found at planning (`git grep`): `finished-site-review/`: `finished-site-review.test.ts` (U1), `finished-site-review-capture.test.ts` and `recording-driver-cleanup.test.ts` (hook-cli-test-audit), `.claude/skills/test-verify/test/operator-dispositions.test.ts` (site-build-test-audit), and the capture command `fixtures/finished-site-review/scripts/capture.ts`. `url-rule-*`: `url-rule.test.ts` only. Its `url-rule-local` cases sit in a `describe.skip` (operator decision OA1, 2026-11-14).
  - Over 512 KB at planning: `finished-site-review/recordings/review-acceptable/transcript-child.jsonl` (2,628,528 bytes), `review-unacceptable/transcript-child.jsonl` (2,282,478), `url-rule-local/transcript-child.jsonl` (594,473), `url-rule-national/transcript-child.jsonl` (619,518). Transcript readers: `finished-site-review.test.ts:114` (`transcriptEntries`, then `checkChildTier`) and `url-rule.test.ts:186-188` (two `includes` checks).
  - F1 first runs every reader of each folder (the deletion run). It deletes files no surviving test reads: unread PNGs, identical copies, and files only deleted cases read (a `url-rule-local/` with no surviving reader goes whole). It trims each remaining oversized transcript to the entries its readers use (fixtures 1a: compact tool-event files; lesson 2026-11-17 on replayed blob lines applies only where the reader also skips them). It runs every reader before and after through `akrogon run-check`, with pass count, `expect` count (`--reporter=junit`, lesson 2026-11-19) and output unchanged. `capture.ts` is a capture command and stays. A trimmed recording's stamp (`meta.json`, `README.md`) is not hand-patched (fixtures B5).
  - A file that cannot be trimmed with every reader unchanged, and whose remaining reader waits for lean-walk-control or N1, is reported to `verify-root-collapse` with that reader named. A file that cannot be trimmed whose reader waits for neither is an open limitation in the report, and A6 is not claimed for it.
  - Fixture files in other leaves' shared folders that only a deleted case of this leaf read are reported to that folder's owner in the report, not deleted (shared fixture rule).
- D16 — Docs. Docs naming a listed file or owned script today: `.claude/hooks/tests/fixtures/finished-site-review/README.md`, `site-media-publisher/README.md`, `url-rule-local/README.md`, `url-rule-national/README.md`, `video-intake-optimizer/README.md` (each names its reader test), `.claude/workspaces/seo/satellite-network/runbook.md:110` (`bun run test:satellite-network-blueprint`). F1 edits only a doc line naming a file, case or script line this leaf deletes, in the same commit: a deleted reader's README line, or the runbook line rewritten to `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts` if that script line goes. `learnings/` is history and not edited. Otherwise no agent or human doc is affected: test deletions do not change product behavior that docs describe.
- D17 — No new permanent test (signposts 3a). Every criterion is proven by records and direct commands: the Appendix A checker over the verdict files, `git diff`, the Appendix B trailer check, `bun test` file runs, `cheap` and the size scan. The checker validates record shape and references only. It says nothing about whether a verdict is right.

## Read-first paths

1. This leaf's `brief.md` and `design.md`: the 49-file list, flags, ownership, exclusions, the cut-rule, flaky, fixtures and wiring decisions.
2. Sibling reviews whose Fixes D4, D6 and D10 encode: `issues/open/lean-tests/test-cuts/satellite-render-test-audit/review-B.md` (F2-F6: real regression tests deleted, restored), `satellite-chain-test-audit/review-B.md` (F1: A5 needs fail-before/pass-after under the cause; F2: reason is checked for non-blank only; F3: prose-only gates are `TEXT`), `emdash-test-audit/review-B.md` (F1: risk-area catcher evidence), `satellite-plan-test-audit/review-B.md` (F1, F2).
3. `issues/open/lean-tests/test-cuts/hook-guard-test-audit/plan.md`: the same-folder sibling's plan and unit layout.
4. `docs/reference-index.md`, then `.claude/hooks/AREA.md` (hooks entry point, how `hooks:selftest` runs).
5. `.claude/guides/testing.md`: test conventions.
6. `.claude/hooks/tests/fixture-weave-recorder-repair.test.ts:211-365` (the two rescued cases) and `.claude/hooks/tests/harness/temp-project-root.ts`.
7. `.claude/hooks/tests/scratch-root-inventory.test.ts:528-594` and `scratch-writer-isolation.test.ts:84-105, 297-339` (the hygiene second runs).
8. `.claude/hooks/tests/verify-aliases.test.ts:380-400, 610-640` (on-demand excuse and orphan check) and `.claude/hooks/tests/verify-on-demand.txt`.
9. `package.json` lines `hooks:selftest`, the six runner lines, `test:cf-domain-purchase`, `framework:verify:rest-b`, `rest-c`, `rest-d`, `framework:verify:cheap`, `test:wiring-checks`.
10. `/home/ivan/Work/infra/akrogon/src/test-files.ts`: which paths need a trailer.
11. `learnings/LESSONS.md` lines relevant here: 2026-09-13 (`./` prefix), 2026-09-26 (file order in a shared `bun test` process), 2026-10-16 (no `git stash` in worker worktrees), 2026-10-17 (CLAUDE_PROJECT_DIR load-order race), 2026-10-24 (single-line trailers), 2026-11-17 (transcript blob replay lines), 2026-11-19 (read child results with `--reporter=junit`), 2026-12-01 (`NODE_ENV` leak into spawned builds), 2026-12-05 (a widened timeout through a property the callee never reads passes every check).
12. `issues/verify-runs.jsonl` rows whose `rerun.failures` name the two rescued cases (D3).

## Needed interfaces

- `akrogon run-check --name <label> -- <cmd>` for every recorded run (run from the leaf worktree). `akrogon log <path>` to read one back.
- `env -u NODE_ENV bun test --isolate ./<path> [-t '<regex>']` per file, `--reporter=junit --reporter-outfile=<f>` where counts matter.
- `git -C <worktree> archive HEAD | tar -x -C <scratch>` for plant scratch copies (D6).
- `python3 <leaf>/implementation/hlta-records.py --inventory <path>` for case titles, and `… <verdict dir>` for the A1-A3 record check.
- `python3 <leaf>/implementation/hlta-trailer-lines.py` (D13) and `sh <leaf>/implementation/hlta-trailers.sh` (Appendix B).
- No credentials and no paid launches.

## Units and waves

Partition (every listed file in exactly one unit, line counts exact; all paths under `.claude/hooks/tests/` with suffix `.test.ts`):

- R1 (A5 cause fix, not an audit batch): owns the cause-fix lines of `fixture-weave-recorder-repair` and the helper or product lines the fix needs. Writes its section in `implementation/report.md`.
- U1 first batch (10 files, 7,762 lines): `fixture-weave-recorder-repair` (protected, `KEEP` rows only), `site-media-publisher`, `batch-lane-fixtures`, `finished-site-review`, `image-slot-assignment`, `republish`, `check-writing-pages`, `heading-only-extraction`, `recording-driver-inputs`, `local-area-facts`.
- U2 batch lanes, scratch hygiene and runner double runs (10 files, 4,412 lines): `batch-scripts` (protected), `batch-lane-rewrite`, `batch-library-map`, `batch-scratch-context`, `batch-size-fit`, `scratch-root-inventory`, `scratch-writer-isolation`, `orchestrator-wrapper`, `fixture-install`, `context-page-cli`. Also the six runner rows (D12).
- U3 CSP, media intake and site state (10 files, 4,035 lines): `csp-compiler`, `csp-effective-policy`, `photo-intake-optimizer`, `video-intake-optimizer`, `site-state`, `network-paths`, `satellite-page-currency`, `motion-probe-reasons`, `rendered-review-case-labels`, `projection-builder`.
- U4 writing, facts and URL rule (10 files, 3,080 lines): `review-copy-edit` (protected), `area-facts-allocation`, `business-facts-check`, `content-authority-normalizer`, `trust-facts`, `website-writer-context`, `heading-only-ref`, `shared-cause-repair-rule`, `url-rule`, `binding-checks`.
- U5 page map, design and gate repairs (9 files, 4,170 lines): `gate-repairs-adapter` (protected), `family-resolver`, `map-unit-types`, `mockup-bundle`, `page-map-bindings`, `page-map-data-pairing`, `section-field-roles`, `shape-membership-contract`, `wireframe-readers-move`.

| Wave | Units | Work |
|------|-------|------|
| W1 | R1, U1, U2 | R1: A5 cause fix and its forced-cause proof, one commit. U1, U2: audit, verdicts, plants. |
| W2 | O1, U3, U4 | O1 objects to U1. Audits continue. |
| W3 | X1, O2, U5 | X1 deletes for U1 and writes the A7 first-batch yield. O2 objects to U2 and its runner rows. |
| W4 | X2, O3, O4 | X2 deletes for U2. O3 objects to U3 and U4, O4 to U5. |
| W5 | X3 | X3 deletes for U3, U4 and U5. |
| W6 | F1 | Runner lines and on-demand entries (D12, D14), fixtures (D15), docs (D16), final checker run, trailer check, size scan, `cheap`, final yield, report fold. |

Dependencies: O1 needs U1. X1 needs O1 and R1 (A5 lands before any delete). O2 needs U2. X2 needs O2. O3 needs U3 and U4. O4 needs U5. X3 needs O3 and O4. F1 needs X1, X2 and X3. Units in one wave own disjoint paths: audit and objection units write only their own verdict files and per-unit scratch roots. R1, X1, X2 and X3 each write only their own files. No shared test resource: hooks tests build their own temp project roots, and plants run in per-unit scratch copies of committed HEAD (D6), so a commit landing mid-wave cannot reach another unit's plant, and D11 keeps every catcher outside any other unit's deletes.

Restart boundaries: a verdict file with every section complete is durable outside git, so a rerun re-delegates only units without a complete file. Objection fields likewise. An executor re-verifies before deleting, so a rerun after a partial commit only redoes what is left. Scratch roots are disposable.

### Audit unit steps (U1…U5)

Read each owned file and the product source it exercises. Print its inventory with `hlta-records.py --inventory`. Read `git log` for each file and the history of each case that might guard a regression (D4). Write the verdict file per D5. Run plants per D6 for every row that needs one. Write nothing in the worktree.

### Objection unit steps (O1…O4)

Per D7. Write only objection and answer fields.

### Executor steps (X1…X3)

Per D8, commit with D13 trailers. X1 also writes the A7 yield section in `implementation/report.md`: files and cases deleted, kept and fixed for the first batch (U1 plus R1's fix).

### F1 steps

Per D12, D14, D15, D16, commit with D13 trailers. Then run every proof below on the final head and fold the verdict summaries and the final yield into `implementation/report.md`.

## Done-criterion proofs

All proofs run on the committed leaf head at implement end through `akrogon run-check` from the leaf worktree. Rerun trigger for each: any new leaf commit touching `.claude/hooks/`, `.claude/skills/`, `.claude/workflow/`, `package.json` or the verdict files.

### A1 — every case has a verdict, code and reason

- Model-choice reading (standing-design model-choice line): whether each verdict is right is the auditor's choice. No case holds an expected verdict. The reviewing seat reads the verdict files, history rows and plant logs at `<leaf>/implementation/verdicts/*.md` and `<leaf>/implementation/check-plant-*.log`. Unproven by anything mechanical: whether each verdict is correct.
- Record function check: `python3 <leaf>/implementation/hlta-records.py <leaf>/implementation/verdicts`. It extracts every listed file's case titles from `AKROGON_BASE` itself and passes when each file and the six runners have a section whose rows match those titles one to one, the source count equals the design count, codes are in the fixed set and no reason is blank. Real boundary: the base source and the record on disk. Failure it catches: a file or case never judged, a row naming no real case, a blank reason. Size: seconds.
- Planning runs (probe sets built from the live case titles in the scratchpad, deleted after capture):
  - empty dir, red: `check plan-records-empty: 1 implementation/check-plan-records-empty-1796456150722-818135.log` (`RECORDS INCOMPLETE 55`, "no section" for every file and runner)
  - one row dropped (`F1: baseline precedes…`), red: `check plan-records-dropped: 1 implementation/check-plan-records-dropped-1796456150922-818306.log` (`cases without verdict: F1: baseline precedes writing…`)
  - one blank reason (`site-state`), red: `check plan-records-blank: 1 implementation/check-plan-records-blank-1796456151919-819220.log`
  - complete all-`KEEP` set, green: `check plan-records-complete: 0 implementation/check-plan-records-complete-1796456152108-819372.log` (`RECORDS COMPLETE: 49 files and 6 runners`)
- Condition trace: the conditions are completeness, a valid code and a non-blank reason. They are states of a static record, and the checker reads the final record. The dropped-row and blank probes are the temporary edits that violate them.

### A2 — plant records for DUP/CAUGHT and risk-area deletes

- The checker requires `| plant:` on every `DUP`/`CAUGHT` row and every delete row with `| risk:`, and `| catcher:` on every `DUP`/`CAUGHT` row. Red at planning on a `DUP` row with catcher and no plant: `check plan-records-noplant: 1 implementation/check-plan-records-noplant-1796456151102-818481.log` (`url-rule.test.ts / criterion 1: … : no plant`).
- Which plants are real (candidate red, catcher red, candidate green after revert) is read by B from the cited logs. The logs are the record, so nothing can break the condition after they exist. Whether a case is risk-area is the auditor's choice (D6), read by B. Size: minutes per plant.
- Condition from D6: a risk-area case with no red candidate is kept. A delete row with `risk:` whose candidate log is green is a defect B checks in the plant log.

### A3 — objection and answer per delete and per all-keep batch

- The checker requires `| objection: … | answer: …` on every delete row and one batch objection line on every all-keep section. Red at planning on a `TEXT` row with no objection: `check plan-records-noobjection: 1 implementation/check-plan-records-noobjection-1796456151718-819039.log`. The complete probe set passes with batch lines. Quality of objections is a model choice read by B. Size: seconds.

### A4 — protected files unchanged

- Command: `git diff --exit-code --stat "$AKROGON_BASE" HEAD -- .claude/hooks/tests/batch-scripts.test.ts .claude/hooks/tests/gate-repairs-adapter.test.ts .claude/hooks/tests/review-copy-edit.test.ts .claude/workflow/scripts/lib/session-trace.ts .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts .claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts` exits 0. Then `git diff "$AKROGON_BASE" HEAD -- .claude/hooks/tests/fixture-weave-recorder-repair.test.ts .claude/hooks/tests/scratch-root-inventory.test.ts .claude/hooks/tests/scratch-writer-isolation.test.ts` shows only R1's recorded cause-fix lines in the first file and no change to the three hygiene cases or their writer entries, read by B against the report.
- Red at planning on a one-byte commit to `batch-scripts.test.ts` in a scratch clone at `3b481fb0de` (the leaf worktree was never edited): `check plan-a4-red: 1 implementation/check-plan-a4-red-1796456365481-883696.log`. Green on the same clone with a commit touching only `binding-checks.test.ts`: `check plan-a4-green: 0 implementation/check-plan-a4-green-1796456365735-883824.log`.
- The checker refuses a delete verdict on any protected file or hygiene case. Red at planning: `check plan-records-protected: 1 implementation/check-plan-records-protected-1796456151287-818645.log` (a `batch-scripts` case) and `check plan-records-hygiene: 1 implementation/check-plan-records-hygiene-1796456151471-818819.log` (the writer loop). Size: seconds.

### A5 — R file handled first

- Proof is R1's record in `implementation/report.md`: for each rescued case, the named cause, the forced-cause run red at the 30 s limit and the same forced run green after the fix, both `akrogon run-check` logs (D10). Order is shown by R1 in W1 and the commit order: R1's commit is before every executor commit in `git log --reverse "$AKROGON_BASE"..HEAD`. Size: minutes, unknown for forcing the cause.
- Condition trace: "failure gone after" is checked under the forced cause, not by a count of green runs, since a count does not prove the cause is gone. A fix that only widens a timeout, adds a retry or serializes the file does not meet A5. The fix's state lives in the test process, so the forced pair runs the same `bun test` invocation shape as `hooks:selftest` (`--timeout=30000 --isolate`).

### A6 — runner verdicts, orphan fixtures, trims, size

- (a) Runner verdicts: the checker requires a section for each of the six runners. After F1, `cheap` (the configured check, which runs `test:wiring-checks`) is green on the head, so every runner file whose script line went is still accepted by the orphan check through its on-demand entry. B reads that each removed line's hygiene case is unchanged (A4) and is named in its on-demand comment. Failure caught: a runner line removed with no surviving run, or a file orphaned from verify.
- (b) Size: `git ls-files -z .claude/hooks/tests/fixtures/finished-site-review .claude/hooks/tests/fixtures/url-rule-local .claude/hooks/tests/fixtures/url-rule-national .claude/hooks/tests/fixtures/fixture-weave-recorder | xargs -0 stat -c '%s %n' | awk '$1>524288{print; bad=1} END{exit bad}'`. Red at planning on the real tree with the four transcripts: `check plan-a6-size-red: 1 implementation/check-plan-a6-size-red-1796456182664-848581.log`. It must be green at implement end, or every remaining file is listed in the report as handed to `verify-root-collapse` with its reader (D15).
- (c) Orphans and trims: F1's before and after reader runs (D15), with pass and `expect` counts per reader, read by B.
- Failure it catches: deleting or trimming a fixture a surviving reader needs (the reader goes red or its counts change in the after run), and an oversized test-data file left behind. Size: seconds for the scan, minutes for the reader runs and `cheap`.

### A7 — first-batch yield

- The yield section in `implementation/report.md`, written by X1, exists before X2's commit (commit order plus the report's dated line). Read by B. Size: seconds.

### A8 — one Test-Change line per deleted or modified test file, script-written

- Command: `sh <leaf>/implementation/hlta-trailers.sh <worktree> "$AKROGON_BASE"`. It passes when the set of test-classified paths in `git diff --name-only "$AKROGON_BASE"...HEAD` equals the set of paths in the `Test-Change` trailers of `"$AKROGON_BASE"..HEAD`, and no path has two lines. Red at planning in a scratch clone where one commit deletes `motion-probe-reasons.test.ts` with no trailer: `check plan-a8-red: 1 implementation/check-plan-a8-red-1796456178516-845238.log` (`< .claude/hooks/tests/motion-probe-reasons.test.ts`). Green after the same commit carries the trailer: `check plan-a8-green: 0 implementation/check-plan-a8-green-1796456178672-845524.log`. "Written by script" is shown by each committing unit recording its `hlta-trailer-lines.py` invocation and output in its report section. Size: seconds.

## Model-choice readings

- Each case's verdict, each risk tag, each catcher choice, each regression judgment, each objection and answer, each runner disposition: model choices recorded in the verdict files, read by B. Function checks only.
- The fixture-weave timeout cause: not a model choice. It is proven by the forced-cause run pair.

## Appendix A: record checker

Canonical file: `<leaf>/implementation/hlta-records.py` (written at planning, not committed). It holds the listed-file parser (from `design.md`), the six runner names, the protected files and hygiene-case title fragments, and the title extractor that matches all 49 design case counts on the base. Usage: `python3 hlta-records.py <verdict dir>` or `python3 hlta-records.py --inventory <repo path>`.

## Appendix B: trailer check and generator

`<leaf>/implementation/hlta-trailers.sh <repo> <base>` (A8 check) and `<leaf>/implementation/hlta-trailer-lines.py <repo> <unit> [--note '<line>']` (D13 generator). Both use akrogon's test-file classification from `src/test-files.ts`.

## Notes for review

- N1 — Brief and design agree. The design's R2 count matches `issues/verify-runs.jsonl` since 2026-11-12. The same file had earlier rescues while it was being built (leaf `fixture-weave-recorder`), which are outside the window.
- N2 — The two rescue logs no longer exist, so R1 must reproduce the slowdown under forced load. If it cannot, A5 stays open and is reported, not claimed (D10).
- N3 — `test:cast-draft-changelog` cannot leave in this leaf even with a `DUP` finding: `merge-wiring.test.ts` (verify-root-collapse's list) reads its name. The double run stays until `verify-root-collapse` (D12).
- N4 — `finished-site-review-capture.test.ts`, `recording-driver-cleanup.test.ts` (hook-cli-test-audit) and `operator-dispositions.test.ts` (site-build-test-audit) read the assigned `finished-site-review/` folder. F1's deletion run and trims must keep them unchanged, and this leaf never edits them.
- N5 — The 512 KB `cheap` check itself lands in `verify-root-collapse`. A6's size scan here is a one-line command over the assigned and owned folders.
- N6 — `url-rule-local/` is read only by `url-rule.test.ts` cases inside `describe.skip` (operator decision OA1: re-record deferred, operator checks live). Their verdict is U4's choice. Either way, F1 deletes the folder if no surviving case reads it, or trims its transcript keeping both `includes` checks true.

## Implementation notes

### 2026-12-05 (implement start)

- Refresh: `origin/main` is still `3b481fb0de`, so the branch did not move and `AKROGON_BASE` stays `3b481fb0de`.
- Unit numbering for worker worktrees `/home/ivan/.akrogon/worktrees/framework/hook-lane-test-audit-u<N>`: u1 R1, u2 U1, u3 U2, u4 O1, u5 U3, u6 U4, u7 X1, u8 O2, u9 U5, u10 X2, u11 O3, u12 O4, u13 X3, u14 F1.
- Shared audit rules for audit and objection units are in `<leaf>/implementation/audit-common.md` (copied from D4, D5, D6, D9, D11, D12). Briefs are in `<leaf>/implementation/briefs/`. Workers are subagents; their report is their final message.
