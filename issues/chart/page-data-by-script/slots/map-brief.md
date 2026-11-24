# Opening map brief, slots A, B and C

Same brief for every seat. Work blind: do not read any other seat's map file (map-A.md, map-B.md, map-C.md) until yours is written.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You still choose your own evidence and may locate other needed sections under the same rule.

## Goal (operator's words, verbatim)

"find systemic problems, simplify the bad parts, and make sure that the framework is as efficient, as cheap, and as fast as possible."

## Intake

The 34 seeds at /home/ivan/Work/infra/tamdoma/framework/issues/seeds/ numbered 795, 796, 797, 804-834.

## Locks

1. Every seed's `## Operator decision` section, verbatim, including its `Not in scope:` and `Done when:` lines. Settled; chart around them.
2. The session signposts, A's picks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/forks/signposts.md `## Taken` (1a one home per fact, derived by script downstream; 2a template family is the unit of work; 3a one executable contract per producer/consumer/checker; 4a hooks keep only hard safety and spend guards; 5a proof by committed fixtures and Buffalo replay, paid re-records cut into their own leaf; 6a new walks only, walk diffs ported as reference; 7a order: page data, browser review, templates, one home, contracts and gates, mini-blueprint path, hooks, analytics).

## Live surfaces

- Framework repo (destination), main at 154753429c: /home/ivan/Work/infra/tamdoma/framework. Entry: docs/reference-index.md.
- Buffalo Exterminators repo with the walk's uncommitted diff (installed framework release 33ddfafc5): "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators". Read only, never change it.
- Existing open charts in this door that already hold other Buffalo seeds (do not re-chart, but name overlaps): /home/ivan/Work/infra/tamdoma/framework/issues/chart/{writer-follows-spec,place-pages,local-page-plan,wireframe-brief-control,independent-fixes,browser-gate-cost}/CHART.md `## Destination`.

## Task

Write a proportional territory map:

1. Release lag: for each seed, does framework main already change the cited mechanism since release 33ddfafc5 (`git -C /home/ivan/Work/infra/tamdoma/framework log --oneline 33ddfafc5..HEAD -- <path>`)? One line per seed: unchanged, partly fixed (commit), or fixed (commit).
2. Systemic problems: the few root mechanisms behind the 34 seeds, each with its seed numbers and the inspected file evidence on main.
3. Proposed charts: group the seeds into charts by destination outcome (one observable outcome each, all in the framework repo), with the seeds each chart owns, any seed that is already moot once another chart lands, and actual dependencies between charts. Overlaps with the existing open charts named.
4. Per proposed chart: the material forks still open after the locks and signposts (each as one question with its options), practitioner questions, and pitfalls over the work's lifetime, including what each option could break or invite later.
5. Removals: layers, stored copies, gates, hook paths or agent stages that can be deleted outright, with the evidence that nothing else needs them.
6. Foreseeable operator-only needs (keys, grants, paid launches, human verification) not already in the signposts `## Needs`.

Cite path and symbol for every claim about code (no line numbers needed). Mark low-confidence items. Keep it under 250 lines.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/map-<your slot letter>.md, then run:

hc send t1xr "done <your slot letter>: <return path>"
