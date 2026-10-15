# Review B: bounded-lane-ownership

Base: e4a0ce85414b1ff966860d174b7196e634d655ab
Reviewed head: 800c367ae3c63fedaf64cab5745e85e4dd9bdb94
Phase: check.review, initial blind review. Debate is off.
Verdict: fix

## F1: Spawned motion probe shared dependencies are omitted from selection

Real source: `bun run test:motion-probe` runs `test-audit-design-impeccable/test/motion-probe/run.js`. Its `probeScript` points to `kit/scripts/lib/motion-probe.mjs` and is spawned once per fixture page. That engine imports `.claude/skills/_shared/libraries/static-http.mjs` and `page-measure.mjs`, and calls their server/browser functions. These are real framework dependencies, not synthetic fixture input.

The new `test:motion-probe` ownership covers only `.claude/skills/test-audit-design-impeccable/`. The regenerated map contains neither shared dependency for this lane. Mojibake's broad `.claude/skills/` ownership accounts for either changed path, so conservative unknown-path selection does not rescue the missing lane.

Live reproduction on the reviewed head: call the real `selectionForChanges` with the real package scripts, `loadOwnership`, `loadPathMap`, and one changed path at a time, with package delta `{selectAll:false,names:[]}`:

```json
{"changed":".claude/skills/_shared/libraries/static-http.mjs","motionSelected":false,"selected":95}
{"changed":".claude/skills/_shared/libraries/page-measure.mjs","motionSelected":false,"selected":95}
```

Consequence today: an edit to the server or browser implementation exercised by motion-probe can break that lane without running it on the leaf. Before this change its always ownership selected it. This violates brief criterion 2's touched-read outcome and design always-floor 1a's breadth lock. Cover the spawned engine's real shared import closure in ownership/resolved mapping and prove selection at those dependency paths. D4's ownership rationale covers the spawned engine's own skill but misses these imports, so any needed plan correction belongs to A.

## Verification

- Read brief, plan, design, implementation report, reference index, workflow AREA and testing guide, then reviewed all four changed files and their live callers.
- Own-property guards fix the prototype-name crash at the lookup boundary. Param alias deferral reaches `fixture-install`'s `cur -> start` and binds the external scratch root.
- Checked the six live lane runners against ownership, including recursive mojibake scans, fixture copies, symlinks and spawned engines. F1 is a missing shared dependency behind the motion engine.
- The latest saved cheap log embeds base/head matching this review and includes `test:changed-reads: ok`. Latest selftest log reports 3744 pass, 0 fail. Latest test_changed log completes successfully according to the report and contains terminal Done lines for the selected suites. It actually selects 95 of 141 leaf scripts, contrary to the report's select-all description. That report wording is not a separate correctness blocker.
- The report records all required configured checks green at the reviewed head. No runner, package script, existing test or fixture was disabled or filtered by this diff.
- Review B reran the planned standalone test command without the report's extra timeout option: all four added cases passed, but the unchanged frozen-range test timed out after 5000ms during Git, yielding 28 pass / 1 fail. The first-run evidence and pending one-retry record are `implementation/review-B-focused-first.log` and `comparison-B-focused.json`. Final retry disposition follows below.
- No AREA file or lesson line changed. No documented behavior changed outside the script's existing read-resolution contract.

## Test-Change trailers

- `9d3614f9cee622436b0d7172367792dc78eadd17`: `Test-Change: .claude/workflow/scripts/run-test-changed.test.ts gains resolver-crash, bounded-lane selection and map-miss cases for bounded-lane-ownership`. Accepted: adds the planned C1-C3 cases, with four intended reds recorded before product changes.
- `800c367ae3c63fedaf64cab5745e85e4dd9bdb94`: `Test-Change: .claude/workflow/scripts/run-test-changed.test.ts narrows the unrelated-change assertion to the five lanes not owning .claude/skills/ and asserts test:ahrefs-client selected; real selectionForChanges output showed hooks:verify-mojibake legitimately selected by its .claude/skills/ ownership`. Accepted: the actual scanner recursively reads `.claude/skills/`, so the ahrefs path is a real mojibake read. The original negative expectation contradicted that source. Current added tests passed in B's run after the final test edit.

