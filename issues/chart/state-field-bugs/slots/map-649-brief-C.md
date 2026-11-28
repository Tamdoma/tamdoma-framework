# Map brief, slot C: state-field-bugs, #649 resume

You are slot C, mapping one parked leaf for a chart door (slot A, hc terminal t1xr) under full autopilot. Map independently: A's map is not shared until both finish. Work read-only in the repo: edit nothing except your return file, start no agents. Scratch experiments go under /tmp/claude-1000/map-649-C/ and are deleted when you finish.

## Reading rule

Read process text by named section for the step you are answering: locate a section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence.

## Context

- Repo /home/ivan/Work/infra/tamdoma/framework, registered key `framework`, default branch main, head f68f938659. Blocking check `bun run framework:verify:cheap`; merge check `bun run framework:verify` (issues/config.yaml).
- Intake: section `## Source: Tamdoma/tamdoma-framework#649` of /home/ivan/Work/infra/tamdoma/framework/issues/chart/state-field-bugs/INTAKE.md (verbatim seed). The other seeds in that file are already handed off; ignore them.
- Locks:
  - Session signposts: sections `## Taken` and `## Needs` of /home/ivan/Work/infra/tamdoma/framework/issues/chart/state-field-bugs/forks/signposts.md. Key: removing redundant code over adding; new functionality only when absolutely needed; deterministic proofs, no flaky tests; one fix at the owning layer. The door's reading in Needs: the standing 3b answer covers paid re-recording of the schema-spine stages for this leaf (a `by: standing` grant entry), so a paid re-record is allowed, run through `akrogon run-check`.
  - Earlier pick 3a, section `## Taken` (item 3a and the 2026-11-18 correction) of /home/ivan/Work/infra/tamdoma/framework/issues/chart/state-field-bugs/forks/state-field-fixes.md: one unit per template family whose `path` is the family's route file; `validatePartition` stays intact; the worker never reads the facts file. Rejected: member units sharing a path.
  - Final shape for this leaf: section `· #649` under Q3 of /home/ivan/Work/infra/tamdoma/framework/issues/chart/state-field-bugs/slots/state-field-fixes-final-shape-r3.md.
- Prior work, written 2026-11-18 against head f6d78babaa, so verify every claim against current main before relying on it:
  - Parked draft: /home/ivan/Work/infra/tamdoma/framework/issues/chart/state-field-bugs/slots/family-route-unit-draft/{brief.md,design.md,readiness.yaml}
  - Its four reviews: /home/ivan/Work/infra/tamdoma/framework/issues/chart/state-field-bugs/slots/leaf-review-{B,C,D,E}.md, sections on family-route-unit (and B F4, F5, F6).
  - Open review points carried in section `## Off route` of /home/ivan/Work/infra/tamdoma/framework/issues/chart/state-field-bugs/CHART.md.
- Main has changed a lot since 2026-11-18 (page-data-build-entry, derive-page-data, remove-agent-extraction, h1-from-seo-plan and others touched dev-build-astro, test-verify and batch-lane). Two handed-off charts touch nearby surfaces: issues/chart/repair-loop-closure (render coverage, page-unit derivation) and issues/chart/extraction-lane (per-member file shape at page-assembly-finalize). Open lifecycle work: run `akrogon status` in the repo.

## Task

Write a territory map for #649 on current main, proportional to the work:

1. Does #649 still reproduce at head? Cite path and function, or a scratch run with its command and output. If something already changed the mechanism (for example page data now derived by script), say what and by which commit.
2. The mechanism and the smallest fix that removes the class, under the locks above, and what that fix could break later.
3. For each open review point in CHART.md `## Off route` (family `unit_id` collision and `unit_type`; custom-page facts transport; owned consumers page-assembly.md, page-assembly-finalize.md, render-coverage.md, finished-site-review.md; form-key transport; model-written route versus fixture route; prep is prose so criterion 1 splits): does it still hold at head, and your answer with evidence.
4. Recordings: which `.claude/hooks/tests/fixtures/schema-spine/` recordings the change makes stale, the existing capture command and its budget parameters, and whether a fixture route or a re-recorded model route is the cheapest proof per standing design (/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md, the recorded-output and model-choice lines).
5. Material forks: each question the implementer would otherwise guess, with options, what each option breaks or invites over the work's lifetime, and your pick with reason.
6. Pitfalls a careful implementer would raise.
7. External operations or pre-existing key parts any done-criterion would rest on (existing checkers, existing recordings, the capture command), and the smallest free observation that proves each.
8. Overlaps with open leaves or other charts, by path.
9. Proposed leaf split, with only real dependencies as blocked-by.

Keep it under 1500 words. Cite evidence by path and function, never line numbers alone.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/state-field-bugs/slots/map-649-C.md, then run:

hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/state-field-bugs/slots/map-649-C.md"
