# Map brief: held-files, slot B

You are slot B, mapping independently. Do not read any other slot's map file (`map-*.md` in this folder) until told.

## Task

Write the opening territory map for this chart. Outcome sought: a large crawl never lands in a consumer's committed tree as an unpushable file, and the held-file list stops flooding prompt context. Two reports:

- #698: `seo-spider pull` downloads the VPS `crawl/` folder as `raw/`, including the Screaming Frog project `crawl.seospider` (155 to 165 MB on a 2,529-URL site), into `seo/<site>/crawls/<run>/raw/`. GitHub refuses files over 100 MB, `.gitignore` does not ignore it, and the `seo-spider-crawl` step stays held as `outputs never frozen` on every prompt after the blueprint completes.
- #699: the UserPromptSubmit hook output on a checkpoint answer or a drained completion notice appends the whole live held list, one line per path (363 lines, 114 KB on one project, 318 of them from one paused satellite walk), so Claude Code moves the context to a file and the checkpoint message shows only in a 2 KB preview.

Intake (read in full, it holds each report verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/held-files/INTAKE.md

Live surface (repo /home/ivan/Work/infra/tamdoma/framework at HEAD 38d6fe113, read-only; other landings move HEAD, record the sha you read). The reports were read on an older installed copy (release cdaafb3); verify each at HEAD:
- #698: `integrations/seo-spider/shared.ts` (`buildScreamingFrogCommand` passes `--save-crawl`; `classifyFileEntry`, `collectManifestFiles`, the pull and download path), `integrations/seo-spider/README.md` section "Where Crawl Results Go", `.claude/workspaces/seo/blueprints/technical-seo-audit.md` Phase Intent `seo-spider-crawl`, every reader of `raw/` and of `.seospider` (for example `.claude/skills/test-audit-technical-seo/kit/fixtures/modernmedicalfl-g2b-full/INDEX.md` says the project file is not an ingest input), the framework and consumer `.gitignore` templates, and why the crawl step's dispatch record was never frozen (`.claude/hooks/infrastructure/step-commit.ts` `freezeStepOutputs`, `.claude/hooks/posttool/skill-completion.ts` caller, `.claude/hooks/infrastructure/step-baseline.ts` `commitSourcesFor`).
- #699: `.claude/hooks/infrastructure/step-commit.ts` `readLiveHeldFiles`, its four print points (`.claude/hooks/userprompt/userprompt-controls.ts` `handleCheckpoint` and `handleCheckpointOverride`, `.claude/hooks/infrastructure/hook-state-tracking.ts` `takeCompletionNotices`, `.claude/workflow/scripts/advance-phase.ts` after an advance) and the reader command `.claude/hooks/scripts/held-files.ts`; `.claude/workflow/orchestrator/invoke-contract.md` (the sentence on held lines); `.claude/skills/admin-project-status/SKILL.md` Process. Whether the 318 paused-walk holds were correct holds, and whether any agent or step acts on the held lines or only reads them.
- Prior decision (lock unless a seed shows it wrong): the held list exists from leaf `hold-report/held-file-list` (report #580: billable records lost silently): /home/ivan/Work/infra/tamdoma/framework/issues/closed/hold-report/held-file-list/brief.md and design.md (binding decisions: one list by path, liveness at read time, printed at four points so a skill no longer reads only "passed" while files are held, an ignored path stays listed). Also `learnings/LESSONS.md` and `issues/closed/` leaves found by grep (#652 touched the same crawl folder).
- Consumer checkout (read-only): /home/ivan/Work/personal/MDConsultingNY/Doctor Lanna (may not hold the seo/ tree or hook state; say what you find).

Locks (session signposts): /home/ivan/Work/infra/tamdoma/framework/issues/chart/held-files/forks/signposts.md, sections `## Taken` and `## Needs`. In short: delete a check that cannot prove its claim and name what still catches the failure (2a); add a check only with owner, evidence, failure and recovery (3a); self-tests are one passing and one failing case on the property (4a); a check runs only on evidence the site can have, a missing artifact gets a named recovery, never a silent pass or dead end (5a); reproduce each seed at head, close a seed already fixed (6a); one leaf per root mechanism (7a). Hard limits: charting proofs and leaves read client repos read-only; no live client writes, deploys, crawls or paid calls without an operator grant row; committed fixtures use scrubbed synthetic domains.

Operator instruction for every map of this session (verbatim): "Make the consultants and yourself check if there are systemic issues and if something needs to be simplified Or cut down so that the system could work better. Think about it as a system stinker. Look at all the reinforcing and balancing loops and all of the stock and flow analysis to find the actual problems so the essence gets fixed and these don't pose future problems."

You may run read-only commands and existing tests (for example `bun test --isolate <file>`), and build scratch git repos or copies under /tmp/held-files-b/ only; write nothing in the framework repo or any consumer checkout. Run no `seo-spider` command that reaches the VPS, no CPU load generators and no `framework:verify`; other landings share this host.

## Map parts

1. Reproduction at head: for each report, does the defect exist at HEAD, and how did you show it (command or inspected path:line, result, date)? Say if a report is already fixed and by what.
2. Mechanism: the cause of each, with path:line, and whether the two share a root mechanism.
3. Systems: the stocks and flows (held entries in, held entries out; crawl bytes in the committed tree) and the loops that make the list grow without bound or never drain, and what removing one part would fix the class.
4. Forks: each material decision with options, what each could break or invite later, and your pick. Include the leaf split.
5. Pitfalls and what removes each.
6. Outside the intake: related findings recorded, not leaves.

Every claim carries path:line or a command result. Mark low confidence. Keep the map under 120 lines.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/held-files/slots/map-B.md, then run:

hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/held-files/slots/map-B.md"
