# Review B — page-speed-collect

Verdict: fix
Base: `2d86010daccf95441474199ccdbba54c49f906b4`
Reviewed head: `c79f9b951c919b01531c6ea4035361c5458d43ae`
Date: 2026-10-14

## Scope and evidence

Reviewed the brief, plan, design, readiness grants, implementation summary and done-evidence, all product code, changed tests/fixtures and crawl/ingest/triage docs. Debate is disabled, so no positions or rebuttal artifacts exist. `implementation/report.md` is absent; used `implementation/summary.md` and `implementation/evidence/done-evidence.md` as the available implementation evidence. No peer review was read. No AREA.md changed. Opened the integration contract and the changed behavior's crawl/ingest documentation.

After the configured locked dependency setup, ran `bun test ./integrations/tests/pagespeed.test.ts ./integrations/tests/seo-spider-subroutines.test.ts`: **32 pass, 0 fail, 167 assertions** on the reviewed head. Also ran two direct collect probes with fake fetch, no live API or credentials. They used one temporary uniquely named site/run, cleaned in finally. Working tree remains clean. No code or tests were edited and no commits were created.

The recorded run has 27 eligible URLs, 54 measured lab slots, 54 URL no_data slots and 2 origin no_data slots. Counts match. Ingest replay contains 54 URL/strategy lab findings, 54 URL/form-factor data gaps, one coverage finding and one site-wide origin gap, all sourced from pagespeed.json. Existing evidence reports remote run/instance absence and lock release. Doctor addition is justified by the existing command-bearing integration contract. No ranking changes found.

## Fixes

### F1 — Invalid CrUX 200 bodies become successful measurements

Location: `integrations/pagespeed/commands/collect.ts:231–259`, `integrations/pagespeed/shared.ts:195–203`.

Criterion: brief C4 requires a schema-failing 200 to hold; C1/C2 and plan D7 require measured field values and a collection period. This explicitly named failure scenario does not require a production incident.

Reproduction at the collect boundary: use a valid recorded PSI response and a CrUX HTTP 200 body `{"record":{"collectionPeriod":{}}}` for every field call. Collect returns success and writes:

```json
{"processed":true,"slot":{"status":"measured","metrics":{},"collection_period":{}}}
```

The parser defaults an absent metrics object to `{}`, skips every missing metric and accepts an empty period. The shared file parser accepts that same measured slot. Consequently schema drift can report full field measurement coverage with no actual field values or dates, instead of stopping the audit. Validate the response and stored measured field shape sufficiently to reject this scenario. Preserve legitimately optional CrUX metrics if the real API contract allows them. Add a focused boundary regression. Existing schema-failure coverage exercises only PSI and does not catch this failure.

### F2 — JSON parse errors bypass credential redaction

Location: `integrations/pagespeed/commands/collect.ts:165–166,228–229`.

Criterion: brief C5 says the key never appears in errors or output; D10 requires one redaction function on every error. The named malformed-200 scenario and credential-echo scenario are expressly in scope.

Reproduction through collect with fake key `AIzaSENTINELREVIEWKEY123` and HTTP 200 body `AIzaSENTINELREVIEWKEY123 invalid JSON`:

```text
PSI 200 response failed schema validation: invalid JSON (JSON Parse error: Unexpected identifier "AIzaSENTINELREVIEWKEY123")
keyLeaked: true
```

Both JSON.parse catch paths interpolate the runtime's body-derived error text without redact. The runner then exposes that error. Apply the same redaction guarantee to schema parse errors on both APIs. A fake key with hyphens can hide this defect because Bun reports only the token before the hyphen. The current redaction test covers valid error JSON, not this path.

### F3 — Required test_changed failure has no valid comparison disposition

Source: the configured required `checks.test_changed` on this implementation, log `implementation/check-test_changed-1791948885429-562173.log`, lines 5107/5110 and 6700–6701.

The required check exits 1 on `site-nav e2e > plan, render, capture, gate and negatives`. This appears unrelated to the leaf diff, but its existing comparison does not satisfy the required evidence rule. `implementation/compare-test_changed-render-satellite-implement.yaml` calls the retry a whole-selection comparison while the retry log `check-tc-retry-rs3-1791955856793-456604.log` runs only one test file. It declares `state: inconsistent` but labels the failing unit `known-red` despite a passing retry and no base run. Another narrower retry log also exists. A green narrower run cannot replace the required same-command, same-arguments, same-scope retry or establish known-red.

