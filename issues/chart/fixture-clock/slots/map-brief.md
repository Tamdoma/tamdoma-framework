# Opening map brief (blind) — framework seeds #521–#532

You are a consultant seat (B, C or D) on an autopilot chart door run by seat A. Work alone. Do not read other seats' maps. Do not edit any repository file. Write only your return file.

## Return path

Write your map to exactly: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/467583ed-6040-4e63-9d13-7bae34ed0d37/scratchpad/map/map-<YOUR SEAT LETTER>.md` (for example `map-B.md`). Write it once, complete, at the end.

## Reading rule

Read process text by named section for the step you are answering: locate the section first, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence beyond that.

## Operator's words (verbatim)

"Analyze the pulled issues, consolidate them and chart them out. Elegance, clarity and simplicity. All the fixes need to be done in the context of systems thinking: can we make something simpler, remove redundant code that breaks things, etc, instead of just cramming more and more code and patching to infinity."

Values to judge by: simplicity, function over form, removing over adding, systems thinking (what removes the whole problem class), speed and price.

## Intake (repo root /home/ivan/Work/infra/tamdoma/framework)

Twelve mirrored GitHub reports, read each in full:
- issues/seeds/521-admin-satellite-discard-fixtures-time.md — test fixture FIXTURE_NOW vs real-clock 30-day TTL; reproduced red on main today (4 fail), blocks the merge gate for every leaf.
- issues/seeds/522-after-513-a-forked-batch-whose.md — posttool-skill completion lost to hook-state lock timeout; recheck-completion cannot replay an unclaimed record.
- issues/seeds/523-dead-dilutor-blocks-a-never-deployed.md
- issues/seeds/524-suspected-root-cause-networks-planned.md — root cause of #523 and of #510 (issues/seeds/510-a-network-planned-before-the-462.md, already charted off-route in issues/chart/satellite-walk-unblock, left "for the next door").
- issues/seeds/525-satellite-foundation-init-put-every-site.md — hosting ledger assigns a same-client sibling network's accounts.
- issues/seeds/526-satellite-home-pages-still-share-one.md
- issues/seeds/527-satellite-design-lane-lets-the-designer.md
- issues/seeds/528-satellite-pages-print-the-raw-ranking.md
- issues/seeds/529-satellite-review-sites-repeat-one-12.md
- issues/seeds/530-satellite-sites-in-one-network-share.md
- issues/seeds/531-satellite-renderer-offers-only-a-flat.md
- issues/seeds/532-shopify-headless-commerce-blueprint.md

Reporters read consumer snapshots (release 521ffe4a); verify every claim against this repo's current main.

## Existing locks and history to respect (read CHART.md Destination/Forks taken/Off route sections only, as needed)

- issues/chart/satellite-walk-unblock (Off route: #510, #516, hook-state size bound; forks/dispatch-close.md)
- issues/chart/satellite-copy-variety, satellite-content-output, satellite-page-structure, satellite-sameness (#462 disjoint QA), satellite-nav-contract, satellite-identity-spread, dilutor-overlap (#502), satellite-hosting-assignment (#279), hook-budget, dispatch-records, resumed-agent-completion
- learnings/LESSONS.md entries dated 2026-10-29 (drift-locked plan values fix at consumer; cross-site repeat fix layer; veto recovery illegal after advance)

## Task

Produce an independent territory map, proportional to the work:
1. Group the twelve reports by shared root cause and observable outcome. Say which reports share one mechanism and which only look alike. Propose charts (one per outcome) and, within each, likely leaves; only an actual dependency orders work.
2. For each group: the material forks (decisions that change the outcome), each with options, your pick and why, and what each option could break or invite later, not only now.
3. Systems view: for each group, what could be REMOVED or simplified so the whole problem class goes away (for example a fixed writer requirement, a duplicate check, a rule that forces sameness), versus adding another detector or gate. Name the code or contract you would delete.
4. Pitfalls over the work's lifetime and what removes each (a part of the option, a probe, a done-criterion, an operator step).
5. Questions an experienced practitioner would ask that the reports do not.
6. Any external operation (API call, CLI, paid model launch) a fix would need, and whether it needs an operator credential or grant.

Cite inspected files as path plus function or section name, with the date read (2026-11-02). Mark low-confidence items. Keep it compact: notes, not prose.
