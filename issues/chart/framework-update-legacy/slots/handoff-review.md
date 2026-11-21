# Handoff review: framework-update-legacy (A, full autopilot, 2026-11-21)

One leaf goes to the framework repo's lifecycle. It stops the skill registry from printing 23 warning lines on every Skill call in a client repo that still holds old skill folders. Nothing else in this chart is built: the transition advice stays as the operator decided before.

Tree, registered repo `framework` (/home/ivan/Work/infra/tamdoma/framework), default branch main:

    issues/open/registry-scan-noise/
      ISSUE.md
      scan-kind-warning/ brief.md design.md readiness.yaml state.yaml   sources: #783, blocked-by: none

Scope: remove one WARN emit in `skill-registry.ts` `skillInfoFromFrontmatter`; prove quiet dispatch and resolver runs, the dispatch refusal by name, and the on-request `selftest` report. Excluded: folder removal or listing, any updater, release or Transition text change, validator changes.

Choices: signposts 4a and 6a (A's); forks/registry-warning.md O1, forks/dead-folders.md O1, forks/crossover-route.md 1a (all A's). No seed-decision fork. Finding for the operator in crossover-route.md: 30 client repos still hold an old updater that merges framework history and CI, and the release note tells them to run it; #780 and #781 stay open for the operator.

Grants: none (no live change, no paid or nested launch). Effective seats: repo and machine defaults; no model-sensitive work, so no `slots:` block.

Route: lifecycle. Direct is not offered: the door runs under autopilot.

Live-run line: none, no done-criterion needs a live run.

Pre-existing key parts: criterion 2 rests on the `handoff-schema.ts` refusal (proofs[0], invalid value only; the missing key is the leaf's own case); criterion 3 rests on `skill-registry.ts selftest` (proofs[1], PASS form only; the FAIL form is the leaf's own case); criterion 1 rests on nothing pre-existing beyond the repo's test harness. Nothing cut.

Usage: chart framework-update-legacy - operator wait 22.9 min, operator turns 1; A=68010, B=13984, D=89978 output (outcome done).

Checks: destination pull 2026-11-21T01:38:27Z ok (53 open issues); destination seeds matching the scope are only #780, #781, #783, mirrors unchanged; no collision at issues/open or issues/closed; presence check `[]`; `akrogon preflight` exit 0; leaf drafts reviewed by B and D (slots/leaf-review-B.md, leaf-review-D.md), corrections tagged.

Answer (A): approve this tree and contract.
