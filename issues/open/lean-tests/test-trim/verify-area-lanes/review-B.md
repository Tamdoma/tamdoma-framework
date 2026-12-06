# Review B: verify-area-lanes

Date: 2026-12-06. Phase: check.review. Mode: implement: inline.
Base: `2f647d651ca62a73da15d6f192a02f695bd9f42a`.
Reviewed head: `8a27737790cb146426244b3c61b25c8bef9b6b2f`.
Verdict: **fix**.

## Fixes

### F1 — Real HTTP-server tests remain in the parallel light root

Location: `package.json` scripts `test:emdash-conversion` and
`test:emdash-conversion:serial`; plan D2; `implementation/classify-heavy.ts`
`servesOnEphemeralPort` and its `Bun.serve` branch.

Actual source: the existing `unit/capture.test.ts` case
`capturePage fetches a real local server plus image sha1` calls
`Bun.serve({ port: 0, ... })`, serves HTML and image requests, and stops the
server after the requests. This is a serving HTTP fixture, not a bind-and-close
port probe. `served-page-proof.test.ts`, `unit/compare.test.ts` and
`unit/emdash-api.test.ts` also start real serving HTTP fixtures on port 0.
All four have `verdict: light, hits: []` in the frozen classifier output and
are absent from the serial script and the light root's ignore list.

Trace: after the configured locked setup, I ran the real light script:
`akrogon run-check --name review-B-light-server -- bun run test:emdash-conversion -t '^capturePage fetches a real local server plus image sha1$'`.
Kept result: `check review-B-light-server: 0 implementation/check-review-B-light-server-1796542150615-2405357.log`.
Read back with `akrogon log`: Bun reports `4x PARALLEL`, opens
`unit/capture.test.ts`, and passes that real server case (1 pass, 34 files).

Consequence today: normal `framework:verify:core` still schedules these
server-starting files in the parallel light area, outside the heavy chain's
serialization. Brief criterion 1 and design flaky 1a require files that start
a browser, a server or a build to sit in the area's serial script. Neither
exempts ephemeral-port HTTP servers. D2's claim that port 0 makes these
files eligible for the light lane narrows that locked outcome.

Required repair: remove the serving-server exemption from the script's
classification, regenerate its output and the aligned literal serial/ignore
sets, and refresh the affected criterion evidence. No new permanent test file
is requested.

### F2 — The timing pair does not use the same base

Location: plan D5 and `implementation/report.md` criterion 3 / refresh record.

Actual source: the report records the before run on
`b295fd21d1944cce2eeb8497f4a7904c4e890a52`, then rebases onto
`2f647d651ca62a73da15d6f192a02f695bd9f42a` and records the after run on
`8a27737790cb146426244b3c61b25c8bef9b6b2f`. The report's unchanged-input
argument considers only package.json and the two split test directories.
The requested measurements include the entire core and whole verify.

Trace: `akrogon run-check --name review-B-baseline-inputs -- git diff --numstat b295fd21d1944cce2eeb8497f4a7904c4e890a52 2f647d651ca62a73da15d6f192a02f695bd9f42a`.
Kept result: `check review-B-baseline-inputs: 0 implementation/check-review-B-baseline-inputs-1796542189200-2409783.log`.
Read back with `akrogon log`: the bases differ in 44 files, including
`admin-factory-update/scripts/release-build.ts`, its fixtures and tests, and
large deletions/changes under `write-satellite-content/test/`. Those are
inputs to the existing `test:factory-update`, `test:factory-update-proofs`
and `test:satellite-content` core members. This is a different verification
workload, despite unchanged split-area files.

Consequence today: the table does not establish brief criterion 3's
before/after measurement "on the same host and base". The leaf's current
claim that every criterion is verified is unsupported for that condition.
This finding asks for comparable recorded measurements, not lower wall time
or a green benchmark run.

Required repair: record the before/after pair against one common base, with
only this leaf's lane changes separating the measured trees, and retain the
host, slice, quota, member times and whole-run times the criterion names.

## Verification and accepted results

- The diff changes only package.json and the two planned existing test
  files. No product files were edited during review, and HEAD stayed fixed.
- Read the brief, design, plan, report, standing design, lifecycle rules,
  ponytail guidance, affected testing guide, reference index and hooks area
  page. No documented behavior changed. No AREA.md is changed or deleted.