Consequence today: this branch has a failed required check, with no valid known-red comparison permitting it to pass. This blocks under the skill's required-check rule. After repairs, run the printed checks and record their complete results in the implementation report. For any unrelated red, use the prescribed single same-scope retry and, only if still red, base-run comparison. Do not claim the existing record proves known-red, and do not repeat retries of that old comparison. The integration portion of the first check is green (438 pass), selftest is green (3744 pass), and the cheap log has no failure entries; those do not dispose of test_changed.

## Test-change trailers

The path rule in the installed akrogon `src/test-files.ts` includes test/fixture directories. Existing test expectation changes cite the planned pagespeed source replacement and crawl step, which justify replacing the old absent-export/empty-artifact expectations. Recorded fixtures and the recorded run are additions, with sources consistent with the plan and provenance. No old regression fixture was changed or removed. The final metadata-only trailer commit adds citations but changes no test content, so it does not invalidate earlier runs by itself.

Full trailers and their commit context:

```text
c79f9b951 docs(page-speed-collect): cite fixture test changes for implement gate
Test-Change: integrations/tests/fixtures/pagespeed/recorded-crux-200.json <worker U1 recording; real CrUX 200 body as test input>
Test-Change: integrations/tests/fixtures/pagespeed/recorded-crux-404.json <worker U1 recording; real CrUX NOT_FOUND body as test input>
Test-Change: integrations/tests/fixtures/pagespeed/recorded-crux-origin-200.json <worker U1 recording; real CrUX origin body as test input>
Test-Change: integrations/tests/fixtures/pagespeed/recorded-invalid-key-crux.json <worker U1 recording; real CrUX API_KEY_INVALID body as test input>
Test-Change: integrations/tests/fixtures/pagespeed/recorded-invalid-key-psi.json <worker U1 recording; real PSI API_KEY_INVALID body as test input>
Test-Change: integrations/tests/fixtures/pagespeed/recorded-psi-200.json <worker U1 recording; real PSI 200 body as test input>
Test-Change: integrations/tests/fixtures/pagespeed/recorded-psi-404-warning.json <worker U1 recording; real PSI 200-with-runWarnings body as test input>
Test-Change: integrations/tests/fixtures/pagespeed/recorded-psi-lighthouse-error.json <worker U1 recording; real PSI 400 lighthouse-error body as test input>
Test-Change: integrations/tests/fixtures/pagespeed/recorded-run/manifest.json <live-run evidence; pulled crawl manifest as recorded fixture>
Test-Change: integrations/tests/fixtures/pagespeed/recorded-run/pagespeed.json <live-run evidence; real collect output as recorded fixture>
Test-Change: integrations/tests/fixtures/pagespeed/recorded-run/provenance.json <live-run evidence; pulled crawl provenance as recorded fixture>
Test-Change: integrations/tests/fixtures/pagespeed/recorded-run/raw/internal_all.csv <live-run evidence; real eligible-URL export as recorded fixture>

18b60938e test(pagespeed): recorded-run fixture from live pull + collect (mdconsultingny.com, run 2026-10-14T01-59-22Z-91825afd)
Test-Change: integrations/tests/fixtures/pagespeed/recorded-run/ <worker U1 recording evidence; real pagespeed.json + exports as future test input>

5f41a7cec docs(seo-audit): ingest reads pagespeed.json; crawl runs pagespeed collect

be7bb0a77 feat(pagespeed): collect command, PSI+CrUX clients, resumable pagespeed.json

06e198e11 docs(page-speed-collect): cite test changes for phase gate
Test-Change: integrations/tests/seo-spider-subroutines.test.ts plan-issue page-speed-collect — asserts the new pagespeed Run Artifacts row, pagespeed_all removal and the whole-skill-crawl collect step (plan.md T12–T13)

8752f37d6 test(page-speed-collect): planned tests red — collect, slots, quota, holds, redaction, ingest docs
Test-Change: integrations/tests/seo-spider-subroutines.test.ts asserts the new
pagespeed Run Artifacts row, removal of the pagespeed_all handler, and the
whole-skill-crawl collect step

```

## Operator actions

None. All findings can be addressed within the authorized implementation and verification work.

## 2026-10-14 — check.repair B

Input head: `c79f9b951c919b01531c6ea4035361c5458d43ae`.
Repair head: `0ecdfa375cae2cc1cfb9dd997f48af97e9263624`.
Read both initial reviews. A has no Fixes. No operator action is open.

### F2 repaired

