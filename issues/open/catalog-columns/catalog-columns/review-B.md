# Review B: catalog-columns

Date: 2026-11-18. Slot B, initial `check.review`.

Base: `1e182f02d26193f653485106a29599e809a1c9fb`.
Reviewed head: `95ec11b6235bb78ae339a851dc2960a75e8330ee`.
Verdict: **ready**. No Fixes, Nits or operator actions.

## Scope and contract review

Read the brief, design, plan, implementation report, readiness record, standing design and lifecycle references before judging the implementation. Reviewed the complete changed-file set against the three criteria. No source edits or commits made during review.

Opened `docs/reference-index.md`, the skills and workflow area entry points, `skill-shape-contract.md`, the shared catalog contract, the creation templates and whole-skill producer, and the updater and spec examples. The documentation change removes the optional catalog columns consistently. Every named producer stops advertising or emitting their fields. No AREA.md changed. Catalog parsing still finds `id` by header name in `scan-skill-shape.ts`; no runtime reader adjustment is needed.

Compared every base catalog with its current table after removing only the named column positions. All 47 tables, including unchanged tables and the template, retain every remaining header, separator, data cell and row order across 528 data rows. This is stronger than the planned ID-set comparison and also covers the combined-column and outputs-only variants. Only Markdown and the named YAML producer changed. Recordings, runtime code, tests, fixtures, runner settings and package configuration did not change.

The additional backlink Output sentence preserves the literal result-type and artifact references required by the existing `assert_skill_registration` integration. Read the check and its red/green evidence: removing the old output cell made the real configured suite fail, and moving those references to the skill Output section restores the same contract without restoring a catalog column or changing an expectation.

## Verification evidence

Read cited logs through `akrogon log` and checked the final runs against `issues/timings.jsonl`.

- C1: `check c1-grep: 0 implementation/check-c1-grep-1795018857839-3335844.log`, empty output. The criterion's exact absence proof passes after the final content change. Reviewer search also found no remaining matches outside JSONL.
- C2: `check c2-idcompare: 0 implementation/check-c2-idcompare-1795018861937-3336860.log`, empty diff. `check c2-scan: 0 implementation/check-c2-scan-1795018862206-3337364.log`, summary `compliant=98 exempt=0 failures=0 shape_findings=0 regressions=0 orphans=0`. Read the planning deliberate-break logs: removing `verify/component-coverage` makes the comparison red, and dropping the ID column produces 19 shape findings.
- C3: reviewed the lesson diff and history. Exactly the named active lesson is removed and its Applied line is appended. The referenced pre-amend commit `638992444c` exists and records the lesson retirement, as explained in the report. Every catalog and producer has lost the duplicated fields, so the retired drift mechanism has no remaining catalog path.
- Additional preservation proof: `check b-catalog-preservation: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/catalog-columns/catalog-columns/implementation/check-b-catalog-preservation-1795018997364-3368640.log`. Read back the log. It confirms all 47 tables and 528 data rows preserve retained content and order.
- Configured checks: implementation's final `akrogon verify` receipt `71891146-bd83-4388-859b-b14d0a8b528b` records the reviewed head, the planned base, isolated setup and the unchanged `bun run framework:verify:cheap` command. Its status is 0. `check cheap: 0 implementation/check-cheap-1795018886401-3337655.log` is also recorded as exit 0 in timings. No configured check remains red or blocked. No rerun of the full suite was needed.
- Backlink repair: `check kits-check: 1 implementation/check-kits-check-1795018839598-3328657.log` names the missing `ToxicLinkRow[]` registration. `check kits-check: 0 implementation/check-kits-check-1795018847018-3329870.log` verifies the repaired registration, and `check crlf-check: 0 implementation/check-crlf-check-1795018854566-3329952.log` reports 23 passing tests. The final configured verification also includes these consumers.

The planned criterion proofs were rerun after the final content change. No new or changed test, helper, fixture or proof expectation requires newer evidence. No proof-command correction changes the tested outcome or scope. The earlier head-red verification was caused by the removed registration strings and is resolved by the final green receipt, not treated as known-red coverage.

## Test-Change trailers

Listed commit bodies in `1e182f02d26193f653485106a29599e809a1c9fb..HEAD`: **no `Test-Change:` trailers**. Compared changed paths with `src/test-files.ts`: no existing file matches its test-file rule, so none is required. No test assertion, fixture, recording, configured runner or planned test was removed, filtered or disabled.

## Grants and disposition

`grants[]` is empty. No paid or covered live operation was launched. The reviewer preservation proof was local and completed normally, with its kept log and matching timing entries. No grant count or cleanup obligation applies. No reusable Nit remains to record as a lesson.

Ready for merge, subject to the command's aggregate initial-review result.
