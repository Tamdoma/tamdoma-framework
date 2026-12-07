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

## Re-check after operator-directed recovery — 2026-12-06

Prior reviewed base: `240260609f97891a18c4186cded4bbf854351bbc`.
Prior reviewed head: `b53328a41eb6fd8ef1137811a6854f779035db2f`.
Current base from config and branch history:
`5375720d75632fee8ba8ef442ea46e72dc3f9a55`.
Current reviewed head: `464c625bc4f0be26c0d803b1a085ab59693a2138`.
Worktree clean. Final verdict: **fix**, for F4 only. F5 was confirmed at
initial inspection and is now resolved by external cleanup, verified below.

### Current operator decisions and earlier findings

Read `issues/chart/lean-tests/forks/lanes-timing.md` Taken Q1/Q2,
`forks/flaky.md` correction to 1a, `forks/merge-gate.md` correction, and
the corresponding final door notes in this leaf's plan. These later
decisions supersede the frozen contract's earlier timing/cap and worker
count requirements for this review.

- **F1 remains resolved.** The four serving-server files remain in the
  emdash heavy set, aligned with its light-root exclusions.
- **F2 stays closed.** Taken Q1 now accepts the historical timing pair as
  a record, with its quota differences visible. It does not demand another
  matched full run after the subsequent rebase.
- **F3 is superseded, not repaired by a new capped measurement.**
  Merge-gate's operator correction removes V1's cap; lanes-timing Q1
  accepts the recorded pair and requires only a timing run of the changed
  emdash serial script. The latest door note expressly forbids another
  before/after framework:verify run in the seat. The door will read the
  core time from the eventual land log as a door step, not a gate. No
  missing full-benchmark machinery stop applies to the revised outcome.

The operator's Q2 choice is one heavy area at a time, with the area's
existing worker count inside it: **emdash 4, satellite 1**. Thus emdash's
new parallelism is authorized, and is not rejected for contradicting the
superseded one-file-at-a-time text. Satellite's change is a separate
implementation error.

### F4 — Satellite was also raised to four workers, contrary to Q2

Locations: `package.json` `test:satellite-network:serial` and
`.claude/hooks/tests/verify-aliases.test.ts`'s `area lanes` case, changed in
`21dc72fbf9a4db545309ca8f3aea68ade6e3623a`.

Actual source: a normal `bun run framework:core-heavy` invokes the real
`test:satellite-network:serial` script. Its current body starts
`bun test --isolate --parallel=4` over the four satellite heavy files.
The shared shape assertion now requires `--parallel=4` for both areas, so
the test enforces this wrong satellite setting. The kept `wiring-p4` run
passes all 42 tests with that setting.

Required source: authoritative `lanes-timing.md` Taken Q2 explicitly says
"emdash --parallel=4 ... satellite 1", and directs the writer to change
the emdash serial script. The matching flaky-1a correction says "emdash 4,
satellite 1". The final door instruction in this leaf's plan is explicit:
"test:satellite-network:serial stays one at a time". The earlier plan and
report summary saying that both scripts were ordered to four does not
match this precise operator choice.

Consequence today: the heavy-chain command schedules the satellite
browser/capture files with four parallel workers instead of the selected
one. The green wiring check cannot catch the error because it was changed
to require the same wrong value. This violates the current operator's
lane-shape outcome, not the superseded global one-file-at-a-time rule.

Required repair: keep emdash at four, restore satellite to one, and make
the existing shape case assert each area's actual approved worker count.
Correct the affected report/plan summaries and refresh the affected proof
on the repaired inputs. No new test file or full framework run is requested.

### F5 — Persistent cap restored during repair; now resolved

