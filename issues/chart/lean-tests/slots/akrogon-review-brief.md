# Brief: route the akrogon door's lean-review proposals L1-L7 (slots B, C and D)

You are a consultant seat for the chart-issues door (A). Your slot letter is in the prompt that pointed you here. Write blind: do not read other slots' returns for this brief.

## Why

Operator, 2026-12-05, to the akrogon chart door (relayed by t126), verbatim: "pass everything to that agent and tell it to consult with consultants about your proposed changes and put it into a fork where it belongs." The proposals are not operator decisions; the operator decides each in a round.

Read, whole: `/home/ivan/Work/infra/akrogon/issues/chart/solo-leaf-implement/slots/lean-review-merged.md` (L1-L7), and as needed its sources `lean-review-{A,B,C,D}.md` and `tests-{B,C,D}.md` in the same folder.

Two facts from the akrogon door: its change (solo-leaf-implement) flips only akrogon itself to `implement: inline` and adds no leaf-size rule; it is still being charted, not merged. Framework's own key is `issues/config.yaml` `implement: subagents`.

## Where things stand in framework

- lean-tests (handed off 2026-12-04, cut rule re-opened 2026-12-05): `issues/chart/lean-tests/CHART.md` (Destination ends "Full verify at merge stays"; `## Pending steps`), `forks/cut-rule.md` `## Taken` 2026-12-05 entry (keep rule 1a, hold 2 until the operator's akrogon change merges, merged-area pass 3a, 60-minute cap and two-lane split toward a 6-minute verify 4a), `forks/regrowth.md`, `forks/kept-set.md`, `forks/flaky.md` `## Taken`. All framework leaves are paused (`akrogon pause`) with six stopped.
- lean-check-classes (open, A's current chart): `issues/chart/lean-check-classes/CHART.md` and `forks/*.md` `## Taken`. Hook checks outside walk state stop only on protection or objective facts; walk-state checks (phase, dispatch, lease, manifest, checkpoint, completion, approval records) go to lean-walk-control.
- lean-walk-control: not charted yet (`issues/chart/lean-walk-control/CHART.md` is a stub).
- Pending N3 (protection list) and N1.

## Task

For each of L1-L7:

1. Verify the proposal's key fact on today's code (path, command or record). Say if it is wrong or already done.
2. Place it: the chart and fork where it belongs (existing fork as a finding, a new fork in that chart, intake for an uncharted chart, or Off route), or reject it with the reason. A finding against a taken operator decision (for example L2 against "Full verify at merge stays") becomes a keep-or-change question.
3. For each item that needs an operator answer now (lean-tests items), write the question with options and your recommendation, the cost and risk of each in plain words, and what still catches the failure.
4. Say what needs no question (already covered by a taken answer, or a mechanism a leaf decides) and why.

Specific points to settle:
- L1: is flipping framework's `implement` key the operator's lean-tests resume condition, or a separate decision? Any framework skill or check that depends on subagents in implement?
- L2: how the renderer-sweep gate decides "fail closed" today, and whether path gating keeps the proof the Destination asks for. Name the suites and their measured times.
- L3: does cut-rule 1a (2026-12-05) already cover whole-file cuts and the catch record? Is the git-history scan before 2026-11-12 an addition, and how is it done cheaply?
- L4, L5: confirm the lease and pi-slot facts; place them (lean-walk-control intake, lean-check-classes, N3).
- L6, L7: measured times and where they belong (lean-tests 4a lane leaf, or another chart).

## Research

One practitioner source from 2026-08 to 2026-12 on path-gated or test-impact-selected merge suites, with date, URL and the quoted line. Do not repeat the sources in lean-review-merged.md.

## Limits

Read-only except your return file. No paid model calls. No full test lanes. Under 1,200 words.

## Return

Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/akrogon-review-<your slot letter>.md`. Codes: P1-P7 for the proposals, Q1... for operator questions, M1... for measurements.

Then run: `hc send t4vv "done <your slot letter>: <return path>"`
