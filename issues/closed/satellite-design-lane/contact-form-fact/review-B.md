# Review B: contact-form-fact

Date: 2026-10-27. Phase: check.review. Verdict: **ready**.

Base: `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c`.
Reviewed head: `c0e5532e038e6285f6db10c3a574ff71b720e87b`.

## Findings

No Fixes, Nits or operator actions.

The five-file diff implements the brief and corrected Q6 scope. `briefJson` emits the fact only for contact pages, and the schema admits the new string. Both first-build and idea-driven paths use this emitter. The page repair path spreads the stored brief, preserving the field. The contact instruction explicitly forbids all six conflicting claims. The form validator is unchanged. Retained-copy repair and a delivery endpoint remain outside this leaf's locked scope.

Read the reference index, skills area entry, writer skill's contact route, changed contact subroutine, brief schema, context splicing and repair consumer. The instruction is injected verbatim alongside the raw brief. No other documented behavior changed. No AREA.md is in the diff.

## Test-Change trailers

Commit `2674b2ff62d19d4e4fb6b4e910a3a7a2a4c24ca6` contains:

```text
Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts adds contact_form_fact presence/absence case for criterion 1
Test-Change: .claude/skills/write-satellite-content/test/contact-no-reply.test.ts adds page-kind-contact.md rule assertion for criterion 2
```

Both paths match `src/test-files.ts`. Each trailer cites the matching brief outcome. Both changes add cases without changing or deleting existing expectations. The product commit has no further test changes. No planned test, runner configuration or fixture was skipped or disabled.

## Verification

Read the retained logs through `akrogon log`:

- C1: `check c1-contact-fact: 0 implementation/check-c1-contact-fact-1793130840225-630603.log` runs the complete planned file: 35 pass, 0 fail, including contact presence, sibling absence and schema validation. The missing-behavior red log `implementation/check-c1-contact-fact-1793130666512-623895.log` fails on the absent fact. The deliberate all-kinds emission red log `implementation/check-c1-break-allkinds-1793130673247-624301.log` fails on the home brief carrying the field.
- C2: `check c2-contact-instruction: 0 implementation/check-c2-contact-instruction-1793130841129-630705.log`: 2 pass, 0 fail, including the existing fixture-network context injection test. The new case is red before the instruction change in `implementation/check-c2-contact-instruction-1793130678783-624535.log`. The current instruction also satisfies the rule on direct review.
- C3: `check c3-site-design-unchanged: 0 implementation/check-c3-site-design-unchanged-1793130836133-630414.log`. Independently confirmed the base-to-head validator diff is empty: `check b-review-receipt: 0 implementation/check-b-review-receipt-1793130943554-641154.log`.
- Adjacent suites: `check schema-batch-adjacent: 0 implementation/check-schema-batch-adjacent-1793130760299-626590.log`: 23 pass, 0 fail.
- Required checks: `verify cheap: 0 implementation/check-cheap-1793130859064-630905.log`. Read its output and the completed verify record `83e109b2-d0db-4755-88bf-1fa402385f6c`: it records this exact base/head and tree, exit status 0, and `verify leaf c0e5532e038e6285f6db10c3a574ff71b720e87b: green`. Read-back evidence: `check b-review-green-receipt: 0 implementation/check-b-review-green-receipt-1793130963206-642458.log`.

All relative log paths above are under this leaf. The report's explicit `./.claude/...` test paths select the same complete files and cases named in the plan. The full green runs postdate both final tests and product changes, with no test filtering. No stale test proof is relied on. Existing current-head evidence is sufficient, so the checks were not repeated.

The report separately identifies the optional site-design test mismatch as pre-existing and filed at https://github.com/Tamdoma/tamdoma-framework/issues/447. That test is not a required check or the C3 observation, which proves the validator was not changed. This review does not rely on that failed optional run as passing evidence.

The review's first receipt-location lookup returned exit 2 because the guessed `verify-receipts` directory does not exist. The subsequent read of the actual verify-pass record and its status resolved the lookup. This was an inspection command, not a failed product check.

