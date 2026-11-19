# Map D: held-files

Read at HEAD 38d6fe113 on 2026-11-18. Paths are relative to the framework repo. Scratch proof: `/tmp/held-files-d/repro.test.ts`, run with `TMPDIR=/tmp/held-files-d/tmp bun test --isolate /tmp/held-files-d/repro.test.ts` (2 pass). No other slot's map was read.

## 1. Reproduction at head

- R1 (#698, file lands): present. `integrations/seo-spider/shared.ts:594` passes `--save-crawl`. `shared.ts:836-842` (pull) and `shared.ts:904-906` (`--skip-crawl` download) copy the whole remote `crawl/` folder and rename it `raw/`. No size check and no exclusion exist (grep of `shared.ts` for size or limit: none). `.gitignore` has no `seo`, `crawl` or `raw` line (grep: none).
- R2 (#698, hold never clears): present. Scratch test P2 fed `commitStepOutputs` three frozen `commit` files plus one unproven root with reason `outputs never frozen`. Result: `outcome held`, `committed false`, 4 lines. After a manual commit of everything but `crawl.seospider`, 2 lines remain (the root and the file), the same shape as the intake's lines. After `*.seospider` is ignored, the file line still remains. After the file is deleted, it shows once and is gone on the second read.
- R3 (#699): present. `userprompt-controls.ts:192-195` and `:282-285`, `hook-state-tracking.ts:1011-1015` and `advance-phase.ts:1026-1028` join every line of `readLiveHeldFiles()`. `step-commit.ts:677-690` builds one line per entry with no cap. Scratch test P1: 318 held untracked files give 318 lines and 100,429 bytes on each read (intake: 363 lines, 114,117 bytes).
- R4 (consumer checkout): `/home/ivan/Work/personal/MDConsultingNY/Doctor Lanna` is at d965c1ab with no `seo/` folder, no `crawl.seospider` and no `.hook-state.json`. It is not the checkout the reports came from. The crawl record's real state could not be read.

## 2. Mechanism

- M1 (producer): the pull downloads a file nothing reads. No code reads `.seospider` (grep over `*.ts`: only `classifyFileEntry` at `shared.ts:267` and the flag). `kit/fixtures/modernmedicalfl-g2b-full/INDEX.md:14` says it is not an ingest input. `.claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/PROVENANCE.md:5` removed it from the fixture because it can embed machine and licence configuration. The VPS keeps the project in the run folder, since `--skip-crawl` downloads it again (`shared.ts:880-906`).
- M2 (unfrozen record voids the whole step): `advance-phase.ts:957-961` takes commit sources from every completed record of the phase. `advance-phase.ts:892-896` admits failed records that are superseded or accepted. A blocked completion never freezes (`skill-completion.ts:845-851`, also the early return at `:842` and the null position at `:872-887`; a killed run at `hook-state-tracking.ts:1655`). `step-baseline.ts:112-114` turns such a record into an unproven root. `step-commit.ts:494-513` then holds every changed path under that root and drops every proven candidate under it. The checkpoint route differs: it reads only the latest record (`hook-state-checkpoint.ts:464-467`). Low confidence that this is the path the report hit, since R4 blocks reading the record. The commit key time 1794945313060 is 2026-11-17T19:55:13Z, the entry time of the second crawl run, which fits a re-run phase.
- M3 (root never drains): the crawl step's root is the site folder `seo/doctorlanna-com` (intake line 52), so one untracked file in any run keeps the root listed (`step-commit.ts:634-635`). A held file that is later ignored stays by a binding decision (`issues/closed/hold-report/held-file-list/brief.md:25`).
- M4 (#699): the print points pass the stored list through unshaped. The list has one entry per path (`step-commit.ts:368-396`), and a held file stays until a person commits or deletes it (`step-commit.ts:636-640`).
- M5 (318 holds were correct): `changed since baseline: untracked` means the file was already untracked when the step started and the step changed it (`step-baseline.ts:310-331`). Holding it is the operator's 2026-10-12 decision. The hold is right. The print volume is the defect.
- Shared root: no. #698 is a producer defect (M1) plus a commit-source defect (M2). #699 is a print defect (M4). They share one stock, `held_files`.
- No agent or step acts on held lines. The only readers are the contract sentence (`invoke-contract.md:120`) and `admin-project-status/SKILL.md:23`.

## 3. Systems

- S1 stock, held entries. Inflow is automatic: every commit attempt and every record sweep writes (`step-commit.ts:583-596`, `hook-state-checkpoint.ts:748-770`). Outflow is manual only: a person commits or deletes. No step, command or agent drains it.
- S2 reinforcing loop, old dirt. A held file is untracked at the next step's baseline. Any later step that edits it holds it again as `changed since baseline: untracked`. One uncommitted step makes every later step over the same files hold. This is how one paused walk reached 318.
- S3 reinforcing loop, voided proof. One unfrozen record over a shared root voids the frozen proof of its sibling records (M2), so a retried step commits nothing and adds its whole output to the stock.
- S4 balancing loop that does not correct. Printing the list is the only pressure toward draining. Print cost grows with the stock (316 bytes per entry per prompt), but printing more does not raise the outflow. Past the inline limit the checkpoint message itself is hidden, so the signal destroys itself.
- S5 stock, crawl bytes in git. Each crawl adds one binary project (3.8, 17, 155, 165 MB in the intake). Small ones were committed, so history grows per crawl even when the push works. Step commit runs `git add` with a 2 s limit (`step-commit.ts:544`, `git-ops.ts:147`). A 165 MB add took 1.5 s on this idle host (scratch run), so large files sit at the edge of failing the whole step commit. Low confidence that this happened.
- Class fixes: removing the project from the download (M1) removes S5 and the #698 trigger. Printing a bounded summary removes S4's cost for any stock size. Fixing M2 cuts the S3 inflow.

## 4. Forks

- D1 where the project file goes.
  - O1 (pick) keep `--save-crawl`, and have the remote script move the project out of `crawl/` into the run folder before download. The VPS keeps it for the Screaming Frog GUI. Local `raw/` holds exports only. Delete the `.seospider` branch of `classifyFileEntry`. Could break: fixture manifests that list `crawl.seospider` as present-but-absent need the entry removed.
  - O2 drop `--save-crawl`. Fewest parts, but loses the project. `seo-spider-shared.test.ts:277` pins the flag. Needs the operator to say the project is never opened.
  - O3 ignore `*.seospider` through the managed `.gitignore` block (`admin-factory-update/scripts/root-files.ts:14-23`). Guards the symptom, still downloads 165 MB, and does not clear a hold already made (R2).
  - O4 size check in step commit. A new check with no owner need once O1 lands (signpost 3a).
- D2 files already in consumer trees. Pick: no migration. The leaf names the recovery: delete `raw/crawl.seospider`, and the line shows once more and leaves (R2). Signpost 5a.
- D3 what the four print points show.
  - O5 (pick) one line per step and reason with a count, plus one line naming `bun .claude/hooks/scripts/held-files.ts` for the paths. The reader command keeps the full list. Bounded by steps times reasons. Keeps the prior decision's purpose: a skill never reads only "passed" while files are held.
  - O6 full list under a threshold, summary above. Two modes for one job.
  - O7 print only the current blueprint's holds. Hides billable-record holds from another walk, the #580 failure.
  - O8 print only new holds since the last print. Needs new state per entry.
  - Lock check: the prior decision says the list is printed at four points. O5 changes the form, not the points or the list. `invoke-contract.md:120` and tests `held-files.test.ts:540` and `:568` change with it.
- D4 unfrozen failed record at phase close.
  - O9 (pick) a failed record that the same close judged superseded or accepted adds no unproven root. Retry transfer already moves its pages to the retry (`step-commit.ts:100`). Could invite: a failed attempt's stray file that no retry claims goes unlisted. The leaf must show it still lists as old dirt at the next baseline, or keep it listed without voiding siblings.
  - O10 keep. Every retried step holds its full output.
  - Gate: reproduce by fixture first (failed record plus passed record, same root, `advance-phase.ts`). If the passed files commit, close with no leaf (signpost 6a).
- D5 leaf split (7a): L1 `crawl-project-stays-remote` (D1, D2, integration only). L2 `held-print-summary` (D3, hooks only). L3 `superseded-record-root` (D4, hooks, gated on its fixture). L2 and L3 both touch `step-commit.ts` readers and callers, so order L2 then L3.

## 5. Pitfalls

- P1 a gitignore fix looks complete but leaves existing holds listed forever (R2). Removed by D1 O1 plus the D2 recovery.
- P2 a line cap that truncates silently hides billable-record holds. Removed by a count per group, so the total always shows.
- P3 the summary test pins the line text. Removed by asserting counts and that the output size does not grow with entries (signpost 4a).
- P4 L1's proof must not reach the VPS. Removed by the existing fake runtime `scpDownload` in `integrations/tests/seo-spider-shared.test.ts`, with a scrubbed synthetic domain.
- P5 moving the project on the VPS changes the remote script, which only a live crawl exercises. The leaf proves the built command text and the local file set. A live run needs an operator grant row.
- P6 L3 charted on a guessed cause. Removed by the D4 gate.

## 6. Outside the intake

- X1 the stock has no drain. A held file leaves only by a hand commit or delete, and no output says which to do. The prior chart recorded "committing held files after overlap ends is the operator's question". Operator decision, not a leaf.
- X2 step commit has no size bound for any file class, and its `git add` limit is 2 s. Another large output would repeat #698.
- X3 the step root for the crawl is the site folder, not the run folder, so old runs' leftovers attach to new steps (M3).
- X4 `.hook-state.json` was 136,706 bytes with 318 entries in P1. Every hook reads and rewrites it.
- X5 the project file may embed licence configuration (`PROVENANCE.md:5`), and small ones are already in consumer git history.
- X6 the named consumer checkout is stale (R4). A proof that needs the live record needs the real path from the operator.
