# Review A — native-ads-tags

Base: `32ad6d738d1976b565cc844834891b8f0154c6d0` (origin/main, merge-base)
Reviewed head: `dfa04f147b03195432af858c38bf1ce1856e6cb2`

## Verification evidence

- Lane green receipt: `akrogon verify` on `dfa04f147b` — `check-setup-1796075126830-4191751.log`, `check-cheap-1796075151907-4191751.log`, `verify leaf dfa04f147b...: green`.
- Live proof logs under `implementation/`: `check-live-apply-first-1796074828730-4166767.log` (published version 2, readback matched), `check-live-apply-nochange-1796074863433-4168901.log` (readback-only), `check-live-apply-relabel-1796075017046-4169438.log` (published version 3, readback matched), `check-live-assert-v1-1796074840658-4168552.log` and `check-live-assert-relabel-1796075028495-4173999.log` (zero failures), `check-live-cleanup-1796075044096-4175679.log` (container GET 404, list clean, property deleteTime set, absent from accountSummaries).
- I read every diff file whole, the plan, brief, design, report and grant. No AREA.md in the diff. No red check encountered, so no retry or known-red judgment was needed.

## What I confirmed

- Criterion 1/2 live outcomes match the locked outcomes exactly: first run `built` version 2 with `readback.matched: true`; no-change run `readback-only`; relabel run `built` version 3; the assert logs show exactly one signed `dest_aw` for `AW-000000000` with no unsigned copy, one signed `gclidw`, one signed `awct` per label with `conversionId 000000000`, zero tags with the old label after the relabel.
- Criterion 5's foreign-halt tests assert zero non-GET calls on every negative case, the constant-resolution case for conversionId halts, and the positive control (paused, other AW ID, other label, other conversion ID, nonconstant reference, foreign linker) passes.
- Criterion 6's count fixture asserts 0/1/2 lines and the unchanged measurement-ID count.
- The emission step (generate-desired-state Step 3), the gated CSP step (security-hints Step 5) and the routing documents read faithfully against the locked design: trigger copy verbatim from the event's gaawe, digits-only conversionId, `ADS_EVENT_MISSING` naming the event and remedy, per-directive origin lists matching D9 exactly with no hosts outside the gated step.
- `adsImportMismatches` is one function applied for every record method, so the `ga4_import`/`none` arm exists in the code — but see Fix 1.
- Model-choice readings (criteria 3/7/8 prose halves, D10): the documents guide a future agent accurately; I hold no objection beyond the findings below.
- `native_tags`-only behavior never leaks into `ga4_import`/`none` paths: the foreign check is method-gated, `awConfigId` is null for non-native runs, the output union is disjoint.

## Findings

### Fix 1 — criterion 4's `ga4_import`/`none` arm has no test that would catch its failure

Realistic source: a real operator or agent rebuild of `gtm-container-import.json` through the documented steps on a project whose record is `ga4_import` or `none` (for example after a method switch from `native_tags`, or a hand-edited desired state) that leaves a `dest_aw`/`awct`/`gclidw` tag in the file. Consequence today: if the non-native branch of `adsImportMismatches` broke — returned no mismatch for foreign Ads tags — no test in the diff or the suite would fail; the apply would publish Ads conversion tags for a project whose record says GA4-import or no Ads at all, silently double-counting or misreporting conversions. Criterion 4 covers both arms verbatim: "for both `native_tags` and `ga4_import`/`none` records", and every existing Q4 test runs `NATIVE_RECORD` only; no test constructs a non-native record with Ads tags present. The plan's implementation note records this as a gap "proven only through `adsImportMismatches` being one function" — an argument grounded in code structure, not a test that would catch the failure, so it does not exempt the criterion. Fits the check-issue repair split exactly: a criterion proof missing only a case the existing runner and helpers (`nativeMutated`-style injections plus a non-native record) can run.

### Fix 2 — foreign `awct` conversion labels are not constant-resolved, so a constant-held label escapes the duplicate halt

Realistic source: a real client-built GTM conversion tag whose `conversionLabel` is a `{{constant}}` variable reference (the same indirection the leaf itself proves clients use for IDs, in the constant-resolution test). Consequence today: `foreignAdsDuplicates` (`apply-gtm-api.ts` ~line 372) resolves constants for `conversionId` but compares `conversionLabel` verbatim, so a foreign unpaused awct counting the record's conversion with its label held in a constant variable does not halt; the apply then creates the skill's own awct for the same conversion and label, and conversions double-count — the exact harm the locked Q5 rule and criterion 5 guard against. The locked line reads "the same conversion ID and label (constants resolved…)"; the resolution is implemented for the ID half only. No positive test covers a constant-held label (the positive control covers only a constant-held ID with a nonconstant variable, and the negative control covers verbatim labels), so the behavior is both wrong and unobserved. Repair is small: resolve the label through `rules.resolveConstant` before comparison, with one negative and one positive case.

## Nits

- `plan.md`'s criterion-1 text says "rerun publishes version 2 over 1" where the brief locks "readback-only"; implement followed the brief correctly, so the error never reached behavior — recorded here only because the plan text misleads a future reader.
- The hoisted foreign-duplicate check reads the newest version rather than the workspace listing inside `build` (the plan's letter); this is a correct strengthening for the zero-write assertion and I do not object.
- `adsImportMismatches` also flags an awct whose label matches no recorded label (beyond the brief's enumeration); consistent with the rule's intent, untested but harmless — no consequence today.

## Verdict

fix