No live or paid operation was needed. No reusable Nit remains to record.

## Merge check, 2026-10-27

Attempt: `635ca3c5-af3c-4ea9-b909-8985f4d86d49`. Rebase target and recorded merge base: `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c`. Reviewed/rejected head and applied top: `c0e5532e038e6285f6db10c3a574ff71b720e87b`. The worktree is clean and remains at that head. No fetch, rebase, repair commit or push was performed.

The command's completed merge verification run `a824e8b5-48fe-42c9-84a0-832f61bf7e6e` ran `akrogon verify --attempt 635ca3c5-af3c-4ea9-b909-8985f4d86d49`. Its configured command, exactly as invoked, was `bun run framework:verify`, exit 1. Receipt: `verify verify: 1 implementation/check-verify-1793132256471-646175.log`. Read the failing log through `akrogon log` and the verify-pass record/status. Receipt inspection: `check b-merge-red-receipt: 0 implementation/check-b-merge-red-receipt-1793132583895-1009091.log`.

### F1: recorded contact brief expectation omits the new fact

Source: the configured full verification runs `hooks:selftest`, whose `.claude/hooks/tests/client-voice-spine.test.ts:1532` case runs the real producer on the Summit seed and compares every fresh brief against `recording/briefs`. At line 1537, `contact.json` fails because the producer now correctly emits the brief criterion's required field while `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/briefs/contact.json` still lacks it. Consequence today: the required merge check fails and this head cannot land.

```text
error: contact.json
+ "contact_form_fact": "The page renders a contact form whose messages are not delivered.",
(fail) stage 4: write > satellite lane (recorded claude-sonnet-5-5/high run on the Summit seed) > (a) real prepare-briefs on the seed reproduces the recorded briefs
```

The runner completed: `4574 pass`, `1 fail`, `Ran 4575 tests across 303 files`. The failure has a direct cause in this leaf's changed producer, so the unrelated-red retry and known-red procedure do not apply. No unchanged full-suite retry was run.

### Handed to A

F1 requires a test expectation/fixture compatibility correction, which merge-issue explicitly reserves for A. Correct the current-producer expectation using brief criterion 1 as the source, preserving the original captured recording's provenance. The fixture already distinguishes adapted compatibility files from untouched files under `recording/original/`; `recordedBriefs()` reads the adapted `recording/briefs/` files. Keep the historical model-output evidence intact. No paid writer replay is authorized or needed for the deterministic producer mismatch shown here.

Narrow reproducing command for A: `bun test --timeout=30000 ./.claude/hooks/tests/client-voice-spine.test.ts -t 'real prepare-briefs on the seed reproduces the recorded briefs'`. This command is proposed for the required red-before/green-after reproduction, not claimed as executed by B. A must record its actual invocation and results on the rejected and repaired heads, and rerun required verification under the repair workflow. The configured merge suite remains owned by `akrogon verify`.

## Re-check after check.fix, 2026-10-27

Verdict: **ready**. F1 resolved. No new Fixes, Nits or operator actions.

Prior reviewed/rejected head: `c0e5532e038e6285f6db10c3a574ff71b720e87b`. Repaired head: `cbab0e8dc2bc8102c5775472020854ac0c7b6fb2`. Prior and handed-off base: `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c`. The report records a fetch/rebase refresh with no branch movement. B independently ran:

```text
git range-diff 4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c..c0e5532e038e6285f6db10c3a574ff71b720e87b 4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c..cbab0e8dc2bc8102c5775472020854ac0c7b6fb2
```

The two original commits are unchanged. The sole repair commit adds the required fact to the adapted contact brief. Its source is brief criterion 1 and the real producer output recorded in F1. The original capture, test assertions and runner configuration are unchanged. The fixture equality check remains intact. No documented behavior changed in this repair, and no AREA.md is changed. Evidence read back: `check b-recheck-diff: 0 implementation/check-b-recheck-diff-1793132769174-1151064.log`.

