# Map brief: skills-typecheck (slot D)

You are slot D in a chart door's blind opening map. Map independently: do not read any other slot's map file under this folder (map-A.md, map-B.md, map-C.md, map-D.md) until you have written yours. Do not read issues/chart/mirrored-seeds-617-630/slots/ either; this map starts fresh.

## Task

The intake is one mirrored report, Tamdoma/tamdoma-framework#621: new `.claude/skills/**/*.ts` scripts are type-checked by no configured check, because `skills:typecheck` in package.json is a fixed file list. Write a proportional territory map:

1. Reproduce at framework HEAD (`git -C /home/ivan/Work/infra/tamdoma/framework log -1`), read-only: how many files the list holds, how many tracked `.claude/skills/**/*.ts` files exist (split test, fixture, `.d.ts` and script files), how many fall outside the list, and what `tsc` reports when run over the uncovered files with the list's own flags and with `tsc -p tsconfig.skills.json` (the intake says TS2688 stops it before checking). Count errors per file group and name the main error classes. Name every other tsconfig and `*:typecheck` script that already covers some skill files (for example `test:migrate-deploy-workers:typecheck`, `tsconfig.hooks.json`'s ambient include), and whether `tsconfig.skills.json` is used anywhere (editor, scripts, docs).
2. Find what already guards new-file coverage elsewhere in this repo (for example a scan that every test file is run by a script, `skills:scan`, `hooks:verify-libraries`) and whether one of those patterns fits here.
3. The material forks, each one precise question with its options: what the check covers (glob vs list vs list-completeness scan), what happens to today's failing files (fix all, exclusion list that may only shrink, per-file opt-out, or narrower flags), which tsconfig owns it (one config with include vs flags in package.json), test files and fixtures in or out, and how many leaves the work needs. Add the questions a practitioner would ask and pitfalls over the work's lifetime, including what each option could break or invite later (run time of framework:verify:cheap, consumers that vendor .claude/, a bulk type-fix leaf touching hundreds of files colliding with open leaves).
4. Note which parts change what blocks (`framework:verify:cheap` is the repo's blocking check in issues/config.yaml `checks`), since every change to what blocks is the operator's decision under the session's signpost 4a.
5. Name every external operation a leaf would call (none expected) and the cheapest real observation that would prove each before handoff.

Ground every claim in inspected files (path and function or script name, no line numbers needed), commands you ran with their counts, or a named outside source with URL and date read (TypeScript docs for include/exclude, `types`, TS2688); mark model-knowledge claims as such together with the searches you ran. Keep it compact: numbered findings (F1, F2, ...), forks (Q1, Q2, ...), pitfalls, and the proposed split into leaves.

## Intake (verbatim)

/home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/INTAKE.md (sections Scope and Source). Lesson: /home/ivan/Work/infra/tamdoma/framework/learnings/history/2026-11-13-skills-typecheck-fixed-list.md.

## Live surface

/home/ivan/Work/infra/tamdoma/framework/package.json (scripts skills:typecheck, hooks:typecheck, framework:verify:cheap, test:migrate-deploy-workers:typecheck, skills:scan), tsconfig.base.json, tsconfig.skills.json, tsconfig.hooks.json, tsconfig.tests.json, tsconfig.hooks-tests-fixtures.json, issues/config.yaml (checks), and the open leaves under issues/open/ (`akrogon status` from the repo root) to find collisions.

## Locks (binding; do not reopen)

- Session signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/forks/signposts.md, section Taken (picks 1a to 7a). In short: remove whole failure classes, silent production loss first, then late run stops, then run time, then tokens; a fix other fixes depend on goes first; fewer parts win; replace a fragile or duplicated part with one simpler part doing the same job; fix producers before adding checks, and every change to what blocks is the operator's (needs sheet); fix forward; one named record per internal fact.
- Operator 2026-11-12, whole session: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."
- Operator 2026-11-13: "yes, run everything you need to. Chart everything you need to. I told Yalepest about the forms, don't worry about it. Find the best solution for the future."
- SECURITY (operator, whole session): never read .env files (.env.example included) or any token value. Name keys only.
- Do not edit any file in the repo. Charting only. Scratch output goes under /tmp/claude-1000/ only.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/slots/map-D.md, then run:

hc send t3k "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/slots/map-D.md"