- Independently harvested both kept full-run logs through `akrogon log`:
  before/after file sets are equal for emdash (59) and satellite (39), adding
  the documented zero-test `e2e.spec.ts` to the before emdash headers. File
  conservation passes. F1 concerns their lane classification.
- The current wiring has both light roots directly in core, both literal
  serial scripts under `framework:core-heavy`, `--parallel=1` per serial
  script, matching serial/ignore sets, and the required sequential
  `--no-exit-on-error` chain. The other lane-b members and hooks:selftest
  stay unchanged.
- Read `implementation/check-wiring-after-1796536460021-470357.log`: 42 pass
  on the reviewed head. Read the planned red log
  `check-criteria-red-1796533699534-3151720.log`: the shape and rerun cases
  fail before wiring. Read
  `check-criteria-break-proof-1796533715474-3171391.log`: deliberate ownership
  and alignment break is red. These runs precede no later test/helper edit
  that would invalidate their respective red/green purpose.
- Read the kept `chain-red` and `rerun-resolution` logs. Both serial scripts
  fail on their deliberately failing cases, the second runs after the first
  fails, and the chain fails. The real rerun resolves all four probe titles
  to their light or serial owner, never the chain. Criterion 4 evidence is
  accepted for the reviewed wiring.
- The report's committed-head cheap receipt is green. Read its kept cheap
  log. No full check rerun was needed for this read-only review. The
  after-measurement red satellite titles also failed in the before log and
  the kept narrow retry is green (179 pass, 1 skip). I accept that observed
  inconsistent outcome rather than demanding a green timing run. This does
  not resolve F2's different-base measurement.
- Plan gap decisions D1, D3, D4, D6 and D7 are consistent with the brief and
  design. D2 is rejected only for F1's serving-server exemption. D5's
  different-base reuse fails F2. The correction removing the planned
  exactly-one-sequential-core-member assertion is justified by criterion 2's
  explicit preservation of the other pre-existing sequential members.
- No added test files, paid model launches, outside-service proofs, operator
  actions or reusable Nits in this pass.

## Test-Change trailers

Reviewed `2f647d651ca62a73da15d6f192a02f695bd9f42a..HEAD` using the path rules
in akrogon's `src/test-files.ts`. Both changed test files require trailers.
No added/deleted test file or ledger exemption applies.

Commit `858038f640c0d1e0641831ba676e50947bb88c28`:

```text
Test-Change: .claude/hooks/tests/rerun-named-failures.test.ts verify-area-lanes: conversion case now pins title resolution to the owning area script, never the chain
Test-Change: .claude/hooks/tests/verify-aliases.test.ts verify-area-lanes: rewritten emdash ownership and shape cases pin area pair ownership, serial/light alignment and the heavy-chain shape
```

Accepted: brief criteria 4 and 1/2 respectively replace the old single-owner
expectations with the requested split. Existing behavior proofs are extended
in their existing files.

Commit `8a27737790cb146426244b3c61b25c8bef9b6b2f`:

```text
Test-Change: .claude/hooks/tests/verify-aliases.test.ts verify-area-lanes: corrected the planned exactly-one-sequential-member assertion, which contradicted brief criterion 2's lock that the other core members stay as they are (lane-a/b/c and rest-a..d are pre-existing sequential members); the pin is now the chain's direct core membership plus its exact body
```

Accepted: the cited brief condition directly contradicts the old assertion.
The current green wiring run was made after this correction.

## check.repair 2026-12-06 — routing before edits

Entry head remains `8a27737790cb146426244b3c61b25c8bef9b6b2f`, worktree
clean. No operator actions are open.

### Handed to A

- F1: code and its accepting proof must move together. The unchanged
  ownership/shape tests accept the current incorrect classification, and
  the old classifier explicitly excludes these servers. Neither proves
  repaired classification. Under check-issue's code/proof split, A must
  repair the classifier and literal lane sets with a reproduction, and
  refresh the affected recorded evidence. B changes none of that code or
  proof in this pass.

### B-owned repair

F2 is a correction to recorded measurement evidence, with product code
unchanged by B. An existing complete merge run on the exact before tree
`2f647d651ca62a73da15d6f192a02f695bd9f42a` is available. I will replace
the different-base timing baseline with that recording, verify its identity
against the after run, and retain the original record as history. This does
not need another full suite launch or new proof machinery. A's later F1
change will require refreshed after measurements on its repaired head.

