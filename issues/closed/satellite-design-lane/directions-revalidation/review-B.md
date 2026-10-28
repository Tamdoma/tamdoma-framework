# Review B: directions-revalidation

Date: 2026-10-27
Base: `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c`
Reviewed head: `0eadc20be03fd25a19a5176f93e67f901fde0c21`
Verdict: **fix**

## Fixes

### F1. Invalid direction types crash validation instead of producing a repair handoff

Location: `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts:105` and `:167`.

Source and trace: the documented `network-plan` integration writes JSON directly to `directions_path` (`subroutines/units/network-plan.md`), and both its gate CLI and prep parse that external artifact without a schema before passing it to `validateHomepageDirections(directions: unknown, ...)`. A non-string direction is explicitly within the validator's refusal contract: line 75 detects it and records `missing a non-empty direction`. After replacing the old immediate refusal with collection, execution continues into `normalize(entry.direction ?? '')`, which calls `toLowerCase()` on that invalid value. The later denylist pass makes the same assumption and also needs to respect the recorded type failure.

Reproduction through the actual CLIs used a temporary network with config `{"sites":[{"site_id":"site-1"}],"client":{"industry":"plumbing"}}`, sitemap kinds `home` and `about`, and directions `[{"site_id":"site-1","direction":42,"kinds":{"home":"schematic editorial"}}]`. Invocations were `bun check-homepage-directions.ts <directions> <config> <root>` and `bun design-prep.ts review-network --root <root>`. The fixture was removed after the proof.

Observed consequence: the base gate exits 1 with the named direction violation. The reviewed gate and prep instead throw `TypeError: text.toLowerCase is not a function`; prep exits 1 and produces no `network-plan.json`. This is a changed failure in the real file-consumer path, not a unit-only input: the gate can no longer diagnose the type error it already recognizes, and prep cannot repair that invalid artifact, including its missing `about` idea.

Contract hit: design Q3 requires an existing file that fails validation to produce the network-plan unit with violations; plan D1 requires a collected result and D2 reserves thrown errors for I/O/JSON parsing. The fixture also exercises C1's missing per-kind idea, but the additional direction-type failure prevents its required handoff. Fix the collection flow so an entry already rejected for its direction type is never consumed as a string in later checks, while continuing to collect independent violations. Add a reproduction at the CLI/prep boundary.

Evidence, read back with `akrogon log`:

`check review-b-invalid-direction: 0 implementation/check-review-b-invalid-direction-1793132071029-939758.log`

The diagnostic command exits 0 after recording the three child exits (base gate 1, head gate 1, head prep 1) and `repair handoff exists: False`; its success is not a passing product proof.

## Verification

The planned `bun test --isolate ./.claude/skills/design-satellite-homepage/test/` ran after the final test/helper/product changes on this head: 49 pass, 0 fail. Read back:

`check homepage-design-suite: 0 implementation/check-homepage-design-suite-1793131944596-923430.log`

Its new cases prove the normal invalid-file plan-only path and stale-handoff pruning (C1), unchanged valid direction/kinds (C2), two-violation CLI/prep parity (C3), and no empty kinds on those write paths (C4). They do not catch F1. The recorded planning red logs were read: C1 emitted site handoffs at base, C3 lacked the plan handoff at base, and the deliberate empty-kinds break failed C2/C4's equality assertion.

The existing `akrogon verify` receipt is current for the reviewed head and tree, with completed status 0 and `pending: false`: `/home/ivan/.akrogon/verify-passes/bdb32948-c84f-439b-9d4a-a8555db989e0/record.yaml`. Its configured cheap check is green, and its log was read back:

`verify cheap: 0 implementation/check-cheap-1793131972438-925216.log`

No planned test or runner was skipped, filtered, or disabled by this diff. No proof-command correction was recorded or needed. Existing current green evidence was reused; the additional diagnostic addresses the specific collection concern. No code was edited or committed during review.

## Documentation and scope

Read the reference index, skills area, current skill phase lane, network-plan instructions and verification gate. The changed instructions accurately describe the intended repair inputs and preserve the existing gate invocation. F1 prevents that intended behavior for the rejected value type above. No `AREA.md` or lesson file changed. The unmerged attempt-identity sibling remains within the design's explicit allowance.

## Test-Change trailers

Only `775a0979abf546dfa3e81aa91cfbc02cb0ee16a7` changes an existing path matched by `src/test-files.ts`:

> Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts adds the directions-revalidation describe (three cases), repairs the fixture sitemap to two kinds so its default directions file is valid under the real contract, and adds opts.directions/opts.plant plus a readHandoff helper; no existing expectation changed.

Accepted: the new cases map to brief C1–C4. Plan D6 cites the concrete fixture mismatch: default directions already carry `home` and `about`, while the old sitemap carried only `home`. Adding the missing sitemap page makes that existing fixture valid under the unchanged exact-kind contract. No existing expectation was changed or deleted, and no other commit requires a trailer.

## Nits and operator actions

None.

## check.repair — 2026-10-27

Starting head: `0eadc20be03fd25a19a5176f93e67f901fde0c21`.
Repaired head: `1f24f45bec0b47e7ea4a9e5b93f06d5a11471241`.
Result: **ready**. Both initial review Fixes are repaired.

### B.F1: rejected direction types

Reproduction commit `7f9c8ea77` adds one CLI/prep boundary test using the network-plan artifact source recorded in F1. Its `Test-Change` trailer cites that integration. The test fails before the product repair because prep exits 1, then passes with a plan-only handoff, both independent violations collected, and gate/prep parity:

- `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1793132232160-974603.log`
- `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1793132239529-976562.log`

Fix commit `925cd8c2b` keeps accepted direction strings in a typed collection at the existing type check. Duplicate-direction and denylist checks consume that collection; per-kind checks still inspect every entry and collect their independent violations. The search found both unsafe string-consumption sites in this validator and its two callers (CLI and prep); both sites are repaired together. No fallback or exception handler was added.

### A.F1: photo-gate fixture

Commit `1f24f45be` derives each fixture site's idea keys from its actual producer sitemap rather than supplying only `home`. Existing assertions are unchanged. This repairs fixture input, not an expected result, so it is within B's repair scope. Its `Test-Change` trailer cites A.F1 and the real `buildFixtureSites` producer.

Before: A's recorded run, read back during repair, failed the existing F4 assertion because `needs_photo_gate` was empty:

`check photo-gate-directions: 1 implementation/check-photo-gate-directions-1793132137050-965178.log`

After: the same command, `bun test --isolate ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts`, passes F4 and all 23 tests:

`check repair-b-photo-fixture: 0 implementation/check-repair-b-photo-fixture-1793132267339-980976.log`

### Final verification

The unchanged planned command, `bun test --isolate ./.claude/skills/design-satellite-homepage/test/`, passes 50 tests after both repairs. It includes A's original C1–C4 cases, which B did not write, and B's one regression reproduction. All exercised inputs match the repaired head; no files changed after these proof runs except committing their already-tested contents.

`check repair-b-homepage-suite: 0 implementation/check-repair-b-homepage-suite-1793132270206-983631.log`

`akrogon verify` passes on committed head `1f24f45bec0b47e7ea4a9e5b93f06d5a11471241`. Receipt `/home/ivan/.akrogon/verify-passes/045e1b6c-5484-4109-870d-fb912c73a3ae/record.yaml` has `pending: false` and status 0:

`verify cheap: 0 implementation/check-cheap-1793132291441-987022.log`

All cited logs were read back with `akrogon log`. `git diff --check` passes and the code worktree is clean. The new test removes its temporary network in `finally`; the photo-gate suite retains its existing cleanup. No proof command, test expectation, locked decision, or live-action scope changed. No items are handed to A, no operator actions remain, and B holds no reusable Nits.

## merge — 2026-10-27

Attempt: `c4c1dd33-1798-4a36-a109-67b69beadf4d` (solo).
Old base: `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c`.
Prior reviewed/repaired head: `1f24f45bec0b47e7ea4a9e5b93f06d5a11471241`.
Fetched rebase target: `1fc2ba495eded9333c488c4b4f2565cd29bd8fa0`.
Resolved head: `94183c12613d298826f0d4808ed6894951608c62`.

Resolved conflicts in `design-prep.ts` by preserving main's plan generations and using them for both absent and invalid directions; main's plan-only renderer-upgrade behavior is retained. In `design-prep.test.ts`, preserved main's renderer/chrome fixtures, full sitemaps and absent-directions option alongside this leaf's explicit invalid directions and planted handoffs. Retained both filesystem imports. No assertions were changed.