Actual source: the F3 repair's own plan/report records
`systemctl --user set-property akrogon-land.slice CPUQuota=1600%` at
2026-12-06 14:46 UTC, describing it as runtime-only and saying that no
persistent host file was written. At the initial inspection the live slice reported
`CPUQuotaPerSecUSec=16s` and names this active drop-in:
`/home/ivan/.config/systemd/user.control/akrogon-land.slice.d/50-CPUQuota.conf`.
That file contains `[Slice]` / `CPUQuota=1600.00%` and was modified at
2026-12-06 14:46:40 UTC, matching the recorded repair operation. It is in
the user's persistent config tree, not the runtime tree. Its generated
header identifies systemctl set-property or an equivalent operation.

Required source: `forks/merge-gate.md`'s 2026-12-06 operator correction
says the operator and akrogon door removed the cap at 07:36Z and
"Q3 now reads: no CPU cap". `lanes-timing.md` Taken Q1 accepts the
different-cap historical record instead of requesting the cap's return.
The final door instruction in this leaf's plan cancels further full
measurement launches.

Consequence today: this leaf's repair leaves the shared land slice capped
for other leaves' real merge verification, contrary to the current
operator setting. The generated persistent drop-in also makes the change
survive the immediate measurement attempt. This is a remaining host-side
repair artifact, distinct from F3's now-superseded measurement requirement.
The report's runtime-only/no-persistent-write claim is contradicted by the
live active path and file content.

Required repair: remove only the persistent quota drop-in created by this
repair, restore the active no-cap setting, and read back the effective
quota and active drop-ins. Preserve unrelated slice settings. Correct the
repair record's persistence claim. This is cleanup to restore the
operator's existing no-cap decision, not a new host feature or benchmark.

The queued audit and the final live read are recorded in the resolution
below. This historical finding is not an open cleanup request.

### Handed to A

- F4: code-plus-proof pair. Restoring satellite to one makes the current
  shared shape assertion fail, so no unchanged proof accepts the repair.
  A must change the script and its incorrect proof together. B remains
  the reviewer.

### F5 resolution and final routing

The host state changed externally while the audits waited for land and the
tool runtime was unavailable. The queued cap audit completed at 17:34 UTC:
`check review-B-persistent-cap: 1 implementation/check-review-B-persistent-cap-1796578441812-3525392.log`.
Read back with `akrogon log`: its `stat` failed because the previously
observed persistent cap file had been removed. This completed diagnostic
failure records a changed external state, not a failed configured check or
an abandoned run. Its exit status is retained, not relabelled green.

After tools recovered, I read the effective live state through run-check:
`check review-B-effective-cap: 0 implementation/check-review-B-effective-cap-1796578537704-3000463.log`.
Read back with `akrogon log`, it reports `DropInPaths=` (empty),
`CPUQuotaPerSecUSec=infinity`, and `CPUWeight=1000`, at 17:35 UTC. Combined
with the file's absence, this closes F5. B performed no host-setting edit
or cleanup itself. The recorded live/file evidence corrects the report's
historical runtime-only claim.

There is no remaining B-owned Fix or operator action. F4 is the sole open
Fix and its code-plus-proof pair is listed under `Handed to A`. Under the
updated sole-reviewer routing rule, request `check.fix` directly from
review, with verdict `fix`, rather than an intermediate B repair pass.

### Verification evidence

- The updated skill, its references, the brief/design, complete plan and
  report were re-read. The chart corrections above supply the current
  operator outcome. No AREA.md is changed by the repair; no documented
  runtime behavior elsewhere changed.
- Read `implementation/check-wiring-p4-1796572606448-1370396.log` through
  `akrogon log`: 42 pass on the changed scripts and shape assertion. This
  is evidence of the current wrong expectation, not proof of Q2's
  satellite setting.
- Read `implementation/check-serial-lane-timing-1796573142608-1440302.log`
  through `akrogon log`: emdash's changed lane is green, 346 tests across
  29 files, 505.83 s. This is the added timing Taken Q1 requests.
