# Review A: preload-argv

Base `e8668e9fc` → reviewed head `59b333345` (2 commits: tests red `98225c84b`, fix `59b333345`).

## Scope

Diff = 3 files, +53/−7: `network-fixture.ts` (runNetworkDeploy argv), `self-test.test.ts` (runProbe argv + REGISTRATION_GUARD + preload option + 3 new tests), `index.ts` (comment). Matches plan D1–D5 exactly; no scope creep. Design exclusions respected (no bunfig, no cwd change, no `.pathname` touch).

## Findings

None blocking.

**F1 (verified, not a finding)** — `verify leaf b624f9309: green` ran before the trailer-only amend to `59b333345`; `git diff b624f9309..HEAD` shows identical trees (`7f857237a`), so the receipt covers the reviewed code exactly. Report's head SHA names the pre-amend commit; no code consequence today. Nit-tier at most, left unfixed.

**F2 (checked)** — Criterion 2's registration guard is prepended to every `runProbe` body, so it executes before any fetch/DNS call site. ESM hoisting evaluates imports first, but no network call can occur during module evaluation; `run-network.ts` and `TRANSPORT_IMPORT` have no top-level fetch. `kill_parent_after`'s helper child is intentionally spawned outside `runProbe` (no preload) and never fetches — consistent with the criterion, which names only the self-test's probe child.

**F3 (checked)** — `envFor` no longer carries BUN_OPTIONS; `options.preload === false` omits the argv pair so the refusal probe is a true missing-preload run (observed `check new-criteria: 0`, `the probe child refuses` pass).

**F4 (checked)** — C1 whole-run evidence: `check spaced-tmpdir-deploy: 0`, 101 pass across all 8 files under `TMPDIR` holding ` #%+`; existing `runNetworkDeploy` consumers (network-deploy, redeploy-reconcile) exercised the real spawn. Red proof `check new-criteria: 1` reproduced #190 verbatim (`Script not found "spaced"`).

## Docs

No `AREA.md` or doc page affected — no documented behavior changed (test-seam internals only; `SKILL.md` has no preload reference). The one stale claim was the code comment at `index.ts:15`, updated.

## Evidence

- `check new-criteria: 1` (red, `677b34697` era) — `Script not found "spaced"`, probe exit 0, BUN_OPTIONS literals.
- `check new-criteria: 0` — 3/3 criterion tests green.
- `check self-test: 0` — 9/9, no regression in existing probes through the changed `runProbe`.
- `check spaced-tmpdir-deploy: 0` — 101/101 under spaced TMPDIR.
- `verify cheap: 0`, `verify leaf b624f9309: green` (identical tree to reviewed head).

## Verdict: ready