New repair trailer, on `cbab0e8dc2bc8102c5775472020854ac0c7b6fb2`:

```text
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/briefs/contact.json adds the contact_form_fact field the producer now emits; untouched capture preserved under recording/original/
```

The fixture path matches `src/test-files.ts`. The trailer's reason matches F1's producer trace and criterion 1. The earlier trailers remain unchanged and retain their initial review judgment.

Read the current repair evidence through `akrogon log`:

- F1: the report records the rejected merge command/output, its base/head, and the exact narrow reproducing command and arguments. `check f1-repro-red: 1 implementation/check-f1-repro-red-1793132676273-1050072.log` fails on the missing fact at the rejected head. The identical invocation at the repaired head gives `check f1-repro-green: 0 implementation/check-f1-repro-green-1793132696398-1080318.log`: 1 pass, 0 fail. The 185 filtered cases are outside this deliberately narrow reproduction, not skipped planned criterion cases.
- C1/C2/C3: current-head logs `implementation/check-c1-contact-fact-1793132708546-1091339.log` (35 pass), `implementation/check-c2-contact-instruction-1793132709710-1094243.log` (2 pass), and `implementation/check-c3-site-design-unchanged-1793132709836-1094918.log` (exit 0) follow the final fixture change. No planned proof command was changed.
- Required checks: `verify cheap: 0 implementation/check-cheap-1793132734466-1100762.log`. Completed verify run `95db14b3-9dc3-4f92-b203-ee0aca7ea410` records the repaired head, tree `5e3a2bdf534704f1c218466f89efb83a1c05d6c3`, unchanged base, status 0 and `verify leaf cbab0e8dc2bc8102c5775472020854ac0c7b6fb2: green`. Receipt inspection read back: `check b-recheck-receipt: 0 implementation/check-b-recheck-receipt-1793132781536-1156388.log`.

All relative log paths are under this leaf. The repair evidence is current, so B did not repeat completed checks. The full merge suite remains for the next merge attempt. No reusable Nit remains to record.

## Second merge check, 2026-10-27

Attempt: `86393a4b-53bf-4fa6-9d2a-54b06d0588cd`. Applied rebase target: `1fc2ba495eded9333c488c4b4f2565cd29bd8fa0`. Rejected/tested head and applied top: `5c42fb1147ee02c87222962a1517de021a73b12a`. Prior reviewed base/head: `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c` / `cbab0e8dc2bc8102c5775472020854ac0c7b6fb2`. Worktree clean. B did not fetch, rebase, commit or push.

B computed `git range-diff 4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c..cbab0e8dc2bc8102c5775472020854ac0c7b6fb2 1fc2ba495eded9333c488c4b4f2565cd29bd8fa0..5c42fb1147ee02c87222962a1517de021a73b12a`: all three leaf commits are equivalent after rebase. Evidence read back: `check b-merge2-rebase-diff: 0 implementation/check-b-merge2-rebase-diff-1793139655806-2902656.log`.

The command's completed run `edaee90b-77be-47fd-a9d9-8ed636f88bee` invoked `akrogon verify --attempt 86393a4b-53bf-4fa6-9d2a-54b06d0588cd`. Its configured command, exactly as invoked, was `bun run framework:verify`, exit 1. Receipt: `verify verify: 1 implementation/check-verify-1793139630565-2606952.log`. B read that log with `akrogon log` and inspected the run's record/status.

### F2: the contact fixture adaptation is absent from its declared transform

Source: the configured merge suite's `hooks:selftest` runs `.claude/hooks/tests/client-voice-spine-adaptations.test.ts`, whose `every declared transform reproduces the committed file byte-for-byte` case compares each adapted fixture's added keys against `TRANSFORMS`. The contact fixture changed by the F1 repair adds `contact_form_fact`, but its `satellite-write/recording/briefs/contact.json` transform still lists only the earlier direction/voice additions. The assertion at line 676 therefore fails. Consequence today: the provenance contract and required merge verification are red. The runner completed with 4574 pass and 1 fail across 303 files.