- The current leaf receipt is `d688ccec-898b-43a1-8dc3-cb869e04c833`,
  setup 0 and cheap 0, on `21dc72fbf9…` with base `5375720d75…`.
  Its kept cheap log was read with `akrogon log`. The final citation-only
  commit `464c625bc4…` has the identical tree
  `dc1e14e1bb244ba8d48af5df7ccb2c5fca73c41c`, so the receipt covers the
  reviewed tree.
- Read both nonblank abandoned-run recovery records. Neither stopped
  full run is accepted as completed evidence. No new full run, paid call,
  fixture, code edit or test edit was made in this review. No Nits or
  operator actions are introduced.

### Test-Change trailers

The earlier trailers on rebased commits `c2c558c12b…` and `9b199f58db…`
retain their previously reviewed reasons for the existing rerun and wiring
files. New citation-only commit `464c625bc4…` carries:

```text
Test-Change: .claude/hooks/tests/verify-aliases.test.ts verify-area-lanes: the serial scripts' --parallel=1 assertion changed to --parallel=4 following the operator-approved watch directive 2026-12-06 (herdr t1xw), which overrides the design's one-test-at-a-time serial shape; evidence implementation/check-wiring-p4-1796572606448-1370396.log
```

The trailer exists for the changed test path, but its source supports the
emdash assertion change only. It does not justify requiring satellite to
run at four. That source/expectation mismatch is F4, not a missing-trailer
finding. No test file was added or deleted, and no ledger exemption applies.

### Completed range review and resumed handoff

The previously queued range-diff command completed with its own exit 0:
`check review-B-p4-range: 0 implementation/check-review-B-p4-range-1796578442485-3236138.log`.
Its arguments were
`git range-diff 240260609f97891a18c4186cded4bbf854351bbc..b53328a41eb6fd8ef1137811a6854f779035db2f 5375720d75632fee8ba8ef442ea46e72dc3f9a55..464c625bc4f0be26c0d803b1a085ab59693a2138`.
The kept log was read back with `akrogon log`. The test-wiring commit and
F1 repair compare equal after rebase. The lane-split commit's displayed
difference is context from main's removal of `test:factory-update-proofs`
in rest-b, not a new edit by this leaf. The added commits are the two
parallelism/citation commits already reviewed above. No new rebase defect
was found, and main's changes were not reviewed as this leaf's repair.

On the resumed check.review prompt, the skill and references, config,
brief/design, plan/report and current chart decisions were re-read. HEAD
remains `464c625bc4f0be26c0d803b1a085ab59693a2138`, with no branch-file
edit. Both formerly queued commands have completed; their logs and the
follow-up quota read were inspected. The finished cap-audit terminal
`t5m8`, started by B, was removed. No full framework run was launched.
F4 remains the only open Fix, so this pass hands it directly to A.

## Re-check of F4 repair — 2026-12-06

Prior reviewed head: `464c625bc4f0be26c0d803b1a085ab59693a2138`.
Reviewed head: `601dd0270ab83b5283cf7e5ec9e8da440253e5d1`.
Base remains `5375720d75632fee8ba8ef442ea46e72dc3f9a55`.
Verdict: **ready**. No open Fixes, Nits or operator actions.

Re-read the skill and its references, brief, design, complete plan and
report, and authoritative lanes-timing Taken Q1/Q2. This repair adds one
commit without a refresh since B's last review, so the repair range is
`464c625bc4..601dd0270a`; no new range-diff is needed. It changes only
`package.json` and the existing area-lane shape case. No AREA.md changed.
The testing guide describes no behavior made stale by this repair.

**F4 closed.** The satellite serial body again uses `--parallel=1` over
the same four literal files. Emdash remains at four, and the heavy chain
is unchanged. The existing shape case now asserts the approved worker
count separately for each area, matching Taken Q2. No case was added,
removed, skipped or filtered. The report now records satellite's restored
setting and corrects the historical persistent-cap claim. The final door
notes in the plan remain the current authority over its earlier notes.
F1 remains repaired, F2 closed, F3 superseded by Taken Q1, and F5 resolved
as confirmed in the prior review. No new defect was introduced.

