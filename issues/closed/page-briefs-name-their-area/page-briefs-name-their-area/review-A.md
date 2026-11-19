# Review A: page-briefs-name-their-area

Slot A, check.review, 2026-11-19.

- Base: `0b944b0f8`.
- Reviewed head: `9ca8d3f89`. Six commits: the test commit, U1, U2, U3, U4 and a trailer-only commit.
- Diff: 114 files.

## Verdict: ready

No Fix and no Nit.

## Against the brief and design

The criterion test results are in the Evidence section.

- **Criterion 1:** `assemble-wireframes.ts` writes `page_role` and `services` from route facts on every page brief, and writes `area` when set. A single `.map` adds `Local facts about <area>, this page's own area` to the end of the page's `local-area` `required_topics`, with that entry's own source. Because the step runs after both kept and operator-added sections are built, both kinds get the topic. The stem brief gets no topic. Values come from `page`, never from a stem member.
- **Criterion 2:** the gate predicate adds `|| page.area !== undefined`. The code, subject and field are unchanged, so no new gate is added (design, signposts 3a). The detail names the rule, as the design asks ("the gate message names the rule").
- **Criterion 3:** the carry copies `sectionBriefs` whole, unchanged by this leaf.
- **Criterion 4:**
  - 85 page brief files were regenerated, and nothing outside `wireframes/briefs/` changed (checked with `git diff --name-only 704754292 5948c6f91 | grep -v /wireframes/briefs/`, which returned nothing).
  - The U4 regen logs exit 0.
  - The replay compares by value.
  - Buffalo `first/` regenerated alongside `run/`, as the recordings-and-split correction 1 (C) requires.
- **Interfaces:** `PageBrief` and `PAGE_BRIEF` gain optional `page_role`, `services` and `area`. Route facts always hold `page_role` and `services`, so "absent when route facts have none" applies only to `area`. The plan records this.
- **Exclusions:** the diff does not touch `office` or source computation, Step 5b, the allocator, writer docs or per-page order.

## Docs

Changed behavior: the page brief fields, the area topic and the widened `AREA_SECTION_MISSING` page set.

- `kit/contracts.md` §Local Area and §Briefs state all three.
- A repo-wide grep for the rule (`city_service` with `local-area`/`AREA_SECTION_MISSING`, excluding fixtures) finds only the five updated lines: `contracts.md:200`, `process-wireframing.md:59`, `section-skeleton.md:24`, `pool-stems.md:62` and `section-traceability.md:52`.
- `libraries/section-patterns.md:36` already lists "Location pages".
- `ia-spine/README.md` §Stage 6 says a change to assembly or the gate alone needs no re-record. The contracts prose change makes stage 6 formally stale, which the design defers to claims-need-a-record (D8).
- No `AREA.md` and no `LESSONS.md` line is in the diff.

## Tests and trailers

- No planned test was skipped, filtered or edited after planning.
- The planned tests and all fixture and recording changes landed before this review's runs, so the runs below are current.
- Fixture changes cite their source:
  - The gate fixtures cite D5, the widened rule the brief names.
  - The recordings cite the regen logs and criterion 4.
  - The phase guard needed one trailer per file, which commit `9ca8d3f89` supplies.

## Specific concern checked

The shared reader `wireframe.ts` changed. Three test files outside the configured checks import it (lesson 2026-11-12 mechanism). All three ran green on the reviewed head:

- `check rA-family-membership-spine: 0 …/implementation/check-rA-family-membership-spine-1795064130862-3834649.log` (24 pass).
- `check rA-wireframe-readers-move: 0 …/implementation/check-rA-wireframe-readers-move-1795064131667-3834963.log` (9 pass).
- `check rA-client-voice-spine: 0 …/implementation/check-rA-client-voice-spine-1795064142012-3835529.log` (188 pass, wall 11s).

## Evidence (from `implementation/report.md`, all on `de8e8f333`)

`9ca8d3f89` is a trailer-only empty commit on top of it, with the same tree.

- C1 `check c-wf-a1: 0`.
- C2 `check c-wf-a2: 0`.
- C3 `check c-wcp-a1: 0`.
- C4 `check c4-ia-spine: 0` (169 pass, 0 fail).
- `check sib-section-traceability: 0` (6/6).
- `check sib-wireframe-reader: 0`.
- `akrogon verify`: `verify leaf de8e8f3330332777370fe24c3439a6648f5b257f: green`.
- No grant or paid call.

## Open limitations, not findings

- The pool-stems model is not shown adding `local-area` to an area stem it builds. The re-record belongs to claims-need-a-record.
- No writer is shown reading the area topic. That belongs to #722.