- Reproduction commit: `64240a36d` adds one parameterized boundary regression covering malformed PSI and CrUX HTTP 200 responses containing an alphanumeric fake key. Test-Change trailer cites F2 / brief C5.
- Before fix: `bun test ./integrations/tests/pagespeed.test.ts --test-name-pattern 'malformed.*200 parse errors'` exits 1, 0 pass / 2 fail; both exceptions contain the fake key. Log: `implementation/repair-B-F2-red.log`.
- Fix commit: `0ecdfa375` passes the API key into the CrUX parser and applies the existing `redact` helper to body-derived JSON parse error details in both API parsers. No response acceptance or stored schema changed.
- After fix: `bun test ./integrations/tests/pagespeed.test.ts ./integrations/tests/seo-spider-subroutines.test.ts` exits 0, 34 pass / 0 fail, 175 assertions. Log: `implementation/repair-B-F2-green.log`. This is current proof for C1–C7's test-covered behavior, including C5's regression. F1 remains explicitly unresolved.
- Existing real recorded run parsed with current code, eligibility and lab counts checked: 27 URLs, 54 measured lab slots, URL and origin field counts intact. Log: `implementation/repair-B-recorded-run.log`. The error-only repair does not invalidate the prior ingest, recording provenance or cleanup evidence (C8–C11).
- `git diff --check` passes, working tree clean after commits. No temporary scripts or remote resources created.

### Handed to A

- **F1:** CrUX response/stored-schema validation repair requires the plan's schema-change ingest replay (C8) and the real-run verification before merge (C9). The skill reserves required live runs and product fixes needing those reruns for A. B leaves this Fix's code and tests untouched so A can repair and supply the complete acceptance evidence together.

### F3 verification

Started the three exact configured checks on repair head `0ecdfa375`: test_changed, selftest and cheap. Outcomes will be appended below. The old inconsistent/known-red record is not relied on as proof.


- **F3 resolved on the repair head:** exact configured `test_changed` command exits **0**. Log: `implementation/check-test_changed-1791956830617-3595197.log`. This fresh full run replaces reliance on the invalid earlier comparison. No change was made to that historical comparison.
- Exact configured `cheap` command exits **0**. Log: `implementation/check-cheap-1791956528580-3595195.log`.
- First exact `selftest` command exits **1**, 3743 pass / 1 fail: `capture-website.ts --case stop names the default evidence root as the failure holder`, plus its outer checkout guard. Log: `implementation/check-selftest-1791956669828-3595196.log`. Both report new entries from concurrently running test_changed, including `.claude/skills/dev-build-astro/test/emdash-kit/.e2e-evidence/`. B started those checks concurrently and caused this interference. No touched test/helper/product path plausibly causes this checkout-guard failure. First-run comparison record was written to `implementation/compare-selftest-repair-B.yaml` before the sole same-command/same-arguments/whole-folder retry, started only after test_changed exited 0. Original wrapper PIDs were selftest 3595196 and test_changed 3595197; neither was stopped.

- Sole exact `selftest` retry exits **0**, 3744 pass / 0 fail, 24225 assertions. Log: `implementation/check-selftest-1791956939864-265669.log`. Comparison finalized as **inconsistent**, with no base run and no known-red claim. Unit verdicts use `unverified` because the tool schema has no inconsistent unit value; the record's passing whole-command retry is the disposition. Record includes the actual differing concurrency condition, first-run and retry logs, full scope and revision.
- All three required check commands have a green terminal result on `0ecdfa375`. No merge_checks command was run. F2 is repaired, F3 is resolved, and F1 remains handed to A. Prior C8–C11 evidence is reused only for the error-only F2 change; A must refresh the evidence that F1's schema repair invalidates.
- Removed only the untracked `scripts/__pycache__` generated by this pass's backlink tests. No unrelated changes reverted.

Phase result: `akrogon phase page-speed-collect check.fix --slot B --compare implementation/compare-selftest-repair-B.yaml` exited 0 and printed `moved check.fix`. A owns the F1 handoff.

## 2026-10-14 — check.review B after check.fix

Verdict: **ready**.
Prior reviewed base: `2d86010daccf95441474199ccdbba54c49f906b4`.
Prior reviewed head: `c79f9b951c919b01531c6ea4035361c5458d43ae`.
Handed-off base: `adee5774a722a3e95ffc48cd08021b114ba41fa3`.
Reviewed head: `e3a1ff2ea25cd7be3b05943020bc1f7c210adf9a`.

### Refresh and scope

Read the new `implementation/report.md`. Computed `git range-diff 2d86010daccf95441474199ccdbba54c49f906b4..c79f9b951c919b01531c6ea4035361c5458d43ae adee5774a722a3e95ffc48cd08021b114ba41fa3..e3a1ff2ea25cd7be3b05943020bc1f7c210adf9a` myself. All six original commits are unchanged. Four commits are added: B's F2 reproduction/fix rebased as `d491a1f90` / `0e467eedb`, followed by A's F1 reproduction/fix `53b042131` / `e3a1ff2ea`. No changed commits or conflict resolutions appeared. Reviewed those repair commits only; main's new commits are outside this repair review.

