# Map brief: library-tests (opening map, blind)

You are a consultant seat for the chart door (seat A, hc t3k) in the framework repo at /home/ivan/Work/infra/tamdoma/framework. This is an independent opening territory map. Do not read any other seat's map file under /home/ivan/Work/infra/tamdoma/framework/issues/chart/library-tests/slots/ (map-A.md, map-B.md, map-C.md, map-D.md) until you have written yours. Change no repository file other than your return file.

## Intake (verbatim scope)

Read /home/ivan/Work/infra/tamdoma/framework/issues/chart/library-tests/INTAKE.md in full. Scope: the `*.test.ts` files directly under `.claude/skills/_shared/libraries/` that no `package.json` script runs (11 of 16 on 2026-11-12, among them `satellite-review-records.test.ts`) run at merge, through the existing `test:audit-satellite-network` script that `framework:verify:core` runs.

## Live surface

- /home/ivan/Work/infra/tamdoma/framework/package.json scripts `test:audit-satellite-network`, `framework:verify:core`, `framework:verify`, `framework:verify:cheap`, `test:landing-census`, `test:satellite-content`, `test:homepage-design`, `hooks:selftest`.
- The 16 files `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/libraries/*.test.ts`. A's count on 2026-11-12: unreached by any script chain from `framework:verify` are tree-hash, page-measure, page-measure-runtime, page-measure-full-id, page-measure-lifecycle, homepage-design, static-http, build-record, satellite-site-capture, chrome-copy, satellite-review-records. Reached: landing-census, ranked-window, provider-ranking, site-design, site-design-constraint. Check this yourself.
- /home/ivan/Work/infra/tamdoma/framework/issues/config.yaml: `checks` (cheap, run per leaf) and `merge_checks` (`framework:verify`, run at merge).
- /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md line dated 2026-11-12 "changing a function's output can break a sibling test that no configured check runs".
- /home/ivan/Work/infra/tamdoma/framework/.claude/guides/testing.md.

## Locks

- Mode: full autopilot. The session's signposts are in /home/ivan/Work/infra/tamdoma/framework/issues/chart/library-tests/forks/signposts.md (read sections `## Taken` and the `## Needs` lines naming "library test files"). Key: 1a remove a whole failure class, fewer parts wins; 3a replace fragile or duplicated parts, delete what nothing routes to, name what still catches a failure; 4a every change to what blocks is the operator's decision.
- The operator approved this item as a change to what blocks ("optionals - your recommendations", adopting A's yes on N4 late item library test files). Any wider change to what blocks (more test files elsewhere, a new guard check) is not covered by that approval and would need a new operator row.
- Operator instruction, whole session: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."
- Do not read .env files or Formspark tokens.
- A leaf branch carries code only: nothing under `issues/`.

## Task

Write a proportional territory map: the material forks (questions whose answer changes the outcome), practitioner questions and pitfalls over the work's lifetime, what each option could break or invite later. Ground every claim in inspected files (path and what you saw) or commands you ran. Questions worth settling include, but are not limited to: do the 11 files pass at HEAD, how long they take, whether any launch a browser or need network or env; whether a failing or slow file should be fixed, cut, or deleted (and what still catches its bug); whether listing files by name or by a glob is better and what a glob would also pick up; whether `test:audit-satellite-network` is the right home or a different existing script is; whether the five files already run elsewhere should move; and whether the wider class (A counted about 108 unreached `*.test.ts` across `.claude/`) belongs in this chart or stays recorded only. Keep it short: a list of forks, each with options, your pick, the reason and the evidence; then pitfalls; then anything else you would ask.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the test files and package.json are the subject here). Name sections, never line ranges.

## Report step

1. Write your map to the exact return path: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/library-tests/slots/map-<your slot letter>.md` (B writes map-B.md, C writes map-C.md, D writes map-D.md).
2. Then run: `hc send t3k "done <your slot letter>: <return path>"`.