Computed `git range-diff 4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c..1f24f45bec0b47e7ea4a9e5b93f06d5a11471241 1fc2ba495eded9333c488c4b4f2565cd29bd8fa0..94183c12613d298826f0d4808ed6894951608c62`; the kept output records the conflict-resolution diff and shows the validator and both repair commits unchanged in substance:

`check merge-b-range-diff: 0 implementation/check-merge-b-range-diff-1793137067984-2330709.log`

The installed retired-lesson helper returned `none`:

`check merge-b-retired-lessons: 0 implementation/check-merge-b-retired-lessons-1793137067805-2330632.log`

Trailer-only commit `ee924bef7d00d3f22d12a390cc764543e7bfdd94` records the real upstream sources for the test conflict resolution. This is the merge-tested head. Both rebase evidence logs above were read back.

### Merge integration finding: stale directions in the expanded sitemap fixture

Main's renderer/chrome integration supplies `SITEMAP_PAGES` with `home`, `service`, `about`, `contact` and `thank_you`. Its `writeDirections` helper still supplies only `home` and `about`, while this leaf now enforces exact kind coverage before site specs. Thus the formerly valid fixture takes the plan-only path, and this leaf's valid-directions criterion test fails at `design-prep.test.ts:507`: expected `site-1.json`, received `["network-plan.json"]`. The C2 expectations also remain written for two idea keys, so its proof inputs and observations must be reconciled with the expanded fixture without weakening the exact-kind rule or losing main's renderer/chrome regressions. This is caused by integration of this leaf's validator with the new fixture, not a known base failure.

Narrow reproduction on merge-tested head `ee924bef7d00d3f22d12a390cc764543e7bfdd94`, read back with `akrogon log`:

`akrogon run-check --name merge-b-valid-directions -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts -t "a valid directions file still emits site specs carrying its per-kind ideas verbatim"'`

`check merge-b-valid-directions: 1 implementation/check-merge-b-valid-directions-1793137109508-2347540.log`

No expectation correction was made by B. This integration correction belongs to A under the merge skill's test-expectation exception. No push was attempted.

### Completed red merge verification and handoff

`akrogon verify --attempt c4c1dd33-1798-4a36-a109-67b69beadf4d` completed with exit 1 on rejected head `ee924bef7d00d3f22d12a390cc764543e7bfdd94`, based on `1fc2ba495eded9333c488c4b4f2565cd29bd8fa0`. The receipt's configured failing command is exactly `bun run framework:verify` (its core stage fails); the run completed, was not stopped, and its log was read back:

`verify verify: 1 implementation/check-verify-1793138330773-2331096.log`

Receipt: `/home/ivan/.akrogon/verify-passes/90b566c3-2347-40da-9712-c64ca1472d5c/record.yaml`, completed status 1, `pending: false`.

The full run reports 17 failing homepage-design tests in `design-prep.test.ts`, covering classification, renderer/chrome admission, revalidation, repair bounds and attempt identities. They share the fixture-contract integration above. Representative output is `Expected to contain: "site-1.json"; Received: [ "network-plan.json" ]` in the valid-directions case. The non-string/parity cases also now have additional missing-kind violations from the expanded sitemap, so their original two-violation observations need matching fixture inputs.

The same root also fails one satellite-content integration: `chrome-copy-complete gate > a below-floor site design-prep admits is upgraded and its migrated chrome passes the gate`, at `.claude/skills/write-satellite-content/test/chrome-gate.test.ts:385`, with `ENOENT ... /00-network/renderer-upgrade.json`. Its real `runDesignPrep` fixture writer at line 182 writes `kinds: {}` despite supplying a populated sitemap. Prep correctly emits plan-only and leaves the upgrade intent absent. Reconcile that fixture with the shared validator as part of this repair. Its narrow reproduction command is `bun test --isolate ./.claude/skills/write-satellite-content/test/chrome-gate.test.ts -t "a below-floor site design-prep admits is upgraded and its migrated chrome passes the gate"`.

These are leaf-caused integration failures, so the unrelated-red retry/known-red procedure does not apply. No merge-time mechanical repair can settle the C2 fixture observations without choosing the corrected proof inputs/expectations. Handed to A: reconcile both fixture writers and the intentional revalidation cases with their real sitemaps, preserve main's renderer/chrome and attempt-identity regressions, reproduce the rejected-head failure with the narrow commands, and rerun the affected planned proofs and verification. The broad configured merge command is not to be replayed through `run-check`.