### Earlier findings

- **F1 resolved:** the API parser now rejects an empty/missing collection period or a record with no supported metrics. Present metrics retain the existing p75/histogram validation and absent individual metrics remain optional. Stored measured field slots now reject empty metrics, require numeric p75/histogram values, and require firstDate/lastDate objects. The original empty-record collect reproduction now holds and leaves field slots unmeasured and processed false. No output field names, valid recorded values or ingest mapping changed. Existing ingest and live-run recordings remain applicable to this rejection-only repair; no further external run is needed to establish the original defect is fixed.
- **F2 remains resolved:** both API parsers redact the body-derived parse error using the existing helper. Current required-check logs include both passing malformed-response regressions.
- **F3 remains resolved:** all configured checks have current green evidence, without reliance on the invalid historical comparison.

### Verification

Reviewed the actual complete logs named by A's report, all recorded after the final repair commit:

- `implementation/check-test_changed-1791957555918-1192014.log`: required test_changed exit 0 per report; log selects all 141 applicable leaf scripts, reaches terminal completion, has no failing units, and explicitly shows the new empty-record regression plus both F2 regressions passing.
- `implementation/check-selftest-1791957657135-1963392.log`: required selftest exit 0, 3744 pass / 0 fail.
- `implementation/check-cheap-1791957724027-2116065.log`: required cheap exit 0, terminal completion, no failing units, including typechecks and secret-env index verification.

A reports focused tests at the final head: 35 pass / 0 fail / 183 assertions. F1's test-only commit is reported red before the fix (Expected the call to throw). The current full required run independently includes that new case after the final test/helper edits. No planned test was removed, filtered or disabled. No rerun was needed: current required-check evidence is complete and there is no unresolved runtime concern. No merge_checks command was run.

Repair Test-Change trailers:

```text
d491a1f90
Test-Change: integrations/tests/pagespeed.test.ts review-B F2 and brief C5 credential-echo malformed-200 scenario reproduces unredacted PSI and CrUX parse errors

53b042131
Test-Change: integrations/tests/pagespeed.test.ts <review-B finding F1; reproduction of a schema-failing CrUX 200 marked measured>
```

Both cite their actual reviewed sources and add reproductions without changing existing assertions. No AREA.md or documentation page changed in the repair. No merge-rejection replay evidence is required because this check.fix did not follow a red merge. `git diff --check adee5774a..HEAD` passes and the working tree is clean.

No new Fixes, reusable Nits, or operator actions. Ready for merge.

## 2026-10-14 — merge B

Attempt: `5636a37c-232d-4eec-a630-131e149a1c63`.
Applied top: `4e2b2ba4fb4921ba7c20b3352d9bcbd7db448f3b`.
Batch base / refreshed AKROGON_BASE: `0bf709d0182d611ff7a32c2a3883f8c68b8d0f16`.
Batch has no carried members; bounded-lane-ownership was excluded by the command. HEAD matches the prompted top and worktree starts clean. No fetch, rebase or commit performed by B. Computed `git range-diff adee5774a..e3a1ff2ea 0bf709d0182d611ff7a32c2a3883f8c68b8d0f16..HEAD`: all ten leaf commits unchanged.

Configured merge_covers includes test_changed, selftest and cheap, so only configured merge_checks.verify runs. Invoked `akrogon run-check --name verify -- sh -c` with body:

```sh
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile' && akrogon guard own-modules && sh -c 'bun run framework:verify'
```

Started on the applied top. Result to follow. No additional live calls or remote fixtures created.


Merge verification exits **0** on `4e2b2ba4fb4921ba7c20b3352d9bcbd7db448f3b`. Complete log: `implementation/check-verify-1791958762727-3826373.log`. Worktree remains clean. No comparison or retry needed. `akrogon phase page-speed-collect merged --slot B --check --attempt 5636a37c-232d-4eec-a630-131e149a1c63` exits 0 and prints `ok`, accepting the tested top and test-change citations.

Completion-owner inventory: batch has no members; parent page-speed-evidence still has page-speed-ranking open, and seo-crawl-evidence has additional open leaves. Read parent ISSUE.md and EPIC.md. No standalone issue or epic is expected to complete from this leaf alone; any completion lines from the final move will still be handled.

Final merge command exited 0: `moved merged`, `deployed 0bf709d0182d..4e2b2ba4fb49`. No issue complete or epic complete lines were emitted, so no broadcast was required.
