# Seat B leaf draft review

Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/d02003fd-b4ec-4fa6-aca1-ec4911f73988/scratchpad/check-speedups/`.

## Disagreements

**L1 — cheap-parallel/brief.md:14 and design.md:36:** criterion 2 names `bun run framework:verify` as its proof. That is explicitly `merge_checks.verify` (`issues/config.yaml:10–11`). The chart shapes “Preflight and validation” section refuses a criterion “citing a `merge_checks` command.” Keep the observable requirement that a cheap failure prevents core startup, but prove it at the smaller existing stage-runner boundary; the normal full verify remains ordinary validation. Existing `verify-aliases.test.ts:565–616` already exercises the actual stage runner with controlled stages, so no new runner is needed. Criterion 4's duplicate-guard behavior can likewise be proof in design rather than an acceptance result phrased as an assertion turning red.

**L2 — both design.md files, measurement records:** cheap-parallel/design.md:25 and playback-pause-wait/design.md:19 prescribe `bun --version`, contradicting the binding requirement to record the executing `bun run` runtime at line 7. Commands run now returned `bun --version` → **1.4.4**, `./node_modules/.bin/bun --version` → **1.4.3**. Record the resolved child runtime/revision used by each timed command, not only the parent shell binary. `verify-bun-pin.ts:75–82` already verifies and prints the revision in cheap. The playback command needs equivalent version evidence without adding committed machinery.

**L3 — cheap-parallel/design.md:40 versus :45–46:** the design authorizes adding minimal ordering if a dependency is found, but ownership allows only the runner flag and one prefix expectation. An implementer cannot satisfy both if ordering needs an alias or another script. Make the outcome explicit: trace first; if a real dependency prevents the selected flat parallel list, report that this contract cannot pass and return for re-chart. Do not authorize ordering changes that exceed the declared surfaces. This also matches the binding decision at :8 that two lanes require re-chart.

**L4 — playback-pause-wait/brief.md:14–15:** these criteria describe a named test failing and a reproduction passing, rather than the owned observable behavior. Rewrite the acceptance result as preservation of pause admission and re-entry observation, with a never-pausing toggle rejected. Keep the no-op plant and fail-before/pass-after reproduction as proof in design.md:31–33. The distinction matters here: this is a speed change to a test, so merely making a named test green must not substitute for preserving its behavioral discrimination. The existing observations are explicit at `playback-probe.test.ts:215–225`.

**L5 — cheap-parallel/readiness.yaml:5:** `proofs: []` has no link to a charting proof of the chosen Bun flag and failure semantics. The loaded chart skill's “Take” section requires a real call for a named CLI/launch flag before handoff and a link from readiness proofs; “Preflight and validation” checks that requirement. The design currently defers confirming pinned-Bun nonzero exit and attribution to the plan (:48–50). Record and link a small pinned-runtime operation proof before handoff, using the exact selected flat `--parallel --no-exit-on-error` form with two failures and checked cleanup. The historical nested-lane Bun 1.4.2 experiment is not that pinned-runtime proof. This is a local proof, not a request for credentials or another approval.

## Accepted files

- `ISSUE.md`: no disagreement.
- `cheap-parallel/state.yaml`: no disagreement.
- `playback-pause-wait/readiness.yaml`: no disagreement.
- `playback-pause-wait/state.yaml`: no disagreement.

The other five files have the disagreements above. No draft was edited.
