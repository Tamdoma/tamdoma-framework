# Review — page-speed-collect, slot A, check.review

- Base: `06e198e11` (planned-tests red commit + trailer commit)
- Reviewed head: `c79f9b951` (`06e198e11..HEAD`: be7bb0a77 feat, 5f41a7cec docs, 18b60938e fixture, c79f9b951 trailers)
- Verdict: **nits**

## Evidence checked

- Code: `integrations/pagespeed/{index,shared,config.yaml,README,commands/{collect,doctor}}` read line-by-line; `ctx.apiKey`/`apiKeyEnv`/`missingCredentialEnv` confirmed against `_internal/types.ts:39-42`.
- Eligibility rule traced live: `listEligibleUrls` (BOM + RFC-4180 + `text/html` + `Status Code` 200) produced exactly 27 URLs on the real run; live `pagespeed.json` confirms `processed:true`, `full_lab_coverage:true`, 54 measured / 56 `no_data`, no `pending`.
- Holds: `holdReasonFor` (details[].reason→status), `HoldError` on schema-fail 200 and missing key, `checkIdenticalFailure` on identical all-slot `api_error`; `page_error`/`no_data` never hold. Matches design slot/status table.
- Resume: atomic temp+rename after every slot; merge adds `pending` for unseen URLs only; `RETRIED_STATUSES` = {pending, quota_exhausted, api_error} gate re-attempts.
- Redaction: `redact` strips `key=` param + key value; applied to stored `reason`/`request_url`/`run_warnings` and warn logs; grep for the live key over `integrations/pagespeed` + fixtures = 0 hits.
- Docs: ingest Run Artifacts row + conditional-list edit, triage wording, C3 step — all satisfy asserted test strings and criterion 6/7.
- Test-Change trailers: all 12 test-directory paths in-range cited (fixture commit + trailer commit); test files unchanged since plan-phase citations.
- Checks: `selftest` 3744/0 green (`check-selftest-1791950858009-2848846.log`); `cheap` green (`check-cheap-1791954876908-3033499.log`); `test_changed` red only on `site-nav e2e` flake — green standalone retry (`check-tc-retry-rs3-1791955856793-456604.log`, 82.6 s), known-red comparison accepted at gate.
- Live surface verified, not just code: remote run folder + instance `18ae0379-…` dropped with `Test-Path` False; crawl lock released.
- No AREA.md files in the reviewed diff; no `.env` read or written; `repoRoot()`/`getSeoSiteArtifactRoot` pointers resolve (live run used them).
- `merge_checks` unchanged; no changed script is a merge-check runner.
- Deviation noted in plan (R1): `doctor` command required by `_internal/config.ts` when `commands` declared — implemented env-presence only, no live call. Acceptable.

## Findings

### Nits

- **N1 — `implementation/report.md` absent.** The implement pass wrote `implementation/summary.md` + `implementation/evidence/done-evidence.md` instead of the named `implementation/report.md` the skill contract references (also referenced by the re-check/merge replay-evidence rule). Consequence today: none material — all content exists under the other names. Promotion: becomes a Fix if a later `check.fix` pass cannot record the merge-replay evidence under the contract path.
- **N2 — PSI slots run sequentially.** Plan D9 binds "at most 4 in flight"; sequential is within the bound but ~14 min for 27 URLs. Consequence today: slow collect, no wrongness. Promotion: if collect latency becomes a workflow constraint, a bounded 4-worker pool is the fix.
- **N3 — `parseCruxMeasured` skips a present-but-malformed metric instead of failing.** A `measured` field slot may carry a partial `metrics` map. Consequence today: none — real CrUX bodies carry all three metrics when present; partial bodies are untested and unobserved. Promotion: if a real CrUX response ships a malformed metric, that becomes a schema-fail hold worth tightening.
- **N4 — `checkIdenticalFailure` requires `attempted > 0`, so a sole quota-marked run cannot hold on identical failure.** With `quota` tripped before the only attempt, `stats.attempted` stays 0 and no identical-failure hold fires — correct, since `quota_exhausted` is a resumed state, not an identical API failure. Recorded for completeness; no defect.

### Fixes

None.

## Verification summary

Every done-criterion has green evidence (targeted tests at `be7bb0a77`, selftest + cheap green at `c79f9b951`, live collect artifact, ingest replay findings). The single non-green check unit is a confirmed repo-known red (`site-nav e2e` load flake), dispositioned via accepted comparison record.
