# Chart map brief, review-by-template, slots A, B and C

Same brief for every seat. Work blind: do not read map-A.md, map-B.md or map-C.md in this folder until yours is written. You may read the shared opening map /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/map-merged.md (section "Forks per chart", K2 line) as a carry.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You still choose your own evidence and may locate other needed sections under the same rule.

## Goal (operator's words, verbatim)

"find systemic problems, simplify the bad parts, and make sure that the framework is as efficient, as cheap, and as fast as possible."

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/review-by-template/INTAKE.md: seeds #804, #827, #828, #829, #815 copied verbatim. Working outcome (to be settled by this map): the browser review judges one page per template family plus custom pages, reports findings by cause with route lists, never re-raises an answered decision, re-judges only changed renders, and a walk stops at a stated exit.

## Locks

1. Each seed's `## Operator decision` section in INTAKE.md, verbatim. #804: a browser look at least one page per template is part of the process. #827, #828, #829: "The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check." All: fix in the framework.
2. Session signposts, A's picks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-by-template/forks/signposts.md `## Taken` (2a: the template family plus each custom page is the unit of capture, review, findings and repair; the whole site is covered once by script. 1a: one home per fact or decision. 3a: one executable contract that writer and checker import. 5a: proof by committed fixtures and Buffalo replay, any paid re-record cut into its own leaf. 6a: new walks only.)
3. Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md, "Standing design lines", especially the line on what a script may decide (no count, share or score stands in for a model's choice; a round cap needs a named source).

## Live surfaces

- Framework repo (destination), main at HEAD: /home/ivan/Work/infra/tamdoma/framework. Entry: docs/reference-index.md.
- Buffalo Exterminators repo (read only, never change it): "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators". Its walk logs and findings are under `.spec/workspaces/website/logs/testing/test-verify/`. Its installed framework is older than main (main 1533d719d7 plus local commits); main has 971 commits since.
- Closed framework leaves that already touch this area, landed on main after the Buffalo install (read their brief.md and check what main now does): issues/closed/route-pass-reuse/capture-review-reuse, issues/closed/repair-loop-closure/{page-unit-from-page-map, shared-cause-repair-rule, repair-gate-exits, upstream-findings-to-operator, gate-rerun-supersede}, issues/closed/review-freshness/hash-only-freshness, issues/closed/snapshot-page-reuse/snapshot-page-reuse.
- Handed-off waiting work in this repo: issues/chart/browser-gate-cost/CHART.md (its leaf draft `site-review-rerecord` waits on a paid re-record of `.claude/hooks/tests/fixtures/finished-site-review/recordings/`).

## Task

Write a proportional territory map for this chart only:

1. Per seed, what main does now for the cited mechanism (path and symbol), and whether a landed leaf already changed it: unchanged, partly fixed, or fixed.
2. The material forks still open after the locks and signposts, each as one question with two or three options, what each option removes, and what it could break or invite later. At least cover: what the review's unit and sample are (which family member, how custom pages and the site-wide script pass fit); where the #804 look lives (agent look per family in the existing review vs a new script check, given the "no new check" locks on the sibling seeds); the reuse key (rendered capture hash vs dependency graph vs per-family); the answered-decision home; findings by cause; the walk's stop rule without a count standing in for a model's choice; #815's fix site (data-side tag strip vs shared text normalizer).
3. Removals: steps, keys, rules or stored state this chart can delete, with evidence nothing else needs them.
4. Proof: which done-criteria need a model or browser stage, what committed recordings or Buffalo artifacts can replay them, and whether any leaf needs a paid re-record (and how it relates to browser-gate-cost's waiting re-record).
5. Pitfalls over the work's lifetime (capture stability, sampling missing a broken member, decisions going stale, etc.) and what removes each.
6. A proposed leaf split by outcome with actual dependencies only.
7. Foreseeable operator-only needs not already in signposts `## Needs`.

Cite path and symbol for every code claim. Mark low-confidence items. Keep it under 200 lines.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-by-template/slots/map-<your slot letter>.md, then run:

hc send t1xr "done <your slot letter>: <return path>"