Merge remains blocked. No `merged --check`, push, completion, or broadcast occurred. The rebase is complete and the code worktree is clean.

## check.review after check.fix — 2026-10-27

Base: `1fc2ba495eded9333c488c4b4f2565cd29bd8fa0`.
Prior rejected merge head: `ee924bef7d00d3f22d12a390cc764543e7bfdd94`.
Reviewed repair head: `1a5b8e8b5af77898c250e7acd4084a6dbe78a5ed`.
Verdict: **ready**. No blocking findings or held Nits.

Reviewed only the two repair commits after the rejected head. A did not refresh the branch: the base is unchanged and the history adds only `c1a77d228` and `1a5b8e8b5`, so no new range-diff is needed. The earlier rebase resolutions and product changes remain as recorded above.

The merge integration finding is resolved. `writeDirections` now uses the same per-site page list the sitemap writer consumes, including `site.sitemapPages` overrides. The valid-file test compares emitted directions and ideas with the written artifact and checks idea keys against the actual sitemap. This preserves C2/C4's observations while removing the obsolete two-key expectation. The non-string and parity fixtures provide every idea except `about`, retaining both independent violations and the exact two-violation assertions. Classification, renderer/chrome admission, repair bounds and attempt identities retain their existing assertions. `runDesignPrep` in `chrome-gate.test.ts` reads each written sitemap and emits distinct direction/idea text per site; all assertions in that file are unchanged. No validator or other product code changed in this repair.

### Red merge reproduction and current evidence

The implementation report records the rejected merge command, failing outcome, rejected base/head, repair commits, current base/head and rerun logs. The supporting worker briefs record the file-suite commands. Read the referenced red and green logs and confirmed their test names and scopes:

- `check repro-design-prep: 1 implementation/check-repro-design-prep-1793138523496-2751762.log` — on the rejected head, the real design-prep file suite ran 24 tests with 17 failures.
- `check repro-chrome-gate: 1 implementation/check-repro-chrome-gate-1793138531540-2757182.log` — on the rejected head, the filtered below-floor admission case failed with `ENOENT renderer-upgrade.json`.
- `check repair-design-prep-suite: 0 implementation/check-repair-design-prep-suite-1793138822039-2808838.log` — `bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts`, 24/24 pass.
- `check repair-chrome-gate: 0 implementation/check-repair-chrome-gate-1793138825823-2809759.log` — `bun test --isolate ./.claude/skills/write-satellite-content/test/chrome-gate.test.ts`, 17/17 pass, including the rejected filtered case.
- `check repair-homepage-suite: 0 implementation/check-repair-homepage-suite-1793138839040-2810531.log` — the unchanged planned command `bun test --isolate ./.claude/skills/design-satellite-homepage/test/`, 59/59 pass, including C1–C4 and B's earlier invalid-direction reproduction.

All green runs follow the final changes to their tests/helpers and match the reviewed head's inputs. No case, runner or planned command was skipped or disabled. These fixture repairs need no product change or proof-command correction. Existing current green evidence is sufficient; B did not repeat the suites or the broad merge command during this re-check.

`akrogon verify` has a completed green receipt for the exact reviewed head and tree at `/home/ivan/.akrogon/verify-passes/78db019c-37cb-46d1-9f68-493ba0aec482/record.yaml`: status 0, `pending: false`. Its configured check log was read back:

`verify cheap: 0 implementation/check-cheap-1793138858060-2811945.log`

The full merge suite remains for the next merge attempt; the earlier rejected merge receipt is not reused as a green result.

### Test-Change trailers and scope

`c1a77d228` carries `Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts` with the exact-kind fixture repair and merge attempt `c4c1dd33` as its real source. Accepted: the changed C2 expectation now observes the written file and actual sitemap, preserving the brief's unchanged-ideas outcome and preventing empty kinds; the other changes correct inputs rather than deleting regressions.

`1a5b8e8b5` carries `Test-Change: .claude/skills/write-satellite-content/test/chrome-gate.test.ts` with the rejected merge's `ENOENT` as its real source. Accepted: it corrects the fixture's empty idea map and shared direction while retaining every assertion.

Both existing test paths match `src/test-files.ts`. No documented behavior changed in the repair, no `AREA.md` changed, and no lesson files changed. `git diff --check` passes and the code worktree is clean. Earlier review findings remain resolved. No operator action or handoff to A remains.
