# Intake: framework-check-review

## Scope

One operator note, no GitHub report. The operator asked on 2026-11-11 whether the framework needs so many scripts and checkers, and then added this chart to the session's list. Destination and grouping are written by fresh A after its map.

## Provenance

- Operator: 2026-11-11 door pane t3k, the question about scripts and checkers and the answer to round 3 of writer-checker-rule-source
- Operator: 2026-11-11 door pane t3k, autopilot switch-on and the no-new-issues instruction

## Source: operator 2026-11-11 check question

"Something to think about. Do we even need that many scripts and checkers all over the place? They're just blocking everything all the time. I think we need to reduce the overall complexity of the framework because the new models are so good so that we don't constrain them too much by deterministic code that is pointless. What do you think?"

Then, answering round 3 of writer-checker-rule-source (its forks/check-reduction.md), question 1 option 1a: "1a | 2a | 3a | 4a | 5a"

The record of what that answer added is in the session's signposts (`forks/signposts.md`, `## Taken`): one chart at the end of the session's order, framework-check-review, the same question for the rest of the framework (other lanes, hooks, test gates, work repeated over unchanged bytes). The chart name is A's. Every proposed removal of a check is the operator's decision in this chart's rounds.

## Source: operator 2026-11-11 autopilot switch-on

"1a | 2a | 3b | From now on, do these on autopilot."

Sent while the door was recording that answer: "Don't pull any new issues, finish these first."

A's reading, not operator words: "these" is the rest of this session's chart list in its recorded order (in-flight-plan-upgrade, unnamed-verify-reds, batch-library-selection, humanizer-occurrence-count, directions-duplicate-site, review-metadata-suffix, framework-check-review, topic-theme-fit). The first three picks answer the replan-contract round of in-flight-plan-upgrade and stay the operator's. Nothing new is imported this session.

## Agent findings

Candidates recorded by earlier charts of this session, pointers only, not decided:

- issues/chart/unnamed-verify-reds/CHART.md Off route, with forks/repairs.md Taken Q1.
- issues/chart/writer-checker-rule-source/CHART.md Off route, and forks/check-reduction.md Taken "Recorded for framework-check-review".
- issues/chart/humanizer-occurrence-count/CHART.md Off route, with forks/rule-fate.md Findings: the other eight humanizer rules and the validator as a whole, pending the operator's answer to question 2 there.
- issues/chart/directions-duplicate-site/CHART.md Off route: the config-side repeat and three shared-script repeat gaps.
- issues/chart/review-metadata-suffix/CHART.md Off route, with forks/suffix-promise.md D1: the quickref line "`check-review-edit.ts check` proves it" (B wants "Run `check-review-edit.ts check`"), the `metadata_delimiter` count beside `check-writing-pages.ts` `structureIssues`, and the sibling promises G5, G7, G9, G10, G12 (slots/map-merged.md).

## Source: operator 2026-11-13 full autopilot switch-on

Door pane t3k, 2026-11-13, verbatim, in this order. After A's handoff review for framework-check-review, the operator asked: "why are you not doing this on autopilot?" A answered that the session was attended and proposed: "If you want autopilot, say "autopilot" and name the charts: this one, then directions-duplicate-site, then topic-theme-fit." The operator replied: "yes, go full autopilot."

Scope (A's reading): full autopilot, A answers the signposts and every fork; the session's signposts (issues/chart/form-delivery/forks/signposts.md) were answered by the operator on 2026-11-12 and stay the operator's. Handed list, in this order: framework-check-review, directions-duplicate-site, topic-theme-fit. Consultants unchanged: B, C, D. Approvals stay operator-only.

## Provenance 2026-11-13

- GitHub: Tamdoma/tamdoma-framework#626 (full match at the handoff-review destination check, confirmed by A under full autopilot: parity-test-fold deletes the failing test)

## Source: Tamdoma/tamdoma-framework#626

# test:satellite-network fails in every consumer: body-binding "assemble parity (criterion 4)" runs git worktree add on framework commit c13538d8c, which consumer repos do not have

Source: Tamdoma/tamdoma-framework#626
URL: https://github.com/Tamdoma/tamdoma-framework/issues/626

Origin repo: MDConsultingNY/doctor-lanna

Unverified intake.

## Observation

`bun run test:satellite-network` fails in a consumer on release 07fdc535a8d7d4bbe7b7e4d8983aa1275907f4d5 (Linux):

```
error: expect(received).toBe(expected)
Expected: 0
Received: 128
  at .claude/workspaces/seo/satellite-network/test/body-binding.test.ts:365:25
(fail) assemble parity (criterion 4) > assembled pages and evidence drafts are byte-identical to the pre-extraction assembler
```

`git cat-file -t c13538d8c` in the consumer gives `fatal: Not a valid object name c13538d8c`. It fails when run alone.

## Location

- `.claude/workspaces/seo/satellite-network/test/body-binding.test.ts:348-366` (`baselineSha = 'c13538d8c'`, `git worktree add --detach <tmp> c13538d8c` with cwd REPO)
- Command: `bun run test:satellite-network`, part of `framework:verify:core`

## Reproduction

Run `bun run test:satellite-network` in any consumer installed from a release. It fails every time.

## Expected behavior

The parity check passes, or does not run, where the baseline commit is absent.

## Urgency

`framework:verify` is red in every consumer, so phases that check it record residue. Workaround: a local edit.

## Suspected cause

The test checks out the baseline assembler from framework commit `c13538d8c` in the live repo. Consumers have release history, not framework history, so `git worktree add` exits 128.

Whose view: agent.

Files read: body-binding.test.ts lines 299-366, installed consumer copy (not the destination source).

Not inspected: whether other tests check out framework-only commits.

Related reports: Tamdoma/tamdoma-framework#460 (closed; the same class, a test running `git show` on a framework-only source_revision fails in consumers). Searched Tamdoma/tamdoma-framework, all states: "body-binding c13538d8c", "assemble parity" (limit 5 each), plus my own reports since 2026-11-11.

## Source: operator 2026-11-13T20:29:43Z answers and changed list

Door pane t3k, 2026-11-13T20:29:43Z, verbatim, replying to A's list of unanswered items (N10, N11, C1, N4 form-delivery late item, N5, N9, N7, N8): "yes, run everything you need to. Chart everything you need to. I told Yalepest about the forms, don't worry about it. Find the best solution for the future."