### Proof and receipt

A's kept `check wiring-f4: 0 implementation/check-wiring-f4-1796581853658-1560604.log`
was read with `akrogon log`: 42 pass on the corrected test and script.
To complete the correction's red/green evidence, B ran the same two test
files and all 42 cases against the rejected and repaired settings:

- `check review-B-F4-rejected-setting: 1 implementation/check-review-B-F4-rejected-setting-1796582246940-2739699.log`.
  A temporary detached worktree held the reviewed test unchanged and
  `package.json` from rejected head `464c625bc4`. Only the area-lane case
  failed: expected satellite `--parallel=1`, received `--parallel=4`.
  Result: 41 pass, 1 fail. This is the actual prior manifest, not a mock.
- `check review-B-F4-repaired-setting: 0 implementation/check-review-B-F4-repaired-setting-1796582262533-2756677.log`.
  The identical command on reviewed head `601dd0270a` passed all 42 cases.
  Both logs were read with `akrogon log`. Configured setup ran first under
  its install lock; the scratch worktree was removed and its absence was
  confirmed by the worktree listing. B changed no branch file.

The current leaf receipt is `d1e02bcb-68a1-4313-abe4-87e166bf0bc2` on this
exact head and base, tree `b11dd5f87b98128eae1589e2306e344318386606`:
setup 0, cheap 0, completed 18:32:03 UTC. Read its kept cheap log
`implementation/check-cheap-1796581923773-1679593.log` through `akrogon log`.
No additional full framework run was launched. The earlier accepted
emdash timing and unchanged ownership/rerun evidence still apply. The
worktree is clean and the repair diff has no whitespace errors.

### Test-Change trailer

New commit `601dd0270a` carries:

```text
Test-Change: .claude/hooks/tests/verify-aliases.test.ts verify-area-lanes: the shared --parallel=4 shape assertion corrected to per-area approved worker counts (emdash --parallel=4, satellite --parallel=1) after review-B F4 showed the earlier commit had wrongly raised satellite too; lanes-timing.md Taken Q2 and the door note are the source
```

The named source supports the changed expectation and B's red/green run
shows it rejects the actual former defect. No new or deleted test file,
ledger exemption, paid session or reusable Nit is involved. Request merge
with verdict ready; the command owns the full land verification.

## check.repair after red merge — 2026-12-06

Merge-exit metadata: reason `red`, run
`55caf656-2950-473a-8d15-82228d0b73b1`, rejected top and current head
`67b12d4dc4baa8e29d752c0c3680dccd6b7e0934`. The merge receipt records base
`1ef74bea0a44bb931d2e1ef21995c6ab34ab6946` and attempt
`d3d8f7cb-5a2e-4800-a04c-4fcf390041a1`. State supplies no `refusal`,
`base` or `base_verdict` field. No green main verdict is assumed.

Re-read the skill and references, brief/design, complete plan/report and
the latest review. F1/F2/F4/F5 stay closed and F3 remains superseded by
the operator's lanes-timing decision. Read the failed merge's kept log
with `akrogon log`:
`implementation/check-verify-1796583673453-2817571.log` (exit 1).
The recorded failures fall into four groups, nine cases total:

| Group | Rejected run | Narrow retry on the same head |
|---|---|---|
| C1 | All four `v2-close-order.test.ts` cases hit the unchanged 5000 ms limit, with subprocess result -1 | All four pass, original limit, 3.18 s for the file |
| C2 | `site-nav-routes.test.ts` worker was killed at its existing 12 s bound, exit null | The same nav case passes in 3.21 s |
| C3 | Two `gate-after-repair` cases and `F3: chrome-only recording…` in `fixture-weave-recorder-repair.test.ts` hit the unchanged 30000 ms limit, subprocess result null | All three pass at the original limit, 18.27 s for the selected cases |
| C4 | `resume > an entry on the hub that the receipt does not record stops with ENTRY_ID_CONFLICT` failed while preparing its local EmDash hub: Astro `CannotFetchFontFile` fetching a fonts.gstatic.com Noto Sans font, `fetch failed` | The same case passes with its original timeout in 30.17 s |