No operator actions or deferred Nits.

### Retry disposition

The one whole-file retry exited 1: 9 pass, 20 timeout failures, 1 error, 674.92s. The initially failing frozen-range test passed in the retry (153ms). Most retry failures timed out in unchanged Git setup. The added boundedness test spent 529s computing live read sets under host load. No leaf defect is established by these timeouts. The required base-run of the same Bun command was submitted and queued by admission at anon+shmem 53.7 GiB >= 48 GiB. Do not treat these units as known-red without the base result.

### Incomplete base comparison and pass stop

The base-run never received admission. After repeated queue output holding anon+shmem near 49.6-50.1 GiB against a 48 GiB limit, B stopped only its own recorded queue PID 1149003. Its exact argv is preserved in `implementation/review-B-base-queue.json`; it had no children before SIGTERM, exited 143, and `/proc/1149003` is absent. No base checkout or child test started. Admission and termination evidence is `implementation/review-B-base-admission.log`. The comparison record remains explicitly incomplete, with every unit unverified. No known-red or base defect is claimed, and no automatic base rerun is allowed.

The skill requires an incomplete interrupted base invocation to stop the pass with `akrogon phase ... failed`. F1's product verdict remains fix, but this pass cannot submit the normal repair transition with completed comparison evidence.

## Operator actions

Free enough host memory for anon+shmem to fall below 48 GiB, then resume review B. One concrete action available to the operator is closing Mission Center (PID 2668543), observed at approximately 8.3 GiB RSS. B used the local ivan shell identity for base-run and received the admission error above. B cannot terminate another run's processes: the skill allows stopping only processes started by this seat. Owner: operator. The exact next review prompt after clearing admission is `check-issue bounded-lane-ownership slot=B phase=check.review leaf=/home/ivan/Work/infra/tamdoma/framework/issues/open/test-cost/always-floor/bounded-lane-ownership`. Preserve F1 and the prior attempt record, do not repeat the same automatic retry.

## Resumed check.review, 2026-10-14

Base and head are unchanged. F1 and the prior test retry evidence are reused, not repeated. The operator explicitly directed a detached queue and forbade bare test runs outside run-check. B replaced the newly queued foreground invocation before admission and started detached PID 3096971:

`akrogon base-run --base e4a0ce85414b1ff966860d174b7196e634d655ab -- akrogon run-check --name review_b_focused -- bun test ./.claude/workflow/scripts/run-test-changed.test.ts`

This is an operator-requested continuation of incomplete base evidence, not an automatic extra test retry. Launcher metadata is `implementation/review-B-detached-base.json`, output is `implementation/review-B-detached-base.out`, and terminal exit is written to `implementation/review-B-detached-base.exit`. The queue remains detached across tool timeouts and will be polled to completion. The prior failed pass and comparison remain historical evidence, not a base-defect claim.

### Completed detached comparison and final verdict

The detached base invocation exited 0. `implementation/base-4050b6ed-94c5-4557-81b6-59ab1497b328.log` records setup success and 25 pass / 0 fail / 140 expects in 1.269s at base e4a0ce85414b1ff966860d174b7196e634d655ab. All existing tests that timed out in the earlier with-change runs pass without the change. The four newly added tests do not exist on the base. The first with-change run passed those four tests, and the implementation report records 29/29 green on this head with a 60s timeout.

`comparison-B-focused-resumed.json` preserves first-run and one-retry outcomes and records the completed base result. The initially failing frozen-range case passed on retry and base. Other timeout failures passed on the first run and/or have no counterpart because they are new. Scheduling and environment also changed to the operator-required run-check wrapper. None meets known-red conditions and no deterministic new leaf defect is claimed. These units remain unverified for comparison classification. After F1 is repaired, run the planned current proof through run-check and retain its terminal evidence.

The earlier memory blocker is resolved for this comparison. No operator action remains open. Required checks' saved green evidence still matches the unchanged reviewed head. No code, test or fixture changed during review. F1 remains the sole product Fix and final verdict is fix. The earlier failed pass is superseded by this completed resumed review.

