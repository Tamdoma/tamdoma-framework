# Design: harness-owns-empty-stdout

## Binding decisions, verbatim

### Taken: factory-update-streams.md

A's pick under full autopilot, not operator words: 1a, 2a. (B,C; A adopted 1a over its root-lock-only map)

Reason: the harness every updater run passes through owns the contract once, the eight copies go, and with stdout proven empty on every failing run a concatenation cannot hide a doubled write (signposts 1a, fewer lines). 3a: the leaf removes an assertion that passes by accident. Rejected 1b: leaves the contract unowned. Rejected 1c: two sites still read the concatenation. Rejected 2b: tests form and flags correct diagnostic and absence uses. Standing dissent: none.

Binding avoidance mechanisms:
- The check lives in `spawnRunner` only, never in `spawnUpdater`, which also runs old-generation runners that write both streams (B).
- `failBoth` keeps its name.
- Thrown-error diagnostics and the `scale.fixtures.ts` absence check stay as they are.
- The lesson line stays: the harness check does not stop concatenated assertions on every reachable path (other suites, exit-0 runs), so this leaf does not own a complete stop.

### Signposts (session, A's picks under full autopilot), verbatim excerpt of issues/chart/local-landing-services/forks/signposts.md `## Taken`

- 1a: the operator's words this session ("lean towards reducing complexity and reducing the lines of code instead of adding on top of them") restate the carried values.
- 4a: carried value; the operator handed framework reports.
- 5a: carried value; Cloudflare and Google states are not ours to change in a proof.
- 7a: function over form, and the standing 3b answer removes the cost reason that parked #682 earlier.
- 8a: the decision #936 says "charting adds nothing of its own", so its text is the spec; client files are evidence only (carried 2026-11-24 N1).

Hard limits (A's, as proposed): no live changes and no writes outside the framework repo; paid calls only as charting probes under the standing 3b answer; no new chart outside the nine without the operator.

The chart's other forks (motion-frontmatter.md, label-body-pair.md, workspace-target-line.md, git-failure-reason.md, maps-one-tab.md) do not bind this leaf.

Standing design: /home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: New behavior shows one deliberate break turning its test red (criterion 1). Duplicate checks are deleted only because the harness check still catches the same bug for every caller. The lesson is touched but not stopped on every path, so no retirement criterion applies.

## Leaf architecture

Owned surfaces: `admin-factory-update/test/fixture-harness.ts` (`spawnRunner` exported so the proof test can pass a stub script, and the check added) (B,C), `fixture-harness-proof.test.ts`, `root-lock.fixtures.ts`, `replay-consumer.ts`, and the fixtures holding the duplicated check (B named `consumer-path`, `install`, `install-scripts`, `root-check`, `release-runner` five times (B,C); the plan confirms the set).

State changed: a failing current-generation run with stdout output now throws in the harness. Consumers: `runRunner` and `runRunnerWithGenesis` callers. `spawnUpdater` in `replay-consumer.ts` also runs old-generation runners that write both streams, so the check is not placed there.

Exclusions: `failBoth` keeps its name (two fixtures string-replace its signature); thrown-error diagnostics and the `scale.fixtures.ts` E2BIG absence check stay; the lesson line stays (no complete stop on every reachable path); `run-fixtures-proof.test.ts` (the runner has no stream contract); checks on runs made through other helpers (`install-scripts` and `root-meta` own `spawnSync` helpers, `replay-consumer.ts` `spawnUpdater`), which the harness check does not replace (B,C).

Open for the plan: whether any non-zero path still writes stdout (B read none from code; the suite run decides).