### Retry commands and kept evidence

Each command ran once through `akrogon run-check`, preceded by the
configured frozen install under the install lock. These are narrow
reproductions, not another full verify or benchmark. The package flags
and per-case timeout limits were preserved. All kept logs were read back
with `akrogon log`.

- C1: `bun test --isolate --parallel=4 ./.claude/workspaces/seo/satellite-network/test/v2-close-order.test.ts`.
  `check merge-B-v2-close: 0 implementation/check-merge-B-v2-close-1796583764767-2594676.log`.
- C2: `bun test --isolate --parallel=4 ./.claude/workspaces/seo/satellite-network/test/site-nav-routes.test.ts`.
  `check merge-B-nav: 0 implementation/check-merge-B-nav-1796583765072-2594675.log`.
- C3: `bun test --timeout=30000 --isolate --parallel=8 ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts -t 'gate-after-repair|F3: chrome-only'`.
  `check merge-B-recorder: 0 implementation/check-merge-B-recorder-1796583779871-2594678.log`.
- C4: `bun test --isolate --parallel=4 ./.claude/skills/dev-build-emdash/test/add-offer.test.ts -t ENTRY_ID_CONFLICT`.
  `check merge-B-offer-conflict: 0 implementation/check-merge-B-offer-conflict-1796583792223-2594677.log`.

### Causal judgment and disposition

The leaf diff against the recorded base contains only package wiring and
the two already-reviewed wiring/rerun test files. It changes none of
these four failing files, their limits, the recorder, the phase-advance
implementation, or the EmDash fixture/font-fetch helpers. The merge log
shows timeout/worker termination for C1–C3 and an external font-fetch
failure during C4 setup, rather than a wrong domain result. The narrow
retries preserve each area's current worker flag and pass every rejected
case. No code trace establishes a main race or other main defect, and no
leaf-caused defect was found. All four groups are **inconsistent**, not
main reds or new leaf Fixes. No failure is filed as a proven base red.

Land rebased the six leaf commits unchanged. B checked this itself:
`git range-diff 5375720d75632fee8ba8ef442ea46e72dc3f9a55..601dd0270ab83b5283cf7e5ec9e8da440253e5d1 1ef74bea0a44bb931d2e1ef21995c6ab34ab6946..67b12d4dc4baa8e29d752c0c3680dccd6b7e0934`.
`check merge-B-range: 0 implementation/check-merge-B-range-1796583774955-2604060.log`
shows all six pairs equal, with no added or changed repair commit; its log
was read back. No main commit was treated as this leaf's repair.

No branch-file edit, commit, test correction, new test, paid launch or
host-setting change was made. The free recorder tests replace paid
launches with their existing seams. There are no new Fixes, Nits,
operator actions or items handed to A. No documented behavior changed.
The worktree is clean and HEAD still equals rejected top. Return it
unchanged to merge under the red-merge inconsistent rule, with no new
leaf verify receipt required. The command owns the next full land run.

## check.repair after the second red merge — 2026-12-06

Merge-exit metadata: `red`, run
`23e6ea35-2600-419c-b84f-ed40344e378d`, base verdict
`52460439-3d42-468b-825f-a0a00d228668`, rejected top and current head
`99ef7a789daed408807dbb385158032d42c04afe`. The receipt records base
`6f89ef285546c28b75016fefb41aa4e246d1f5d1` and attempt
`0af56c25-404d-4358-9e71-c16023f86e7d`. State supplies no separate
`refusal` or `base` field.

Re-read the skill and references, config, brief/design, plan/report and
latest review. The lanes-timing Taken Q1/Q2 decisions still govern the
timing record and the serial scripts. F1/F2/F4/F5 remain closed and F3
remains superseded. No branch file has been edited in this pass.