## check.repair, 2026-10-14

Reviewed head remains 800c367ae3c63fedaf64cab5745e85e4dd9bdb94. Read both latest review verdicts. Both seats identify the same F1. No other Fix or open operator action remains.

### Handed to A

- F1: plan correction. D4 explicitly sets `test:motion-probe` ownership to `.claude/skills/test-audit-design-impeccable/` and claims coverage for its spawned engine, but lacks the engine's shared import closure. A independently traced the additional transitive dependency `integrations/lens/mockup-types.ts` through `static-http.mjs`. Correct D4 and the execution steps to cover the live shared dependencies (`static-http.mjs`, `page-measure.mjs`, `integrations/lens/mockup-types.ts`, and any imports their live closure requires), then prove touched-path selection before and after the fix. B's skill routes a missing plan step to A and forbids B editing plan/design.

No code or tests changed, no commits made, and no verification rerun was needed for this handoff. Existing first-run, one-retry, completed detached base evidence and configured check proofs remain under this leaf. A must run current proof and required checks through `akrogon run-check`, using detached admission and polling through terminal completion per the operator's instruction. The comparison's unverified timeout units must not be called known-red.

Requested next phase: check.fix, slot A.

## check.review re-check, 2026-10-14

Prior reviewed head: 800c367ae3c63fedaf64cab5745e85e4dd9bdb94
Reviewed repair head: da72dd5f022b17f53fa8476084ad5b3393bcfec5
Base remains e4a0ce85414b1ff966860d174b7196e634d655ab. No branch refresh or rebase is recorded for this repair. Reviewed only the two repair commits and their three-file diff. No code changed during re-check.

F1 resolved. `loadOwnership` accepts non-empty file entries. `selectionForChanges` uses exact equality for files and preserves prefix matching for slash-suffixed directories. Motion-probe ownership now includes `static-http.mjs`, `page-measure.mjs`, and `integrations/lens/mockup-types.ts`. Traced the engine's imports and `static-http`'s MIME import again: those are the repo-local import closure, while page-measure imports Node built-ins. The added assertions select motion-probe for each shared dependency and exclude an accounted neighboring file. The repair preserves conservative selection for unaccounted paths. No introduced defect found.

D4 now records the necessary file ownership correction. The earlier D6 general exclusion of selection changes is narrowed by that explicit repair decision; the actual change adds file equality without weakening unknown-path selection. No AREA file or lesson removal is in the repair. The existing script header now describes ownership folders and files, matching behavior. No other documented behavior changed.

### Verification evidence

- `implementation/report.md` records the repair test red before product code, then 29/29 passing after the final product commit, using `bun test --timeout 60000 run-test-changed.test.ts`; the test includes the real selection data for all three missing dependencies. It also records a current green reference check.
- `implementation/check-cheap-1791955635905-931770.log` embeds full base/head matching this re-check and shows `test:changed-reads: ok` plus completed check stages.
- `implementation/check-selftest-1791955765000-931769.log` ends with 3744 pass / 0 fail.
- `implementation/check-test_changed-1791957759071-426302.log` records the full selected 95-lane run, including playback-probe 5 pass / 0 fail and terminal Done lines. Report records exit 0 on repair head. The earlier single-lane retry record is not used to excuse a required check failure: the final full configured check is green.
- Required configured checks and planned proof are current after both repair commits. No test, helper, fixture, runner or package command was subsequently changed. No check rerun needed for a missing proof or new concern, and no merge_checks ran in this seat.

### Repair Test-Change trailer

`bbf3b7c378a19433fe42f7deecba3dc1b3272027`: `Test-Change: .claude/workflow/scripts/run-test-changed.test.ts asserts test:motion-probe selects on static-http.mjs, page-measure.mjs and integrations/lens/mockup-types.ts and not on a neighboring accounted key; source: run.js spawns kit/scripts/lib/motion-probe.mjs which imports those files (review F1)`. Accepted: the live spawned engine and its transitive MIME dependency substantiate the cited source. Existing expectations were retained and the repair assertions added.

