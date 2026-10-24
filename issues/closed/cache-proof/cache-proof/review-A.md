---
review: cache-proof
seat: A
base: 78dfe8cc1
head: f1b7b7d54
verdict: fix
---

# cache-proof review A

Reviewed diff `78dfe8cc1..f1b7b7d54` (5 files, +1971): `test/live/cache-proof-live.ts`, `cache-proof-report.ts`, `cache-proof-live.test.ts`, `test/live/README.md`, `package.json`. Verification evidence: `verify leaf 07fd2ab0f: green` (check-cheap-1792400015907-3691509.log; head f1b7b7d54 adds only empty trailer commits, same tree); `check test-cache-proof-live: 0` 12/12; `check migrate-typecheck: 0`; two live run logs `check-cache-proof-live: 1` (…-3505029, …-3585664). Deliverable at `implementation/cache-proof-report.{json,md}`, raw runs preserved as `report-run{1,2}-raw.*`.

Two runs happened because the first live pass surfaced script defects (nonexistent `/spring-sale/v/base` family, family-label inconsistency, UPDATING misclassified); the grant's one permitted rerun then re-proved, and run-2's raw reads were recomputed offline with the corrected logic — acceptable in principle: the recompute note is honest, raw reads are verbatim. The findings below are what remains defective.

## Fix 1 — Verdicts under-declare the menu dependency set; most "pass" verdicts are wrong

`cache-proof-live.ts` pushes `affected: ["/", "/locations/north-town"]` for the `menu` row and `affected: ["/locations/north-town", "/"]` for `slug_change`, and `computeVerdicts` (cache-proof-report.ts) fails only families named in `affected`. Consequence in the artifact today: every CMS route renders the primary menu (`pattern-emdash-entry-route.astro` emits the menu cacheHint; both live runs proved menu edits purge route HTML yet serve the stale menu — `/` went MISS then HIT with the old label for 2 min), so the menu-label and stale-href staleness applies to every CMS route family, not just the two measured. The published table therefore marks `/about`, `/locations/south-town`, `/spring-sale`, `/spring-sale/v/alt`, `/blog/*` as `pass` while their menu dependency was proven stale — criterion 4 requires "a lifetime verdict over its **whole** dependency set". The consumer is the Taken rule "raise maxAge only for routes whose whole dependency set passes"; the current table over-promises. Realistic source: the next leaf's reader takes the verdict table at face value (that is the leaf's stated purpose).

Repair: declare the whole warmed CMS-page set `affected` on the `menu` and `slug_change` rows (or propagate menu-dependency failure inside `computeVerdicts` — it knows the dependency shape), then recompute `cache-proof-report.{json,md}` from run-2's raw reads the same way this pass already did. No new live run needed; the data exists.

## Fix 2 — `unaffected_age_rising: true` is fabricated on create/publish rows and the unaffected read is absent

`cache-proof-live.ts` pushes `unaffected_hit` computed from a read taken **before** the publish POST and hardcodes `unaffected_age_rising: true` for `create` and `publish`; neither row's `reads` contains the `/about` read it claims. Consequence today: the artifact asserts an unaffected-check measurement that never happened — criterion 1's "stays HIT with rising age" is unverified on those two rows and the rows are not auditable (no read recorded). Realistic source: any consumer recomputing criterion 1 from row data, or a reviewer checking the unaffected read.

Repair: take the unaffected check after the edit like every other row, record both reads in `reads`, and mark the two run-2 rows honestly in the recomputed artifact (`unaffected_hit` basis noted, `unaffected_age_rising: null` since nothing was measured) rather than `true`.

## Operator action (gates criterion 3, verdict stays fix)

- `op-expired-statuses`: grant `cache-proof` one more live pass (bounds today: "at most one rerun after a failure", already consumed). Reason: criterion 3's P4 mix requires the `cf-cache-status` for the **expired** phase per family; both runs recorded those reads in memory only — `report.measurements` was not persisted by the report writer until after run 2 (`07fd2ab0f` now persists it). The final artifact carries 11 reconstructed expired entries, all `status: null` (verified: `implementation/cache-proof-report.json` — 11 reconstructed, 0 with status). Raw logs do not contain per-read statuses. What exists: `/about` expired→UPDATING and `/cp-redirect` expired→UPDATING (P2/row reads); every other family's expired status is unrecorded. No script change is needed for this evidence; only the authorization to spend a third throwaway launch under the same cleanup contract.

## Nits

- `PROBE_INDEX` is a constant (`cache-proof-live.ts:63`); bumping for a rerun means editing the source, and run 2 reused `-1` (harmless, resources already gone). Report.md mischaracterized it as an env that was not propagated.
- `assembleReport` is exported but never used by the live script, and the artifact field is `measurements` where `Report.status_mix` is the typed name.
- `warmPath` labels the first `/` read `phase: "cold"` though launch liveness already warmed it (status recorded honestly as HIT).
- `menu`/`settings`/`slug_change` `warmCms`/`warm` locals are collected then partly unused.
- `discoverVariantPaths` parses `variants.ts` with a regex; fine for the fixture, fragile for general use.

## Test-Change trailers in `78dfe8cc1..HEAD`

- `916253c` — `Test-Change: .../cache-proof-live.test.ts updated c1 expectations for the gap-vs-required split` — cites a real artifact change; judged consistent.
- `76d55c8` — trailers for new files `cache-proof-live.ts`, `cache-proof-report.ts`; `f1b7b7d` — `README.md`. New-file citations, acceptable.

## Evidence trail

- Live behavior claims cross-checked against `report-run2-raw.json` P1 row reads (menu HIT-with-old-label sequence at ages 0–121 s; redirect_delete 301 HIT chain to age 304 then 404 BYPASS; scheduled south-town age 97 repopulation noted, recorded as `rising: false` correctly).
- `check.cache-proof-live` run-2 log shows every cleanup step `done` with absence reads — criterion 5 clean.