### F6 — Repeated satellite failures with a completed green base

Real source: the land command's actual `bun run framework:verify` run,
not a constructed input. Read with `akrogon log`:
`implementation/check-verify-1796588661411-2955596.log`, exit 1.
The satellite light root repeats these exact titles from the previous
rejected merge (`55caf656-2950-473a-8d15-82228d0b73b1`, log
`implementation/check-verify-1796583673453-2817571.log`, also read back):

| Title | Previous rejected run | Current rejected run | Current base |
|---|---|---|---|
| `v2 close order at 10 sites (one batch) > manifest, completion and gate closes land on network-human-gate` | 5021.66 ms, timeout | 5027.10 ms, timeout | pass, 2197.40 ms |
| `v2 close order at 11 sites (two batches) > the same order holds with two batch records per manifest` | 5023.14 ms, timeout | 5022.33 ms, timeout | pass, 2009.89 ms |
| `site nav routes > every dist page emits the chrome.json nav_routes selection in order` | 12015.94 ms, child exit null | 12044.31 ms, child exit null | pass, 4358.33 ms |

The base receipt is completed, not skipped or inferred: `verify` exit 0,
setup 0, end `2026-12-06T20:38:58.106Z`, 12121 tests run. Its kept log
`implementation/check-verify-1796589538026-2351584.log` was read with
`akrogon log`; cheap and core both exit 0 and it explicitly prints each
matching title passing. It runs the original satellite directory command
without `--parallel`, within lane-b. The leaf instead makes the satellite
light root a direct core member with `--parallel=4`. The unchanged
`chain-test.ts` enforces the real 12-second child bound, and the unchanged
close-order cases use Bun's 5-second limit. Both rejected logs show those
bounds reached, not incorrect expected domain values.

Consequence today: this leaf's land verification fails repeatedly on
satellite scheduling that was green on its actual base. The check-issue
second-red rule requires treating repeated named failures on the unchanged
leaf patch with this green-base evidence as leaf-caused. The previous
narrow green retries do not clear this second red. This finding blocks
the required merge check, independently of any claim about benchmark speed.

Required repair: address the scheduling regression at its source, keeping
the area ownership, direct core membership and approved heavy-chain shape.
The minimal candidate is to preserve satellite's previously green
one-file-at-a-time scheduling in its light root. The current wiring case
incorrectly requires both light roots to use `--parallel` greater than one
(`verify-aliases.test.ts`, `area lanes` case), so that candidate also needs
its proof corrected against the actual green base. Do not mask these
failures by increasing limits, deleting cases or filtering the land suite.
Keep the rejected command/output, base/head and repaired rerun evidence in
the implementation report, as required for a red-merge check.fix handoff.

### Handed to A

- F6: code-plus-proof pair. Restoring satellite's prior scheduling makes
  the current shared light-root assertion fail. B has no unchanged proof
  accepting that repair, so A owns the script change and proof correction
  together. This does not change a locked requirement: the brief requires
  a light root as a direct core member, and does not require parallel files
  inside that root. No proof machinery or other leaf's unmerged work is
  missing.

### Scope and existing proof

The changed paths remain `package.json` and the two previously reviewed
wiring/rerun test files. The existing Test-Change trailers retain their
reviewed sources, including F4's correction to the serial worker pin.
F6 concerns the separate light-root parallelism assertion. No AREA.md
changed, and the testing guide documents no behavior changed by this pass.
There is no new test file, test edit, commit, full-suite launch, paid call,
host-setting change, reusable Nit or operator action. The prior accepted
criterion evidence is not replaced by a fresh benchmark. A check.fix move
requires no new leaf verify receipt.

### Door clarification received during this pass