### F2 repaired — comparable recorded baseline

Brief criterion 3 supplies the source for this evidence correction. Old
before tree: `b295fd21d1944cce2eeb8497f4a7904c4e890a52`. New before
tree: `2f647d651ca62a73da15d6f192a02f695bd9f42a`, exactly the reviewed
after head's base. Product code, test cases, runner configuration and the
measured after run are unchanged.

The replacement is the full-suite leg of merge receipt
`2f8f1286-ba89-4202-b948-eb3eae87bfcf`, retained in
`issues/verify-runs.jsonl`. Its log is
`issues/open/lean-tests/test-trim/satellite-content-trim-area/implementation/check-verify-1796533259745-2397939.log`.
That complete full leg is stored as the command entry's `rerun` record
after its eventual narrow retry. Its full duration is 798920 ms. I did not
mistake the final one-test, 715 ms retry for a complete verification run.
Both full logs were read with `akrogon log`.

I used the same comparison on the original and replacement recordings:
extract the before log's schema-version-bumps `head_ref` and the after
log's `base_ref`, then assert equality. Only the before-log argument changed.
This compares fixed Git revisions, not model wording, and keeps the full
recorded test populations unchanged.

- Deliberate mismatched-baseline case, using the original before log:
  `check repair-B-F2-baseline-red: 1 implementation/check-repair-B-F2-baseline-red-1796542460717-2488322.log`.
  Observed before `b295fd21d1`, after base `2f647d651c`; assertion red.
- Corrected source, using the already-kept full log on `2f647d651c`:
  `check repair-B-F2-baseline-green: 0 implementation/check-repair-B-F2-baseline-green-1796542468656-2488877.log`.
  Observed before and after base both `2f647d651c`; assertion green.
- Provenance and timing extraction:
  `check repair-B-F2-measurements: 0 implementation/check-repair-B-F2-measurements-1796542525615-2492016.log`.
  The baseline receipt, the after head's receipt and this host share boot ID
  `6a8427af-a02b-416b-878e-cbb3a3189720`. The baseline is a command-owned
  merge leg, whose land runner passes `akrogon-land.slice`; the after run
  explicitly names the same slice. The run-day quota is 16s (1600%), weight
  1000, matching the planning record. All three kept comparison/extraction
  logs were read back with `akrogon log`.

Corrected before/after record: core 755.8 / 1951.4 s, whole command
798.920 / 1997.544 s, emdash before 755.77 s, satellite before 506.82 s.
The after light/serial times are unchanged. Longest core members are
emdash before (755.77 s), heavy chain after (1951.36 s). The report keeps
the 6-minute target without a speed or green-run requirement. It now uses
recorded whole-command durations instead of approximating stage sums.

Saved: the corrected criterion-3 section in `implementation/report.md` and
one dated source-replacement note under plan `Implementation notes`.
No branch file changed, so this recording/proof-source correction has no
commit or Test-Change trailer. No new full run, paid call, fixture or scratch
helper was created. F2 is repaired for reviewed head `8a27737790`; A must
refresh the after measurement after F1 changes the lane inputs, keeping
this baseline only while its full verification inputs still match.

F1 remains under `Handed to A`. No Fix was silently dropped, no operator
action remains, and no new Nits were introduced. This pass requests
`check.fix`; under the skill no leaf verification receipt is run for that
handoff.

## Re-check after check.fix — 2026-12-06

Prior reviewed base: `2f647d651ca62a73da15d6f192a02f695bd9f42a`.
Prior reviewed head: `8a27737790cb146426244b3c61b25c8bef9b6b2f`.
Handed-off base: `240260609f97891a18c4186cded4bbf854351bbc`.
Reviewed repair head: `b53328a41eb6fd8ef1137811a6854f779035db2f`.
Verdict: **fix**. F1 and F2 are resolved; F3 below blocks.

### Repair scope and earlier findings

I computed the range-diff myself through run-check:
`git range-diff 2f647d651ca62a73da15d6f192a02f695bd9f42a..8a27737790cb146426244b3c61b25c8bef9b6b2f 240260609f97891a18c4186cded4bbf854351bbc..b53328a41eb6fd8ef1137811a6854f779035db2f`.
Kept result: `check review-B-repair-range: 0 implementation/check-review-B-repair-range-1796552065629-408332.log`,
read back with `akrogon log`. Both earlier commits compare equal after
rebase (`858038f640` -> `e5afe6ec0d`, `8a27737790` -> `3cb9f765f4`).
The only added commit is `b53328a41e`, changing the two emdash lane bodies
in package.json. I reviewed that repair and its refreshed artifacts, not
main's intervening commits. Worktree is clean and HEAD stayed fixed.

