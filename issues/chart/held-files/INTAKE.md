# Intake: held-files

## Scope

Destination repo framework. A large crawl never lands in the committed tree as an unpushable file, and the held-file list does not grow every prompt. Grouped by A under full autopilot (split by root mechanism, signpost 7a). Seeds #698 #699.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#698
- GitHub: Tamdoma/tamdoma-framework#699
- Operator: door t1xr 2026-11-18T17:46:05Z, message below

## Source: operator door t1xr 2026-11-18T17:46:05Z

chart all, full autopilot. Don't chart these ones, we'll chart them manually: [Image #3]. These are very important, so we have to go through those together later because I want to be involved in this process. These are the ones that are for fixing the information architecture and wireframing process that we built just recently, yesterday, and in the last seven days.

[Image #3, transcribed by A:]
Framework issues filed today:
- #694: IA v4 output drops the Page Summary and Template Registry, and page-plan.yaml has no TYPE or pageType.
- #696: page keywords keep "near me", hubs get no wider area, and geo service pages have no keyword rule.
- #697: the region is picked by volume alone, and regions that name an office city are refused.
- #703: no service-in-geo-area or commercial pages are planned, and the added ones fail the page plan check.
- #704: the page plan check refuses a homepage that is also the main office's landing page.
- #707: titles and H1s ignore the IA keyword (filed just now).

Context: the operator was answering A's offer "Do you want me to chart #685 to #704? Reply `chart all`, or name the issues to start with. Add `autopilot` if I should run it without asking."

## Source: Tamdoma/tamdoma-framework#698

# technical-seo-audit downloads a 155-165 MB raw/crawl.seospider into the committed seo/ tree on every crawl; it cannot be pushed to GitHub (100 MB limit) and keeps the seo-spider-crawl step held as "outputs never frozen" after the blueprint completes

Source: Tamdoma/tamdoma-framework#698
URL: https://github.com/Tamdoma/tamdoma-framework/issues/698

Origin repo: MDConsultingNY/doctor-lanna

Unverified intake.

## Observation

On release `cdaafb3cab4e60e5fc8a8ced5746d9c368924b52`, blueprint `seo/technical-seo-audit` (`artifact_root: seo/`), every `bun run integration seo-spider pull` for doctorlanna.com (2,529 URLs, full export tier) wrote a Screaming Frog project file into the run's `raw/` folder:

| Run | `raw/crawl.seospider` |
| --- | --- |
| `2026-11-17T10-52-27Z-4ae810b5` | 155 MB |
| `2026-11-17T19-55-48Z-b0fb186a` | 165 MB |
| `2026-11-18T10-14-43Z-54223fda` | 165 MB |

GitHub rejects files over 100 MB, so these files cannot be committed to a GitHub remote. `.gitignore` does not ignore them. After the blueprint reached `phase: completed`, the step-commit ledger still reports on every prompt, for each run:

```
held: outputs never frozen — seo/doctorlanna-com (step seo-spider-crawl, skill test-audit-technical-seo, commit phase:technical-seo-audit:seo-spider-crawl:1794945313060)
held: outputs never frozen — seo/doctorlanna-com/crawls/2026-11-17T10-52-27Z-4ae810b5/raw/crawl.seospider (step seo-spider-crawl, ...)
```

Smaller crawls from June on the same site (3.8 MB and 17 MB `crawl.seospider`) were committed, so this shows on larger sites.

## Location

- `integrations/seo-spider/shared.ts:267` (`classifyFileEntry` types `.seospider` as `report`)
- `integrations/seo-spider/README.md:114` (`crawl/` downloaded as `raw/`)
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md:66` (raw evidence to `seo/<site-slug>/crawls/<timestamp>/`)
- `.claude/hooks/infrastructure/step-baseline.ts:113`, `.claude/hooks/infrastructure/step-commit.ts:610-689` (held list)
- `.gitignore`

## Reproduction

1. Run `seo/technical-seo-audit` on a site large enough that the Screaming Frog project exceeds 100 MB (about 2,500 URLs with the full export tier here).
2. After `seo-spider-crawl`, see `seo/<site>/crawls/<run>/raw/crawl.seospider` over 100 MB, untracked and not ignored.
3. Commit the run without that file (it cannot go to GitHub) and finish the blueprint. The `held: outputs never frozen` lines for the crawl step stay on every prompt.

Seen on 3 of 3 runs.

## Expected behavior

Not provided.

## Urgency

Every large-site crawl produces a file that cannot be pushed to a GitHub remote, and the step stays held with no way to clear it, adding held lines to every prompt. Workaround: commit every crawl file except `raw/crawl.seospider` by hand and ignore the held lines.

## Suspected cause

Supported hypothesis: the seo-spider pull copies the whole VPS `crawl/` folder, including the `.seospider` project, into the committed `seo/` artifact tree, and nothing excludes or size-checks it. The `seo-spider-crawl` dispatch record has no frozen list (`step-baseline.ts:113` returns `outputs never frozen` with the step's roots), and per `readLiveHeldFiles` a root entry is kept while any porcelain path exists under it, so the untracked project file keeps the root held indefinitely.

View: both (reporter observation, agent reading of the hold rules).

Files read: `integrations/seo-spider/shared.ts:255-285`, `integrations/seo-spider/README.md:100-118`, `.claude/workspaces/seo/blueprints/technical-seo-audit.md:60-70`, `.claude/hooks/infrastructure/step-baseline.ts:95-120`, `.claude/hooks/infrastructure/step-commit.ts:600-615`. These are the consumer's installed copies from release `cdaafb3`, not the destination source.

Not inspected: why the `seo-spider-crawl` record was never frozen (whether the step commit refused the file or never ran for this step), and whether the pull step uses `crawl.seospider` after download.

Related reports: Tamdoma/tamdoma-framework#652 (closed; `unit-outcomes.json.lock` left in the same crawl folder, a different file). Searched Tamdoma/tamdoma-framework, all states: author @me since 2026-11-16 (limit 30), "seospider raw", "crawl.seospider", "seospider commit", "outputs never frozen" (limit 6-8). No covering report found.

## Source: Tamdoma/tamdoma-framework#699

# UserPromptSubmit appends the whole held-file list, one line per path, to checkpoint answers and notices: 363 lines (114 KB) per prompt on one project, saved to disk as oversized hook output

Source: Tamdoma/tamdoma-framework#699
URL: https://github.com/Tamdoma/tamdoma-framework/issues/699

Origin repo: MDConsultingNY/doctor-lanna

Unverified intake.

## Observation

On release `cdaafb3cab4e60e5fc8a8ced5746d9c368924b52`, the `UserPromptSubmit` additional context grew past Claude Code's inline limit on each checkpoint answer and notice-bearing prompt in one session. Claude Code saved it to disk instead ("Output too large (101.9KB)", then 102.4 KB, then 110.7 KB). The latest one had 363 lines and 114,117 bytes. Nearly all of it was the held list, one line per path:

| Held reason | Lines |
| --- | --- |
| `changed since baseline: untracked` | 318 |
| `outputs never frozen` | 43 |
| `changed since baseline: dirty-tracked` | 1 |
| `commit pending at phase close` | 1 |

Example lines:

```
held: changed since baseline: untracked — seo/satellite-network/doctor-lanna-manhattan-ny-2026-11/site-9/04-content/evidence/tribeca.json (step content-review, skill write-review-copy, commit dispatch:.spec/workspaces/seo/orchestrator/handoffs/2026-11-14T11-00-00Z__content-review.json:1794654126465)
held: outputs never frozen — seo/doctorlanna-com/crawls/2026-11-17T10-52-27Z-4ae810b5/raw/crawl.seospider (step seo-spider-crawl, skill test-audit-technical-seo, commit phase:technical-seo-audit:seo-spider-crawl:1794945313060)
```

The 318 untracked lines come from one paused `satellite-network-v2` walk with uncommitted content files. The same list repeated on every prompt that carried a checkpoint answer (`A`, `good enough`) or a notice, while the session ran a different blueprint (`technical-seo-audit`).

## Location

- `.claude/hooks/userprompt/userprompt-controls.ts:192-195` and `:282-285` (checkpoint resolve and skip append `readLiveHeldFiles().lines`)
- `.claude/hooks/infrastructure/hook-state-tracking.ts:1005-1016` (notice drain appends `readLiveHeldFiles().lines`)
- `.claude/hooks/infrastructure/step-commit.ts:600-689` (`readLiveHeldFiles`, one line per held entry)

## Reproduction

1. Pause a blueprint walk that has many uncommitted outputs (here about 318 satellite content files).
2. Work in another blueprint and answer a checkpoint, or send any prompt that drains a notice.
3. The additional context lists every held path again. Seen on every such prompt in the session.

## Expected behavior

Not provided.

## Urgency

About 114 KB of repeated context per affected prompt. Claude Code moves it to a file, so the checkpoint message itself ("Checkpoint approved for ...") is only visible in a 2 KB preview, and the full list costs context each time it is read. No workaround other than committing or discarding the paused walk's files.

## Suspected cause

Supported hypothesis: both prompt paths join `readLiveHeldFiles().lines` in full, and `readLiveHeldFiles` emits one line per held entry with no grouping, count or limit. A paused walk with hundreds of uncommitted files therefore puts hundreds of lines into every checkpoint answer and notice, including in an unrelated blueprint.

View: agent (from reading the hook code against the observed output).

Files read: `.claude/hooks/userprompt/userprompt-controls.ts:185-292`, `.claude/hooks/infrastructure/hook-state-tracking.ts:1005-1016`, `.claude/hooks/infrastructure/step-commit.ts:600-615`. These are the consumer's installed copies from release `cdaafb3`, not the destination source.

Not inspected: whether other hooks also print the list, and whether the held entries for the paused walk are correct.

Related reports: Tamdoma/tamdoma-framework#698 (open; one source of the `outputs never frozen` lines here, a different defect). Searched Tamdoma/tamdoma-framework, all states: author @me since 2026-11-16 (limit 30), "held lines prompt", "held_files", "outputs never frozen", "hook output too large" (limit 6-8). No covering report found.

## Agent findings

Both reports reproduce at HEAD 38d6fe113 (all five maps, slots/map-merged.md). #698: the pull copies the whole remote `crawl/` folder, project file included, on the fresh and the reuse path; since #680 a residue-accepted crawl completion can also reach the freeze, so the 160 MB file can be committed into HEAD or fail the 2 s `git add` limit, depending on the host (slots C, D, E). #699: three automatic print points and advance-phase stdout join one line per held entry; 363 entries give 364 lines and 42 to 109 KB depending on path length. The 318 paused-walk holds are correct holds under the 2026-10-12 rule. Doctor Lanna's local checkout is an April snapshot with no seo/ tree and no hook state.
