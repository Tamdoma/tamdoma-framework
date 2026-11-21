# Intake: verify-red-tests

## Scope

Destination: framework repo (registered key `framework`). Two `hooks:verify` reds that block or flake every merge: `driver-failure-mode.test.ts` fails 2 of 5 on a clean tree (#747), and `internal-gate-function.test.ts` fails on any wording edit to `fidelity-gate.md` or `pre-page-gate.md` until a paid live re-record (#751). First chart of the session (A's grouping, 2026-11-20): a red merge gate stops every other chart's leaves, so it goes first. #751's "Decisions (lead agent, delegated by Ivan Juras, 2026-11-19)" heading is marked differently and is not taken; it is an ordinary fork.

Session grouping of the 51 new seeds into 12 charts (A, 2026-11-20): verify-red-tests (#747, #751); render-coverage-truth (#766, #767, #770, #771, #772, #774); repair-loop-closure (#777, #778, #779, #792); browser-gate-cost (#757, #759, #776, #793); completion-records (#762, #763, #765, #773); assembly-finalize (#752, #754, #760, #769, #775); extraction-lane (#742, #743, #744, #746, #748, #749, #750, #753); dist-checker-truth (#755, #756, #758, #764); workers-deploy (#787, #794); framework-update-legacy (#780, #781, #783); seo-audit-lane (#782, #784, #785, #788, #789, #790, #791); analytics-tags (#745, #786). Each chart's map may move a seed to another chart with the reason recorded.

Correction 2026-11-20 (A, signposts Taken 1): the session runs 14 charts: verify-red-tests (#747, #751); render-coverage-truth (#766, #767, #770, #771, #774); repair-loop-closure (#772, #777, #778, #779, #792); completion-records (#763, #765, #773); browser-gate-cost (#757, #759, #776, #793); assembly-finalize (#752, #754, #760, #762, #769, #775); extraction-lane (#746, #749, #750, #753, #758); composition-contracts (#742, #743, #744, #748); dist-checker-truth (#755, #756, #764); workers-deploy (#787, #794); framework-update-legacy (#780, #781, #783); seo-audit-lane (#784, #785, #788, #789, #790, #791); analytics-tags (#745, #786); live-site-audit (#782).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#747
- GitHub: Tamdoma/tamdoma-framework#751
- Operator: door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

## Source: Tamdoma/tamdoma-framework#747

# driver-failure-mode.test.ts fails 2 of 5 on a clean tree (run-batch-lane-trace debug root, run-effort-guard-live receipts)

Source: Tamdoma/tamdoma-framework#747
URL: https://github.com/Tamdoma/tamdoma-framework/issues/747

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

On 2026-11-19, `bun run hooks:verify` reported 5496 pass and 1 fail:

```
(fail) run-effort-guard-live: caller --scratch-root keeps consumers verbatim after nonzero stub exits [4465.23ms]
  at expectNoNewEntries (.claude/hooks/tests/driver-failure-mode.test.ts:43:66)
```

Running the file alone (`bun test ./.claude/hooks/tests/driver-failure-mode.test.ts`) gave 3 pass and 2 fail. The failing tests were different from the full run:

```
(fail) run-batch-lane-trace: claude failure keeps the caller-named debug root and creates no default root
(fail) run-effort-guard-live: nonzero stub exits still record receipts, export .spec, and remove the owned root
```

The same result came with and without the only local framework edit at the time, a dev-build-astro SKILL.md frontmatter line.

## Location

`.claude/hooks/tests/driver-failure-mode.test.ts`, `expectNoNewEntries` at line 43.

## Reproduction

Run `bun test ./.claude/hooks/tests/driver-failure-mode.test.ts` in a consumer repo. In this run, 5 dev-extract-batch forks were running at the same time and writing under the repo, and the Claude Code session was live. Frequency: 2 of 2 runs failed here, with different failing tests each time.

## Expected behavior

The tests pass regardless of unrelated activity in the working tree.

## Urgency

Low to medium. It makes `hooks:verify` red, which hides real regressions. Workaround: rerun the file when no forks are running.

## Suspected cause

No supported hypothesis. The changing set of failing tests and the "no new entries" assertion point to a directory snapshot taken where concurrent processes (live forks, the session's own hooks) add entries. That is not verified. Next evidence needed: the assertion's diff output, and a rerun with no forks running.

Whose view: agent.

Files read: the test output only. The test file was not read.

Related reports: Tamdoma/tamdoma-framework#740 (flaky `foundation-split-acceptance`, same filer, a different test). Searched Tamdoma/tamdoma-framework, all states: "driver-failure-mode" (limit 6, no hits), plus the filer's reports since 2026-11-17.

## Source: Tamdoma/tamdoma-framework#751

# internal-gate-function.test.ts fails hooks:verify on any wording edit to fidelity-gate.md or pre-page-gate.md until a paid live re-record

Source: Tamdoma/tamdoma-framework#751
URL: https://github.com/Tamdoma/tamdoma-framework/issues/751

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Decisions (lead agent, delegated by Ivan Juras, 2026-11-19)

The operator asked for broken and redundant tests to be fixed ("As models are getting smarter, they need less and less guardrails other than the basics") and for systemic fixes with the lead agent's decisions recorded.

Applied locally, following the rule settled in Tamdoma/tamdoma-framework#734 (recorded-session tests check a recording against what it was recorded with, not the live file):

1. The drift lane in `.claude/hooks/tests/internal-gate-function.test.ts` keeps the gate-file existence check.
2. A changed gate-text hash now prints `gate text drift: ... Re-record: bun .claude/workflow/scripts/run-internal-gate-function-proof.ts --record` as a warning instead of failing.
3. The test is renamed "gate file exists and drift is reported".
4. The replay lane still replays each recording against its own expected exit and marker.

## Observation

On 2026-11-19 a one-line checklist item was added to `.claude/skills/dev-build-astro/subroutines/phases/fidelity-gate.md` (the Gate 12 rerun from Tamdoma/tamdoma-framework#750). `bun run hooks:verify` then failed with 5498 pass, 1 fail: "recording fidelity gate text matches the recorded hash".

Re-recording (`run-internal-gate-function-proof.ts --record`) builds a consumer from committed HEAD and runs two live `claude -p` sessions. So:
- an uncommitted gate edit cannot be re-recorded at all;
- a committed one costs two paid sessions per wording change.

## Location

`.claude/hooks/tests/internal-gate-function.test.ts`, the "gate-text drift" lane (around lines 375-395). The recordings are under `.claude/hooks/tests/fixtures/internal-gate-function/recordings/{fidelity,pre-page}/meta.json` (`gate_text_sha256`).

## Reproduction

Edit any byte of `fidelity-gate.md` or `pre-page-gate.md`, then run `bun run hooks:verify`. Frequency: every edit.

## Expected behavior

A wording edit to a gate does not turn the suite red. The need to re-prove the gate is visible.

## Urgency

Medium. It blocks a green `hooks:verify` for any consumer or framework edit to these gates. The workaround is the local change above.

## Suspected cause

Supported hypothesis: an exact hash of prose is used as a pass/fail test. This is the same class as the pin-equality checks fixed in #734.

Whose view: agent.

Related reports:
- Tamdoma/tamdoma-framework#734 (recorded-session tests break on pin change; same principle).
- Tamdoma/tamdoma-framework#750 (the edit that exposed this).
- Searched the filer's reports since 2026-11-17.

## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

I need you to take a look at all the pulled issues.I need you to consolidate them and categorize them into their own charts. You will use the following consultants to resolve them: codex astra 6.2 high, agy neon high and claude code fable 5.2 high  You and the consultants will take a look at every issue from the systems perspective. Figure out how to resolve every problem without adding additional complexity by making everything elegant and smooth. Look at all the stock and flow analysis flows, all of the reinforcing and balancing loops in the system, and see where something is stuck. Anticipate potential breakages so nothing breaks. Full autopilot mode Even the signposts. The solutions that I marked as complete in the consumer repos should go like that, unless you find a mistake. Then you can fix it yourself in the chart. When you're done with every individual chart, nudge the w-framework to start the new "akrogon next".

## Agent findings

Seed grouping by A from the seeds' titles and an Explore summary pass (2026-11-20); the map records inspected evidence. Not attributed to reporters.
