# check.review — slot A

Base: `01b06a57e2` (origin/main, unchanged during the pass). Reviewed head: `46e8cd81a5` (4 commits: 0359b5794f test-first, 78d9392447 test-helper repair, 7c04409f42 U1 product, 46e8cd81a5 U2 docs).

## Verification evidence

- Full diff `git diff 01b06a57e2..HEAD` read file by file: product, tests, fixture, docs.
- Concrete scenario run ($TMPDIR/sc-spotcheck.ts, failing fixture staged as the export, runtime hooks faked): pull result printed `ok: false`, `crawl` object carries `failure_reason` `"no row reached a URL (all 1 rows lack an HTTP status)"`, manifest file carries the same key, manifest keys include `status`/`failure_reason`, and `latest.json` was NOT written. This confirms the shape the audit C2 consumes (`ok`, `crawl.failure_reason`, `crawl.manifestPath`) exists at runtime.
- Criterion green evidence: report.md cites sc-wave1 logs run on the committed head (68/46/41/26 pass, all exit 0); seo-spider suite count reconciles exactly with the red-baseline arithmetic (50 pre-existing + 18 new = 68 — no planned case dropped). Spot-checked the logs exist in implementation/.
- `akrogon verify` receipt `verify leaf 46e8cd81a5: green` (check-setup/check-cheap logs), covering `bun run framework:verify:cheap` which includes `bun run test:integrations`.
- Test counts before/after: the red run on base (8 failures) and the green run on the head (same cases pass) satisfy fail-before/pass-after for the bug-fix half; the behavior is new, and the red-on-base per criterion was deliberate.
- No AREA.md in the diff. No `learnings/LESSONS.md` removal. No test deleted or expectation weakened — the diff contains only added cases plus the helper repair in `writeInternalAllReplacement` (commit 78d9392447, `Test-Change` trailer cites the defect: index re-derived per line, data rows never carry the header name; the corrected input is what the mode always meant — the fixture minus one column).

## Doc-page check

Opened the pages describing the changed behavior: `integrations/seo-spider/README.md` (tree line now "last complete spider crawl pulled or reused, if any" — accurate for both the new gate and the pre-existing `--list` behavior), `integrations/pagespeed/README.md` (line 5 still accurate — it reads the run folder's csv, no parser location claim), `integrations/docs/integration-contract.md` (no `ok`-semantics claim contradicted), `integrations/seo-spider/docs/spider-config.md` and `test-guide.md` (usage examples, no outcome claims), `.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md` (input provenance chart, outcome-agnostic by design), `validation/spider-findings-ingest.md` ("after pull has produced a crawl manifest" — still true, failed runs also produce one). C2 in whole-skill-crawl.md stops on `ok: false` reporting `crawl.failure_reason`/`crawl.manifestPath` and states no rule of its own — matches the design's D8 and the contract test pins the field tokens. No documented behavior changed beyond what the leaf changes.

## Judgment against plan/design/brief

- D1 derivation: missing check explicit via existsSync, zero-byte via fsp.stat before the parse, header-only/whitespace-only land in `has no rows`, no-column and unreached cases exact, `/^\d+$/` + `parseInt >= 100` trims first, manifest always written. Confirmed in code and in the scenario run.
- D2 contract: `status` widened, `failure_reason` absent on complete (test line 260 asserts `toBeUndefined`; JSON.stringify drops undefined keys so serialization holds).
- D3 latest.json gate: `crawl_list === null && manifest.status === 'complete'`; scenario run confirmed absence on failure; decoy-byte tests pin non-movement.
- D4 propagation: both commands derive `ok` and copy `failure_reason` when present.
- D5 parser move: single instance confirmed by ownership scan test; verified verbatim-ness by reading both sides of the diff; only change is the recordless shape.
- D6 runner: unchanged file, subprocess test real.
- Exclusions respected: no first-run sight, no retry/auto-fix, redirect-inventory and project untouched, url_count semantic and countCsvRows untouched.
- Test-Change trailers on both test-touching commits name files and state no expectation changed; product and docs commits touch no test files.

## Findings

No Fixes found.

### Nits

- **N1** — No test asserts `failure_reason` on the pull/resolve RESULT object (`result.crawl.failure_reason`), though C2 consumes that exact field. Deferred because: the field is mechanically copied in the same spread lines the tests' `ok:false` assertions cover, my scenario run shows it present today, and criterion 1's surfaced-result shape is tested through `ok` + manifest. Promoted to a Fix if the result object's `crawl` spread is refactored such that `ok` stays correct while the field drops — a deliberate-break demonstration would then show no test catching it.
- **N2** — A whitespace-only `internal_all.csv` (nonzero bytes) derives `internal_all.csv has no rows` rather than a zero-byte-ish reason. Deferred: unreachable through Screaming Frog's real export shapes (a written export is either empty or starts with the header), the derived outcome is still `failed` with a non-blank reason, and no criterion names whitespace-only content. Promoted only if a real export in that shape is ever recorded.
- **N3** — report.md proof table row 5 originally carried an editing artifact in the log filename; corrected before closeout. Cosmetic, no verification impact. (Recorded for completeness, not reusable.)

## Verdict

`nits`

Both nits are coverage/cosmetic observations with the product behavior verified directly. All six done-criteria plus the C2 surface are green on the reviewed head through the planned commands, and the runner/contract surfaces the audit consumes were exercised concretely.