The watch (`t1xw`) relayed c-framework's second-red decision, committed as
`5980b7d8db` in the authoritative plan's Implementation notes, and B read
that new note from disk. It confirms F6's cause and specifies the repair:
remove `--parallel=4` from `test:satellite-network`, retaining `--isolate`,
all four exclusions and the folder. Correct the existing light-root shape
case to accept emdash `--parallel=4` and satellite no parallel flag, with
one Test-Change trailer. The named-file run-check proof is
`v2-close-order.test.ts`, `site-nav-routes.test.ts`,
`.claude/hooks/tests/fixture-weave-recorder-repair.test.ts` and
`verify-aliases.test.ts`, at most four workers, unchanged timeouts, no full
verify. The watch explicitly permits routing this code-plus-proof pair to
A in check.fix, so it remains under Handed to A rather than being edited
by its reviewer.

### Final disposition and cancelled unstarted diagnostics

The watch subsequently instructed B not to wait: under c-framework's
cut-order decision (`forks/cut-order.md`, framework `7a2b975724`), heavy
build, boot and browser files are left to their cut-heavy work and are not
judged, run, fixed or rerun here. B read that decision from disk.
`crawl-compare.test.ts` is such a real-server emdash file. Its recorded
merge failure remains red evidence, not a passing or completed retry, and
is left to that decision rather than opened as another repair finding.

Both pending diagnostics had printed only
`waiting for framework/n1-released-trim-area land`. They had not started,
printed no run ID or check result, and created no matching capture/check
file. At the watch's explicit instruction B dropped the crawl retry by
stopping its own queued terminal `t5pc`, removed that terminal, and
cancelled the queued range command by its inspected PID `1301650` (exit
143). No running proof was killed, no fixture was created and neither
cancelled queue entry is accepted as evidence.

The watch explicitly directed the read-only range comparison to run
directly without run-check. B ran, exit 0:

```text
git range-diff 1ef74bea0a44bb931d2e1ef21995c6ab34ab6946..67b12d4dc4baa8e29d752c0c3680dccd6b7e0934 6f89ef285546c28b75016fefb41aa4e246d1f5d1..99ef7a789daed408807dbb385158032d42c04afe
```

All six commit pairs compare equal (`=`), with no added or changed repair
commit. Thus the repeated satellite failures are on the unchanged leaf
patch after land's rebase. Main's commits were not reviewed as repairs.
The worktree is clean, whitespace check passes and HEAD still equals the
rejected top. No B-owned Fix or operator action remains. F6 is the sole
Handed to A item. Move to `check.fix --slot B` now, without a leaf verify
or another full run. B will review A's code-plus-proof repair.

Phase result: `akrogon phase verify-area-lanes check.fix --slot B` exited
0, printed `moved check.fix`, and dispatched A at `t5ph`.

## Re-check of F6 repair — 2026-12-06

Prior reviewed base/head:
`6f89ef285546c28b75016fefb41aa4e246d1f5d1` /
`99ef7a789daed408807dbb385158032d42c04afe`.
Reviewed base/head:
`237c75664767c729c8d41adf7ba850a295dcb7ae` /
`6df0f9f6ca51d3231c8eb3dbb9f1abcdd9552299`.
Verdict: **ready**. No open Fixes, Nits or operator actions.

Re-read the skill and references, config, brief/design, complete plan and
report, latest review and current lanes-timing/cut-order decisions. Under
the watch's standing instruction that read-only git needs no run-check
queue, B independently ran this range comparison, exit 0:

```text
git range-diff 6f89ef285546c28b75016fefb41aa4e246d1f5d1..99ef7a789daed408807dbb385158032d42c04afe 237c75664767c729c8d41adf7ba850a295dcb7ae..6df0f9f6ca51d3231c8eb3dbb9f1abcdd9552299
```

The earlier six commits compare equal. Only `6df0f9f6ca` is added; no
conflict resolution or changed earlier commit needs review. Main's n1
cuts are not reviewed as this leaf's repair.