```text
error: satellite-write/recording/briefs/contact.json added keys
+ "contact_form_fact",
(fail) post-capture adaptations are exactly the declared transforms > every declared transform reproduces the committed file byte-for-byte
```

This has a direct causal link to the leaf's fixture repair, so it is not an unrelated base red. No unchanged full-suite retry or known-red run applies. The captured original contact brief remains untouched.

### Handed to A

F2 requires correcting a test expectation/declared fixture transform after integration with the provenance guard. The merge skill reserves that correction for A. Record the contact-specific adaptation with criterion 1 and the F1 producer trace as its source, keeping the original capture and provenance assertions intact. Do not make the field an expected addition to every brief: this leaf emits it only for contact. Check the related adaptation declarations and consumers so the repair covers this fixture's full contract.

Narrow reproducing command for A: `bun test --timeout=30000 ./.claude/hooks/tests/client-voice-spine-adaptations.test.ts -t 'every declared transform reproduces the committed file byte-for-byte'`. B has not executed this proposed command. A must record it red on rejected head `5c42fb1147ee02c87222962a1517de021a73b12a` and green after the repair, plus current required verification. No live or paid action is needed.

## Second re-check after check.fix, 2026-10-27

Verdict: **ready**. F2 resolved, F1 remains resolved. No new Fixes, Nits or operator actions.

Prior reviewed/rejected head: `5c42fb1147ee02c87222962a1517de021a73b12a`. Repaired head: `7363197aaf422385f9771c882bde69796a7f228d`. Prior and handed-off base: `1fc2ba495eded9333c488c4b4f2565cd29bd8fa0`. The report records a refresh without branch movement. B independently computed `git range-diff 1fc2ba495eded9333c488c4b4f2565cd29bd8fa0..5c42fb1147ee02c87222962a1517de021a73b12a 1fc2ba495eded9333c488c4b4f2565cd29bd8fa0..7363197aaf422385f9771c882bde69796a7f228d`: the three prior commits are unchanged and only `7363197aa` is added. Read-back evidence: `check b-recheck2-diff: 0 implementation/check-b-recheck2-diff-1793139805423-3024658.log`.

The two-file repair adds the one contact-specific transform key and records the adaptation in the fixture metadata. Criterion 1 and the F1 producer trace justify this expectation correction. The generic field list and other transforms remain unchanged. Original captures and provenance assertions are preserved. No product behavior or runner configuration changed. No other documented behavior changed and no AREA.md is in the repair.

Repair trailers on `7363197aaf422385f9771c882bde69796a7f228d`:

```text
Test-Change: .claude/hooks/tests/client-voice-spine-adaptations.test.ts declares contact_form_fact among the contact brief's added keys so the byte-for-byte provenance replay covers the F1 adaptation; criterion 1 and F1 producer trace are the source
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/meta.json notes the second adaptation on the same fixture
```

Both paths match `src/test-files.ts`. The first cites the observable brief outcome and real producer output. The second accurately describes the metadata edit for that same correction. Earlier trailers and their review judgments stand.

Read the retained logs through `akrogon log`:

