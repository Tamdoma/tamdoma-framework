# Review B: headed-launch-first

2026-11-18, slot B, phase `check.review`.

Base: `513133c1e0e9aa8fab4de7d18913c5e4077a31ae`.
Reviewed head: `a6cb52fea89586b55c276e830618d5e82c1dd542`.
Verdict: **ready**. No Fixes, Nits or operator actions.

## Scope and criteria

Read the brief, design, plan, implementation report, readiness record, both
changed documents, reference index, skills area and shared-subroutine index.
Checked the unchanged browser-default policy and provider quick reference.
Neither contains the false auto-spawn claim. No AREA.md or index changed.
Code worktree is clean. The entire diff is the two owned instruction files.
The peer's review was not read.

- **C1 — Maps startup:** On a cold profile with review cities, step 4 is the
  first blepsis operation and launches headed once for the whole batch.
  WebSearch and sequential Maps reads follow through that browser. There is
  no per-provider relaunch. On an occupied profile, that same launch refuses
  `browser_already_running`; the instruction halts `PROVIDER_MAPS_READ_FAILED`
  with mode and the wait/operator-close recovery, explicitly forbidding list,
  Maps read and quit. The ownership restriction also remains at read cleanup.
  With no review cities, step 3 exits without launching. These readings meet
  the brief's cold and occupied outcomes. Implementation places launch before
  WebSearch rather than at the head of the later Maps block described in D1;
  this remains within the locked launch-first contract and preserves the
  searches and observation requirements.
- **C2 — Connector:** Checked every launch-related passage against blepsis
  `324776fa2b83126fc6c755368b78539172a3fd96` (also its current HEAD).
  Prerequisites and the launch row match `launchBrowser`: default headless,
  `--headed` windowed, dedicated profile and occupied-profile refusal.
  Typical flow and Drive-a-live-tab launch headed before list/target use.
  Their implicit-launch explanation and Notes match `getWsUrl` at
  `scripts/cdp-core.mjs:464-528`: a missing valid pin reaches default
  `launchBrowser()`. List/open dispatch and target-daemon startup reach that
  function; quit/stop/version/self-check do not launch the dedicated browser.
  Render's separate isolated browser is correctly described in Interaction
  posture. CLI `COMMAND_MAP` confirms `[--headed]` and the operation mapping.
  Error corrections match `probeCdpVersion` at `431-460`, `applyPortOverride`
  at `542-587`, override checks at `469-480`, and launch refusal at `760-764`.
  `ChromeNotFoundError` is defined but never instantiated, and
  `invalid_port_file` has no definition or throw site. Removing those rows
  and replacing them with actual launch/discovery errors is supported.
- **C3 — Canonical operations:** Read `parseConnectorDocOps`,
  `checkConnectorDocMatchesAdapter` and `CANONICAL_BROWSER_OPS`. The launch
  argument/result edit leaves the operation set intact, and quit remains
  outside the canonical table. The existing agreement test passes below.

## Verification evidence

Read saved logs back with `akrogon log`; no missing current proof required a
rerun. No tests, fixtures, helpers, lockfiles or runner configuration changed.

- `check c3-connector-agreement: 0`
  `implementation/check-c3-connector-agreement-1795032910722-2264462.log`:
  planned `bun test --isolate ./.claude/hooks/tests/pack-registry.test.ts`,
  56 pass, 0 fail, including the canonical-operations agreement test.
- `check browser-default-chain: 0`
  `implementation/check-browser-default-chain-1795032912153-2265555.log`:
  planned browser-default chain command, 4 pass, 0 fail.
- Configured `akrogon verify` receipt
  `/home/ivan/.akrogon/verify-passes/a682882c-5e9c-4c7a-bdda-20120d96a77f/record.yaml`
  identifies the exact reviewed head/base, completed leaf scope and configured
  cheap command. Its process status is 0. Kept output reports
  `verify cheap: 0` in
  `implementation/check-cheap-1795032940359-2266544.log`; timings records the
  same command's exit 0. No planned check was skipped, filtered or disabled.

These runs follow the committed edit (commit time 20:14:59 UTC, criterion
runs 20:15:10/12 UTC). The earlier planning attempt failed to load `js-yaml`;
its kept log confirms the setup error, and subsequent installed-dependency
runs pass. It is not outstanding red evidence or known-red coverage.
Criteria C1/C2 are reviewer readings by the locked design, so no prose test,
mutation proof or new live browser run is required.

`Test-Change:` trailers in `513133c1e..HEAD`: **none**. No test file or existing
expectation changed, so there is no missing trailer or source justification.
No proof-command correction was recorded or needed.

Readiness has empty grants and retained resources. Leaf check logs and
`issues/timings.jsonl` show local setup/tests only, consistent with the report's
zero paid/live launches. No covered operation was launched in this review.
No reusable Nit remains to record as a lesson.