- **F1 resolved.** The classifier removes the serving-server port-0
  exemption. The preserved before and regenerated after outputs differ
  exactly on `served-page-proof.test.ts`, `unit/capture.test.ts`,
  `unit/compare.test.ts` and `unit/emdash-api.test.ts`: all four change from
  light/no hits to heavy/server-start hits. There are now 33 heavy files,
  including 29 emdash files. The serial paths and light ignore paths are
  equal sets of those 29 files. The original source cases and the recorded
  before/after classification substantiate the repair without a new test
  file.
- **F2 resolved.** The replacement before log for site-build-trim-area
  prints `head_ref: 240260609f97891a18c4186cded4bbf854351bbc`; the new
  after log prints that exact `base_ref` and reviewed head `b53328a41e…`.
  Both logs were read with `akrogon log`. This repairs the common-base
  defect. The refreshed measurement introduces the separate quota defect
  below.

### F3 — Refreshed timing proof ran outside the locked V1 quota

Location: `implementation/report.md`, criterion 3 and known limitation 1;
`implementation/check-after-verify-f1-1796549673104-895839.log` is the
refreshed after measurement.

Actual source: the report explicitly records the before run capped at
1600% and the new after run uncapped (`CPUQuotaPerSecUSec=infinity`). It
then treats the changed cap as a non-blocking limitation. This is new
evidence on the repaired wiring, replacing the previously capped after
measurement.

Locked source: design `Lane shape / Taken / Q1 (a)` requires
"Wall time: before and after recorded end to end under the V1 quota".
Design `Merge gate / Taken / Q3` identifies V1 as
`CPUQuota=1600%` on `akrogon-land.slice`. Recording the day's actual value
satisfies only the brief's recording condition; it does not replace the
design's required quota.

Live trace: `akrogon run-check --name review-B-repair-quota -- systemctl --user show akrogon-land.slice -p CPUQuotaPerSecUSec -p CPUWeight`.
Kept result: `check review-B-repair-quota: 0 implementation/check-review-B-repair-quota-1796552090836-411831.log`,
read back with `akrogon log`, reports weight 1000 and quota infinity.
The report separately records this same value at the after run's start.

Consequence today: the repair's timing record does not prove the requested
before/after measurement under V1. Its statement that no criterion remains
unverified is unsupported for that required measurement condition. No
speed improvement or green benchmark result is demanded.

Required repair: obtain the repaired head's after measurement in
`akrogon-land.slice` under the required 1600% cap, retain a matching-base
before run under that cap, and update the quota, member, core and whole-run
timings from the kept evidence. The existing matching baseline can be
reused while its verification inputs remain unchanged. No product-code
change or edit to the user's persistent host configuration is requested.

### Current verification

- Read the brief, design, plan including correction notes, report and
  relevant skill references again. No documented behavior changed, and
  no AREA.md is changed or deleted.
- Read the current wiring log: 42 pass on the repaired lane inputs.
  The current green cheap receipt is
  `b756b496-5e91-48bf-abe9-46ca49913298`, head `b53328a41e…`, base
  `240260609f…`, setup 0 and cheap 0, completed 2026-12-06 10:09:23 UTC.
  Its kept cheap log was read with `akrogon log`. No test/helper changed
  after this current-head proof.
- Independently harvested the matching before and refreshed after logs:
  emdash before/after sets both contain the same 59 files, accounting for
  the documented zero-test spec; satellite sets both contain the same 39.
- Read `chain-red-f1`: both serial scripts fail on their deliberately
  failing probes, the second runs after the first fails, and the chain
  exits 1. Read `rerun-resolution-f1`: all four probe titles rerun through
  their actual light/serial owner with `-t`, never through the chain.
  These refreshed criterion-4 proofs cover the changed file inputs.
- Read the new measurement's red titles and the kept narrow retries.
  Satellite retry: 179 pass, 1 skip. Provider-discovery retry: 228 pass.
  Satellite-content retry: 646 pass. Full emdash serial retry: 346 pass
  across 29 files, including the timed-out spine case. The repair changes
  only the four files' lane ownership, with no change to those failing
  cases or their implementations. I accept the recorded inconsistent
  outcomes and request no new green full-suite run. This does not resolve
  the required quota condition.