- F2: `check f2-repro-red: 1 implementation/check-f2-repro-red-1793139734789-2950273.log` reproduces the undeclared added key at the rejected head. `check f2-repro-green: 0 implementation/check-f2-repro-green-1793139749807-2971997.log` runs the complete repaired provenance file: 4 pass, 0 fail, including the exact failing case. Running the whole file retains that case and adds the other provenance checks. The implementation report records the original merge command/output, rejected base/head, reproducing command/arguments and repaired head/result.
- F1: `check f1-repro-green2: 0 implementation/check-f1-repro-green2-1793139761786-2983977.log` confirms the real producer still matches the adapted briefs on the repaired head.
- C1/C2/C3: current logs `implementation/check-c1-contact-fact-1793139757613-2978486.log` (35 pass), `implementation/check-c2-contact-instruction-1793139759596-2981184.log` (2 pass), and `implementation/check-c3-site-design-unchanged-1793139759766-2983862.log` (exit 0) postdate the repair. No planned test or proof command was removed, filtered or disabled.
- Required checks: `verify cheap: 0 implementation/check-cheap-1793139783897-2989264.log`. Completed run `fbcc9a85-4ceb-4af0-8815-ba4d52409161` records the repaired head, tree `49d0b6ee99933a071d454a8df3f853f2fa2386e9`, unchanged base, status 0 and `verify leaf 7363197aaf422385f9771c882bde69796a7f228d: green`. Receipt read back: `check b-recheck2-receipt: 0 implementation/check-b-recheck2-receipt-1793139813737-3026294.log`.

Relative logs are under this leaf. All required evidence is current, so B did not repeat completed checks. The merge suite remains for the next merge attempt. No reusable Nit remains to record.

## Third merge check, 2026-10-28

Attempt: `6be5373c-0bdd-47a2-b120-02f28c4f62d0`. Applied rebase target: `d9d9d7b25018e9422ca4109fdea1ca1060d219bf`. Applied/tested head: `5c4ada3af8f538dd839e7f4266c66f434b314539`. Previous reviewed base/head: `1fc2ba495eded9333c488c4b4f2565cd29bd8fa0` / `7363197aaf422385f9771c882bde69796a7f228d`. Worktree clean. B's range-diff confirms all four leaf commits are equivalent after rebase: `check b-merge3-rebase-diff: 0 implementation/check-b-merge3-rebase-diff-1793157713001-2650329.log`.

The command's completed merge verification `34952a42-bd9b-459a-8391-ab94acfdd295` ran `akrogon verify --attempt 6be5373c-0bdd-47a2-b120-02f28c4f62d0`, executing `bun run framework:verify`, exit 1. Receipt: `verify verify: 1 implementation/check-verify-1793157687530-2375126.log`, read with `akrogon log`.

The real failing child is `test:remote-image` (`node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`). The negative control's blocked Shopify request is intentional. The following normal fixture build unexpectedly records `GET /; GET /`, failing `no network attempts during build` and exiting 1. The token-contrast seeded failures are expected aggregation-test output, not additional failing tests. No leaf file touches remote-image, its kit or its runner, and the changed contact brief/instruction has no path into that standalone Astro fixture build. B started the one required unrelated-red retry on the unchanged head, using the identical `akrogon verify --attempt 6be5373c-0bdd-47a2-b120-02f28c4f62d0`; run `522784e3-101f-44aa-aa02-11d1c234143c`.

### Retry result and merge gate

The unchanged-head retry completed green: `verify verify: 0 implementation/check-verify-1793158964175-2650782.log`, `verify merge 5c4ada3af8f538dd839e7f4266c66f434b314539: green`. Read that log through `akrogon log`: the remote-image negative control rejects the attempted fetch, the normal build reports `[PASS] no network attempts during build`, and all its assertions pass. The hook suite reports 4597 tests and 0 failures. The completed retry record confirms the same head, base and tree `5f4d5c2f51dc2ae1015394f8d53df5475f5c01df`, exit status 0. Receipt inspection read back: `check b-merge3-owner: 0 implementation/check-b-merge3-owner-1793159016636-2914547.log`.

Disposition: **inconsistent**, retaining the initial red log `implementation/check-verify-1793157687530-2375126.log` and green retry log above. No base-red claim, filing or code repair is warranted by this green retry. The temporary streaming capture files disappear on completion; the kept check log is the retained evidence.

`akrogon phase contact-form-fact merged --slot B --check --attempt 6be5373c-0bdd-47a2-b120-02f28c4f62d0` returned `ok`. All completion-owner leaf briefs were gathered before the final merge call. F1 and F2 remain resolved.
