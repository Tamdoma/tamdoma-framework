# Review A — unit-complete-by-own-content

Base: `af547cd217b2434401e6f971076ea2a5c3ac2e14` · Reviewed head: `83772b5ee4`
(10 commits, 19 files, +599/-70; code: `page-evidence.ts` new, `unit-outcomes.ts` +26, `finalize-network.ts` ±38, `verify-network.ts` ±49, `finding-records.ts` 1 line; rest tests/fixtures.)

## Evidence

- `verify leaf 83772b5ee4: green` — `implementation/check-cheap-1795482074439-2497757.log`, full suite incl. fixture-network determinism (353 files, 0 mismatches).
- Kept greens in `implementation/`: `impl-t1-green2` (27/27), `impl-t2-green` (19/19), `impl-t3-green` (192/192), `impl-prep-briefs2` (62/62), `impl-expected-work2` (7/7), both typechecks, `impl-cheap` 0.
- Reds at planning recorded and now flipped: `check-t1-unit-outcomes-red`, `check-t2-finalize-red`, `check-t3-verify-red`.
- Baseline delta read: `unit-outcomes.json` gains only `evidence_path` keys under `artifact_revision` — matches D6.
- AREA.md: none touched in diff.
- Doc read for changed behavior: `subroutines/phases/finalize.md` — finding F1 below.

## Plan conformance

D1–D6 land as written: shared check with the six ordered reasons; `evidence_path` hashed into `artifact_revision` for satellite page units only; `domainCheck` gains the optional 4th arg after the exists/empty gate; verify maps reasons to `add()` calls and nulls `evidence` on failure; finalize halts on `reasons.length > 0` across the same three recovery groups with reason suffixes; `generation_missing` remedy matches the design §9 string. Test-lock trailers cited per changed test file.

## Findings

### Fix

**F1 — `finalize.md` documents the old halt condition.** `.claude/skills/write-satellite-content/subroutines/phases/finalize.md:32` claims `A keep-set page whose evidence file has no generation stamp halts the run as EVIDENCE_UNSTAMPED`. Realistic source: a finalize run on a network holding stamped-but-stale or schema-invalid evidence — the exact case T2 exercises — now halts identically. Consequence today: the recovery doc names `no generation stamp` as the sole trigger, so a worker/agent reading it misdiagnoses a hash-mismatch halt, although the printed line carries the reasons. Gap: documented contract of `EVIDENCE_UNSTAMPED` no longer covers its condition; should say the halt fires when the page's evidence fails its check against the page. Repair: one-line sentence correction; recovery text below is unchanged and still accurate.

### Nits (non-blocking)

- **N1** — `verify-network.ts` `case 'page_unreadable'` is unreachable: `checkPage` returns early at L608/L615 when the page is unreadable, so `bodyHash` is always a string here. Kept for completeness per the brief's mapping table.
- **N2** — `unitSlug(manifestUnit) as string` in `unit-outcomes.ts` can be `null` at runtime only if `evidence_path` ends mid-marker without `.json`; `isSatellitePageUnit` doesn't assert the `.json` suffix. Real manifests always carry `.json`; outcome degrades to a spurious `slug_mismatch`/unresolved rather than a lie — conservative.
- **N3** — Eager schema compile in `page-evidence.ts` means every `unit-outcomes.ts` consumer (e.g. `batch-lane sync`) now prints AJV `unknown format "date"/"uri" ignored` warnings at module load. Same warning family other callers already emit; no consumer parses stderr as data, so noise only.

## Verdict

`fix` — F1 is a one-line doc correction, repairable by B.
