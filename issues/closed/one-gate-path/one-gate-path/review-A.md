# Review A: one-gate-path

Base: `79ddb36cf2` (origin/main, = AKROGON_BASE). Reviewed head:
`4e116803f0`. Diff: 16 files, +251/-334.

## Method

Judged the whole diff against plan D1–D8, the brief's six done-criteria,
design exclusions (record shape, consume path, `gateRunCurrent`,
pre-page-gate, variant parity, CSP freshness), and the report's check
lines, which I re-verified exist and are green.

## Verified

- **C1/D1** — `executeVerificationGates` skips only
  `run.outcome?.kind === 'passed'`; `outcome` is binary
  (`'passed' | 'failed'`), so failed and outcome-less records both
  re-execute. `gateRunCurrent`, `gateRunKey`, `GateRun` shape, and the
  `skill-completion.ts` consume path are untouched per design exclusions.
  t11 proves: rerun executed, failed-record overwrite to 1 run, passed
  skip via sentinel.
- **C2/D2/D7** — `gateRecordStatus` keeps the missing check first, then
  prints `run-verification-gates: failed gates: <id>: <output>` per
  failed gate, exit 1; placed between the missing check and the success
  line where `runner-names-unbound-route` merges cleanly.
- **C3/D3** — gate-list block, manual checklist greps, subroutine
  checks, Hook-Enforced Gates section, specimen lines deleted in
  `post-build-gate.md`; Phase 15/18 command blocks + CHECKPOINT GATE
  block deleted in `whole-skill-default.md`; Step 3 block deleted in
  `build-verify.md`; specimen block deleted in `fidelity-gate.md`. The
  two inline `Validation command:` backtick greps correctly survive
  (input validators, not gate-form commands; the spec's `/^\s*grep/`
  scan is unaffected and green).
- **C4/D4** — registry entry matches plan exactly (id, three routes,
  blocking, script, `["${project_path}"]`, 15000, `[]`); script takes
  `process.argv[2]` as project-path.
- **C5/D5+D6** — `verify-content-specimen.js` git-rm'd; proof-script
  specimen divs/map/batch/comment removed; arch self-test case removed;
  remaining tracked matches are only `issues/` historical artifacts and
  fixture recordings — both correctly out of the deletion set (issue
  logs must keep their history).
- **C6** — `verify-variant-parity.ts` and `verify-csp-freshness.ts`
  kept; `pre-page-gate.md` byte-identical.
- **Shared-executor consistency** — `recheck-completion.ts` and
  `effort-evidence-reconcile.ts` call the same executor to stamp
  "still-missing gates"; under the new skip they now also re-run current
  failed gates, which is exactly the leaf's stated recheck goal. No
  caller-side change needed.
- **AREA.md** — the changed line-33 paragraph adds the failed-record
  exit; path listing shows every named committed path exists
  (`.spec/orchestrator/*` is runtime state, correctly described, absent
  on disk by design). No dead pointers.
- **Doc surface** — all other `run-verification-gates` mentions in
  SKILL.md files say "repeat until it reports the complete set",
  consistent with exit 1 on failure. No other doc describes the old
  skip-any-record or exit-0-on-failed contract.
- **Tests** — planned tests run through the commands plan.md names,
  green on the reviewed head (`final-criterion` 32 pass,
  `final-analytics`, `final-replay`, `final-internal-gate`,
  `final-selftest2` 5613 pass, `final-typecheck`, `akrogon verify`
  green receipt). Red-first evidence recorded in plan.md for every
  planned red. No test mocks the unit under test; t11 exercises the
  real runner via `spawnSync`.
- **Two mid-run spec fixes** — `7b91eea58e` (criterion-5 rg filter:
  `.claude`-relative emitted paths vs `.claude/`-prefixed filter made
  the fixture exemption unreachable; mechanical correction, criterion
  semantics preserved) and `4e116803f0` (`gate-input-sources.test.ts`
  `expectedRunnerStatus: 1` in the two miss scenarios: the old always-0
  expectation contradicts the new documented contract — exit 1 on a
  failed record — which is the brief outcome itself, a cited source).
  Both carry `Test-Change:` trailers. The `frozen` hash list in
  state.yaml is a move-time snapshot and recalculates on the next
  transition; the trailer rule it enforces is satisfied.
- **Counting** — `env_names: []`, `grants: []`, no paid launches;
  check-log count matches the report. One abandoned capture pair was
  cleared per rule with `cleared-c7fb4a71...md`.

## Findings

None. No unresolved questions recorded.

## Verdict

`ready`