**F6 closed.** The satellite light root loses only `--parallel=4`, retaining
`--isolate`, its four heavy-file exclusions and its directory. The existing
area-lane case now checks each light root's approved worker setting:
emdash four, satellite no parallel flag. Serial worker settings remain
emdash four and satellite one. Exact-token comparison of these literal
command arguments preserves the approved settings. No test case is added,
removed, skipped or filtered, and no timeout changes. This implements the
door's precise F6 repair. Ownership, heavy-chain membership and rerun
routing remain intact. F1/F2/F4/F5 stay closed and F3 remains superseded.
No AREA.md changed and no documented behavior changed in the testing guide.

### Red-merge proof and current receipt

The report records the rejected `bun run framework:verify` command, run
`23e6ea35-2600-419c-b84f-ed40344e378d`, rejected base/head, failing output,
green base verdict and the named-file rerun commands/arguments. Its red
proof is the actual repeated land failure on the rejected wiring already
read and recorded above, not the narrow pre-repair attempt. B read
`implementation/check-f6-red-pre-repair-1796591849047-2353227.log` with
`akrogon log`: five pass at four workers, correctly reported as failing to
reproduce the wide-core contention. This does not invalidate the actual
land red or the prescribed repair. The door expressly replaces another
full-suite rerun with the named-file proof set; no full run is requested.

B read these green logs through `akrogon log`:

- `check wiring-f6-rebased: 0 implementation/check-wiring-f6-rebased-1796592033751-2566286.log`:
  42 pass across the existing wiring and rerun files on the final inputs.
- `check f6-satellite-green: 0 implementation/check-f6-satellite-green-1796591930899-2480298.log`:
  `bun test --isolate` over the two named satellite files, five pass in
  4.70 s. The two repeated close-order titles pass in 782.57 / 799.69 ms,
  and site navigation passes in 2218.57 ms, with their original limits.
- `check f6-recorder-green: 0 implementation/check-f6-recorder-green-1796591987839-2482024.log`:
  all 13 recorder cases pass in 51.73 s at four workers.

The final refresh changes main's unrelated n1 files and script lines, not
these satellite/recorder files or their helpers. The wiring proof was
explicitly refreshed after that rebase, and the final leaf receipt
`f8d30adb-edff-486e-a635-03c45b55d211` covers the exact reviewed head/base:
setup 0, cheap 0, tree `417d81ca1af7ad1239f81451f1f3aa18d4105f82`, completed
`2026-12-06T21:21:21.610Z`. B read its kept cheap log
`implementation/check-cheap-1796592081605-2566851.log` with `akrogon log`.
No configured check is red or blocked. Earlier accepted classification,
ownership, timing and deliberate-failure/rerun evidence remains applicable.
The heavy crawl failure stays under the cut-order disposition above.

### Test-Change trailers

The six unchanged rebased commits map to `79289dd8d4`, `b7e6c7498e`,
`21624ba046`, `2003f9a466`, `b5751c7443` and `be94a787d9`. Their trailers
retain the previously reviewed rerun ownership, area wiring, sequential
membership correction, operator serial-worker directive and F4 sources.
The sole new trailer in `6df0f9f6ca` is:

```text
Test-Change: .claude/hooks/tests/verify-aliases.test.ts verify-area-lanes: the shared --parallel>1 light-root assertion corrected to per-area main worker counts (emdash --parallel=4, satellite no --parallel flag) after the second red merge run 23e6ea35-2600-419c-b84f-ed40344e378d showed satellite's light files hitting their unchanged case timeouts under --parallel=4 while the same titles pass on main without the flag; lanes-timing.md Taken Q2 (emdash 4, satellite 1) and the door note in plan.md are the source
```

Its source supports the changed expectation and actual green base setting.
There is no new/deleted test file or ledger exemption. B made no code edit,
commit, proof launch, paid call or host change. The worktree is clean and
`git diff --check` passes. No reusable Nit remains to record. Request merge
with verdict ready; the command owns the land verification.

Phase result: `akrogon phase verify-area-lanes merge --slot B --verdict ready`
exited 0 and printed `moved merge`.