No remaining Fix, Nit held by B, or operator action. Final verdict: ready.

## merge, attempt 4d7ecde6-6c53-4a41-a50f-d5f169fa7e93

Solo rebase target: 4e2b2ba4fb4921ba7c20b3352d9bcbd7db448f3b (origin/main). Prior reviewed base: e4a0ce85414b1ff966860d174b7196e634d655ab. Prior reviewed head: da72dd5f022b17f53fa8476084ad5b3393bcfec5. Resolved head: 8e93f3da23dfc4a4ff75e731d17156049668ee03.

Resolved the generated path-map conflict by preserving main's port-parallel test entry and listing both test:motion-probe and test:port-parallel on the motion runner key. No test expectation changed. Re-removal helper returned none. Config refreshed after rebase to the target above.

Range-diff:

```text
1:  9d3614f9c = 1:  b85ce977d test(workflow): cover bounded-lane resolver crash and de-always selection
2:  1060264b2 ! 2:  05901c4b8 fix(workflow): crash-free bounded read resolution and path-own six lanes
    @@ .claude/workflow/scripts/test-changed-paths.json
            "integrations:verify",
            "test:canonical-section-coherence",
     @@
    -       "test:canonical-section-coherence",
    -       "test:local-business-coverage"
    -     ],
    -+    ".claude/skills/test-audit-design-impeccable/test/motion-probe/run.js": [
    -+      "integrations:verify",
    -+      "test:canonical-section-coherence",
    -+      "test:local-business-coverage",
    -+      "test:motion-probe"
    -+    ],
    -     ".claude/skills/test-audit-journey-strategy/scripts/": [
            "integrations:verify",
    -       "test:ahrefs-client",
    +       "test:canonical-section-coherence",
    +       "test:local-business-coverage",
    ++      "test:motion-probe",
    +       "test:port-parallel"
    +     ],
    +     ".claude/skills/test-audit-journey-strategy/scripts/": [
     @@
            "test:local-business-coverage",
            "test:report-coverage"
3:  800c367ae = 3:  d3b985362 test(workflow): scope de-always negative selection to lanes outside .claude/skills/
4:  bbf3b7c37 = 4:  15de93aaa test(workflow): motion-probe selection on spawned-engine shared imports
5:  da72dd5f0 = 5:  8e93f3da2 fix(workflow): file-level ownership entries cover spawned-engine imports
```

All configured checks are named in merge_covers. Only merge_checks.verify must run: the full configured framework:verify command, with setup and own-modules guard. Queued detached per operator instruction.

### Green merge check

Full configured merge_checks.verify exited 0 on base 4e2b2ba4fb4921ba7c20b3352d9bcbd7db448f3b and head 8e93f3da23dfc4a4ff75e731d17156049668ee03. The generated map reference check reports `test:changed-reads: ok`, validating the combined conflict resolution. The complete suite reached terminal results, and no launched check child remains active.

Exact argv:

```json
[
  "akrogon",
  "run-check",
  "--name",
  "verify",
  "--",
  "sh",
  "-c",
  "flock \"$(git rev-parse --git-path akrogon-install.lock)\" sh -c 'bun install --frozen-lockfile --backend=copyfile' && akrogon guard own-modules && sh -c 'bun run framework:verify'"
]
```

Output: `implementation/merge-4d7ecde6-6c53-4a41-a50f-d5f169fa7e93-verify.out`. Exit evidence: `implementation/merge-4d7ecde6-6c53-4a41-a50f-d5f169fa7e93-verify.exit`. No comparison or advisory failure applies. No extra checks are required because merge_covers lists all three checks.

### Landing result

`merged --check` accepted attempt 4d7ecde6-6c53-4a41-a50f-d5f169fa7e93. `merged` exited 0 and printed `moved merged` and `deployed 4e2b2ba4fb49..8e93f3da23df`. Read-back via `git ls-remote origin refs/heads/main` confirms full head 8e93f3da23dfc4a4ff75e731d17156049668ee03. Working tree is clean and leaf phase is merged. No `issue complete` or `epic complete` line was printed, so no broadcast applies.
