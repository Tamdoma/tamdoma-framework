# Review A — office-pages-list (check.review, initial)

Base: `b401e29b9cf2047d08a72f58592f724d86ac102c` (origin/main at review time; the branch was rebased onto it during implement)
Reviewed head: `235dd7423040a510499c3205494573ec2956b663`

## Evidence read

- Diff `origin/main...HEAD` whole: 8 files, 253+/16-. Product code read line by line: `keyword-research.ts` (shapes, `planOfficePages`, `buildPhrases` filter), `plan-keywords.ts` (validation order, write order), `competition-reads.ts` (`paged` filter before both cap slices). Test diff read whole.
- Live surfaces traced: `pinHeadTerms` spreads `overrides` (office_pages survives head-term runs); `localPlan` reads GBP profiles before any write; `readGbpProfiles` throws only on a missing file, which `localPlan` already guarantees present; `placed`/`PAGE_UNPLACED` supersets are harmless because `phrases.pages` is the writer-consistent set; hubs/geo/`main_keywords`/landings untouched in the diff; national `offering/` pages always pass the `paged` filter so the area kind is unaffected.
- Verification: `check final-opl-c{1,3,4,5,6,7}: 0`, `check final-c2-omk-c3: 0`, `check final-omk-c4: 0` (logs under `implementation/`), `check cheap: 0`, `akrogon verify` green on the reviewed head, receipt in `implementation/check-cheap-1795631573774-3268379.log` and `check-setup-1795631545459-3268379.log`.
- Doc behavior pages opened (the changed behavior's own pages): `group-terms.md` keep rule present and internally consistent with renumbered steps; `local-offerings.md` example and exit-1 paragraph carry the refusals; `SKILL.md` Run Rules names `office_pages`; `local-pages.md` keys routes on `phrases.yaml` keys and states the `geo_service`/`city_service` dependency. Plan's D11 census re-run by grep: no surviving text outside the four files describes the per-office page set falsely. No `AREA.md` in the diff. No paid sessions anywhere in the evidence; the plan names none, consistent.
- Planned tests run through the commands plan.md names: yes — verification table commands match the recorded `run-check` labels and pass on the reviewed head. Red-first evidence (`opl-all-red-final`) predates the product code, and the deliberate-violation logs (`opl-c4-caporder-red`, `opl-c7-nowrite-break-red`) cover the vacuous-green conditions. No change since planning skips, filters or disables a planned test (the test file is byte-identical to the red-first commit except for the rebase, which replayed it unchanged onto the new base).

## Fixes

### F1 — `implementation/report.md` missing entirely

- Source: the implement pass itself (process defect, no product input needed).
- Consequence today: B's mandated checks cannot be performed — the report is the record that must link each done-criterion to its proof, fold worker returns in, record the implement-time refresh (the branch was rebased from `519043f186` onto `b401e29b9c`; prior/new base and head are recorded nowhere), and carry any paid-budget records. The implement skill states `akrogon verify` runs and the report is written before handoff; the verify receipt exists but the report does not. If a future `check.fix` pass refreshes the branch, the re-check rule reads prior reviewed base/head from this file and there is nothing to read — the re-check scope is unrecoverable from artifacts.
- Hits: implement-issue's report requirement ("write `<leaf>/implementation/report.md` … folding worker returns into it, before handoff"); check-issue's verification-input rule ("a report gap blocks only when material to correctness or verification" — this one is).
- Repair shape: write the report from the existing worker returns and kept logs; no product or test change, no fresh runs needed (all proofs are already green on the reviewed head).

## Nits

### N1 — `office_pages` on a national walk errors misleadingly

`plan-keywords.ts` accepts `--route national`; if an operator writes `office_pages` there, `planOfficePages` calls `readGbpProfiles` and the run dies with `MISSING_BUSINESS_DATA: gbp-profiles.yaml` — an error naming the wrong cause for a key that is meaningless on national. Reproduction: hand-written national business without GBP facts plus the key. Deferred because no realistic source: the national subroutine (`national-offerings.md` or equivalent) never documents `office_pages`, the design locked the refusal scope to one-city local walks, no wrong output is ever written (exit 1 either way), and the national route's own docs do not invite the key. Promotion evidence: a real operator walk or doc page that presents `office_pages` on a national route.

### N2 — Duplicate `service` entries inside one office's `services` list would double-count reads, unchanged from base

The `paged` filter preserves duplicates exactly as the base slice did (`filter` never dedupes). If `office.services` held a service twice it would be sliced twice — but that invariant is upstream (`buildPhrases` derives `services` from grouped terms) and the base code had the same property, so nothing in this leaf regresses. No realistic source of duplicates exists today. Not pursued further.

## Verdict

**fix** — one Fix (F1, report artifact), no product-code findings. The product diff faithfully implements every locked design decision and plan decision D1–D12 I checked; all seven mechanical criterion proofs pass on the reviewed head and criterion 8's four texts carry the required statements.
