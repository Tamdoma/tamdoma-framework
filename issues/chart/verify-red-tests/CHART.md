# Chart: verify-red-tests

## Destination

The framework's hook tests stop failing on activity outside the test: the driver, recorder and capture failure-mode tests no longer compare the whole checkout per case (#747), leaving leaks to the suite checkout guard, and `internal-gate-function.test.ts` no longer fails on a wording edit to `fidelity-gate.md` or `pre-page-gate.md` (#751), checking recordings against what they were recorded with.

Route: lifecycle

## Forks taken

- [signposts](forks/signposts.md): A's picks
- [test-scope](forks/test-scope.md): A's picks 1a 2b

## Open forks

none

## Fog

## Off route

- `capture-failure-mode.test.ts` `worktreeDirty` race with untracked writers (test-scope Taken residual): the driver's own dirty check is product behavior.
- Changing `run-with-checkout-guard.ts` for suites run beside live writers (test-scope Taken contract).
- Per-test failure frequency of either test: not observable (verify-runs.jsonl holds exit codes; logs gone).

## Pending steps

none

## Mode record

- mode 2026-11-20T18:17:13Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/1feb4c08-9940-49ac-9223-131f1c4eb072.jsonl: on full autopilot (signposts: A); handed the 51 seeds #742 to #794 as charts (list fixed by signposts Taken 1); consultants B fw-slot-b codex gpt-6.2-astra high (t2r7), C fw-slot-c agy gemini-4-neon-high high (t2r8), D fw-slot-d claude claude-fable-5-2 high (t2r9), door-created; instructions: operator door message 2026-11-20 verbatim in INTAKE.md (nudge w-framework t1xw to start akrogon next after each chart is handed off; operator-marked consumer solutions land as decided unless A finds a mistake, which A fixes in the chart)

## Autopilot

- switch-on: INTAKE.md `## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)`
- consultant: B fw-slot-b codex gpt-6.2-astra high (t2r7); C fw-slot-c agy gemini-4-neon-high high (t2r8); D fw-slot-d claude claude-fable-5-2 high (t2r9)
- consultant: C (agy gemini-4-neon-high high, t2r8) dropped 2026-11-20 for the rest of the session: `hc send` of the verify-red-tests map brief answered `started: false` (screen showed the agy usage panel); its signposts return kept; charts from verify-red-tests on run without C.
- signposts: A — original in issues/chart/verify-red-tests/forks/signposts.md
- regrouped: A regrouped the same 51 handed seeds into 14 charts (signposts Taken 1, INTAKE.md Scope correction); no seed dropped
- route: lifecycle
- recorded only: skipped identities still open on GitHub (already in chart intakes): #649, #650, #677, #682, #697, #707, #708, #712, #716, #719, #721, #722, #723; close offers not run under autopilot.
- recorded only: decision-like headings "## Decisions (lead agent, delegated by Ivan Juras, <date>)" on #748, #749, #750, #751, #752, #753, #754, #757, #760, #764 are marked differently and not taken; ordinary forks.
- recorded only: akrogon flaky lists 15 verify and cheap entries (top: "capture waits for the current document load after a previous document loads during goto" 10, "(log gone)" 35); no failed leaves (akrogon status: no open leaves).
- recorded only: seed-decision account check 2026-11-20 (pull start 2026-11-20T18:17:13Z): #769, #774, #775, #776, #777, #778, #779, #793, #794 author ivanjuras (admin), no body edits; #770, #771 author CastrumS (write), editors CastrumS, ivanjuras, lastEditedAt 2026-11-20T13:46:54Z and 13:46:53Z; #792 author ivanjuras, editor ivanjuras, lastEditedAt 2026-11-20T14:34:49Z; every edit before the pull start, totalCount at most 2; all 12 sections count. Commands: `gh api graphql` issue author/lastEditedAt/userContentEdits, `gh api repos/Tamdoma/tamdoma-framework/collaborators/<login>/permission --jq .permission`. Each becomes a seed-decision fork in the chart holding the seed, written when that chart's folder is created.
- recorded only: destination seed check before handoff 2026-11-20: #746 and #750 name the gate surfaces; they belong to extraction-lane, none moved here

Handed off 2026-11-20