- No covered operation, paid call, code edit or new full verification run
  was made during this re-check. No operator actions or Nits are added.

### Test-Change trailers on the refreshed branch

The two unchanged rebased commits retain the previously accepted trailers:

```text
e5afe6ec0d:
Test-Change: .claude/hooks/tests/rerun-named-failures.test.ts verify-area-lanes: conversion case now pins title resolution to the owning area script, never the chain
Test-Change: .claude/hooks/tests/verify-aliases.test.ts verify-area-lanes: rewritten emdash ownership and shape cases pin area pair ownership, serial/light alignment and the heavy-chain shape
3cb9f765f4:
Test-Change: .claude/hooks/tests/verify-aliases.test.ts verify-area-lanes: corrected the planned exactly-one-sequential-member assertion, which contradicted brief criterion 2's lock that the other core members stay as they are (lane-a/b/c and rest-a..d are pre-existing sequential members); the pin is now the chain's direct core membership plus its exact body
```

Their cited brief outcomes and judgments remain as recorded above. The
new repair commit touches only package.json, so the `src/test-files.ts`
path rules require no new trailer. No test file was added, changed or
deleted by the repair, and no ledger exemption applies.

## check.repair 2026-12-06 — F3 blocked by the benchmark execution path

Head remains `b53328a41eb6fd8ef1137811a6854f779035db2f`, base
`240260609f97891a18c4186cded4bbf854351bbc`. Worktree is clean. F1 and F2
remain resolved. F3 is the only open Fix, and it needs only a corrected
recording, so it belongs to B rather than a code/proof handoff to A.

I re-read the brief, design, plan, report and skill references before
acting. The existing capped before run remains usable. No capped full
after run exists for this head in the retained verification receipts; its
only receipt is the green leaf cheap run. The uncapped after recording
cannot satisfy the locked V1 measurement condition.

The missing prerequisite is a permitted pre-merge full-framework benchmark
execution path. The installed command has no such mode:

- `akrogon verify` selects leaf scope in `check.repair`, so it runs only
  configured `checks` (cheap here), not framework core.
- `--attempt` resolves only an existing batch whose leaf is in `merge`.
  This leaf is in `check.repair` and has no merge batch. The installed
  `verifyCaller` otherwise raises `No merge leaf for attempt: <id>`.
- The public options are `--sha`, `--attempt`, `--holder`, `--known-red`
  and `--help`; none adds a benchmark/full-suite mode to this phase.

Kept evidence: `check repair-B-F3-runner-state: 0 implementation/check-repair-B-F3-runner-state-1796559256939-119029.log`,
read back with `akrogon log`. It records the actual phase, installed
scope/attempt code, public options, uncapped slice, and the sole current-head
receipt. Source: installed release
`0e4f8aa968ace4cde410c69848d2157e603e3439`, `src/verify.ts`
`verifyCaller`, `verifyCommands`, and `verify`.

The cap itself can be applied with a native transient systemd scope.
However, wrapping the full framework command in run-check, as plan D5 did
with `sh -c 'exec bun run framework:verify'`, conflicts with the skill's
"the full check set runs only through akrogon verify" rule and its
reservation of merge checks to the command-owned land run. Changing shell
spelling, using an unrelated holder to obtain merge scope, changing runner
configuration, or moving the leaf to merge before its proof is accepted
does not provide a permitted formulation of this repair. No full-suite
command was launched, and no harness denial or operator credential failure
is being claimed.

Disposition: apply the skill's missing-proof-machinery stop, not an A
handoff. F3 remains unverified. The report now marks this condition open
and retains the uncapped timing table as historical evidence. No product
code, tests, host configuration, or locked brief/design changed, so there
is no repair commit or Test-Change trailer. No paid calls, fixtures, scratch
helpers, or running proof processes were created. No other Fix is open.
Per the failed-stop rule, no checks receipt is rerun.

Recovery prerequisite: provide or explicitly authorize a pre-merge full
benchmark route that keeps the unchanged framework suite and records it
under the required 1600% cap in akrogon-land.slice. The existing before run
can be reused while the full verification inputs still match. No new
framework feature or persistent host-setting change is requested here.
