# Map A: held-files

HEAD read: 38d6fe113, 2026-11-18.

## 1. Reproduction at head

- #698 present. `integrations/seo-spider/shared.ts` `buildScreamingFrogCommand` passes `--save-crawl` with `--output-folder <run>/crawl`; the pull runs `scp -r <run>/crawl` into the local run dir and renames it `raw/` (`shared.ts`, download block after the remote crawl, `fsp.rename(... 'crawl' ... 'raw')`). Nothing filters, size-checks or ignores `*.seospider` (grep of `integrations/`, `.claude/` and `.gitignore`: only `classifyFileEntry` names it, typing it `report`). `collectManifestFiles` lists every file in `raw/`, so manifest `files` names it.
- No reader of the project file: grep for `.seospider` / `load-crawl` outside tests finds only `classifyFileEntry`; `.claude/skills/test-audit-technical-seo/kit/fixtures/modernmedicalfl-g2b-full/INDEX.md:14` says the 21 MB `crawl.seospider` is "not an ingest input" and was left out of the fixture.
- #699 present. `userprompt-controls.ts` `handleCheckpoint` and `handleCheckpointOverride` join `readLiveHeldFiles().lines` in full; `hook-state-tracking.ts` `takeCompletionNotices` appends the same; `advance-phase.ts` prints the same after an advance. `readLiveHeldFiles` (`step-commit.ts`) emits one line per entry, no grouping or limit.
- Doctor Lanna checkout (`/home/ivan/Work/personal/MDConsultingNY/Doctor Lanna`) has no `seo/` tree and no `.spec/orchestrator/.hook-state.json`; the report's counts cannot be re-read locally (low confidence on the paused-walk holds being correct).

## 2. Mechanism

- #698: the integration downloads the whole remote output folder, which holds a by-product (the SF project file) no step reads. Size grows with site size; above 100 MB it cannot be pushed. The step's root hold (`outputs never frozen — seo/<site>`) stays because `readLiveHeldFiles` keeps a root while any porcelain path is under it, and the untracked project file is one. The file entry for the project file also stays: gitignoring it would not drain it, because an ignored path is untracked and stays listed (held-file-list binding L5).
- Why the crawl record was never frozen: freeze runs only in `skill-completion.ts` `commitVerifiedStepOutputs` at verified completion; the commit key `phase:...` comes from `advance-phase.ts` or checkpoint `resolveGateTransition`, so the phase closed with an unfrozen record (completion did not verify, or the step ran outside a fork completion). Not reproduced; recorded as a question, not a leaf.
- #699: the print format, one line per path, at three automatic print points that run in any blueprint.
- Shared root: both are held entries whose only outflow is a manual commit or delete, printed per path. They do not share code to change: #698 is the integration's download, #699 the held-list rendering.

## 3. Systems

- Stock: held entries. Inflow: every step commit that holds, every phase-close sweep. Outflow: only a commit or delete of the exact file, or an empty porcelain under a root. No automatic outflow, by design (#580).
- Reinforcing loop R1: a file held untracked sits in the next step's baseline as dirty, so when the next step edits it, `classifyFrozen` holds it again as `changed since baseline: untracked` (`step-baseline.ts` `classifyFrozen`). Once held, a file stays held across every later step until a human commits it. The 318 paused-walk lines are that stock.
- Reinforcing loop R2: a root hold over a whole site folder (`seo/<site>`) drains only when nothing under it is dirty; each later crawl run adds untracked files under the same root, and the 165 MB file can never be committed, so the root never drains.
- Flow of bytes: each large-site pull adds about 160 MB to the working tree that cannot be pushed; the VPS run folder is never removed either (no `Remove-Item` in `shared.ts`), a second stock without outflow (outside the intake).
- Print cost scales with the stock: 363 lines per affected prompt. Grouping removes the scaling; it does not change the stock.
- Removing one part: not downloading the project file ends R2 for crawls; a grouped print ends the context flood for any stock size. R1 is the #580 decision (holding overlapping or dirty files) and stays.

## 4. Forks

F1 · How does the project file stay out of the committed tree?
- 1a (pick) The pull deletes `raw/*.seospider` locally right after download, before the manifest is built; the VPS copy stays. No external operation changes (same SSH crawl, same `scp -r`), so no live proof is needed. Cost: the 160 MB still crosses the wire per pull.
- 1b Drop `--save-crawl` from the SF command. Removes the file on the VPS too. Cost: SF docs (screamingfrog.co.uk user-guide/general, read 2026-11-18) say only "Save the completed crawl" and do not say exports run without it, so a live VPS crawl proof is needed, which waits for an operator grant; and it removes the operator's way to reopen the crawl on the VPS.
- 1c Gitignore `*.seospider`. Rejected: an ignored file stays held (L5), and the bytes stay on disk.

F2 · What do the automatic print points show?
- 2a (pick) One line per group of (reason, step, skill, commit key): count, the deepest common directory, and the command `bun .claude/hooks/scripts/held-files.ts` for the full list. The reader command keeps the full per-path list. Keeps #580's visibility ("a skill no longer reads only passed") at a bounded size.
- 2b Print only holds of the current walk. Rejected: hides the billable-records case #580 exists for.
- 2c Stop printing at prompts, keep advance-phase and the command. Rejected: reverses a binding decision with no new evidence.
- 2d Cap at N lines. Rejected: a number with no named source, and which lines get cut is arbitrary.

F3 · Leaf split: two standalone issues, one leaf each, framework repo, no `blocked-by`: `crawl-project-local` (#698) and `held-list-summary` (#699).

## 5. Pitfalls

- A grouped line that hides the path of a billable file: removed by the group line naming the common directory and the full-list command; done-criterion: the command still prints every path.
- Grouping key differs across print points: removed by one pure render helper the three automatic points call.
- Deleting the project file breaks a reader: none found (grep above); done-criterion: the pull's manifest and `raw/` hold no `.seospider` and ingest fixtures pass.
- Existing consumer runs keep their held file: removing it by hand drains it (missing once, then dropped, by design). Named in the README, not migrated (5a: no consumer file writes from the framework).

## 6. Outside the intake

- VPS run folders never removed (no remote cleanup in `shared.ts`).
- Crawl step's record unfrozen at phase close: cause not reproduced.
- R1 compounding holds: the #580 decision; recorded for the operator.
