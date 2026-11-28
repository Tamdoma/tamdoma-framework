# Review A: offices-from-records

Base: `8cb0f14ee1` (rebased base). Reviewed head: `5814ef03b7134e09d49726c380443f5cc6fdf61a` (7 commits over base).

## Verification evidence

- `akrogon verify` on `5814ef03b`: **green** (`verify leaf 5814ef03b7134e09d49726c380443f5cc6fdf61a: green`).
- Criterion proofs on head (from `implementation/report.md`, kept logs): C1 emit 4/4, C2 audit 8/8, C3 check-31 3/3, C4 emdash 42/42, typecheck clean.
- Planned reds at synthesis were shown (logs `check-emit-site-chrome-1795496061984`, `check-footer-offices-check-1795496139285`) and are green on head; C4's adapters/build-seed edits were green by construction (wholesale pass-through) with `Test-Change:` trailers citing brief DC4 on every changed test file — trailer extraction verified (`%(trailers:key=Test-Change)` yields all five cited paths).
- Proof commands run exactly as `plan.md` names them; the single proof-form deviation (external bun test asserting the `--- Check 31` block instead of a `--self-test-*` flag) was corrected in plan.md at synthesis before the move and is a smaller real boundary (gate stdout of the shipped CLI), consistent with the raster-gate runCli convention.
- `akrogon verify` caught the unwired new test files once; repair added `test:sb-footer-offices` to `framework:verify:rest-d`, rerun green.
- `AREA.md` surfaces: `.claude/skills/AREA.md` catalogs select libraries, not all; `business-records/` is one foldered index among many unlisted siblings — no doc changed behavior. No dead pointers introduced.
- Report requirements: no refresh-induced conflict edits beyond the rebase; join-mode path correction recorded in `plan.md` Implementation notes with source (the doc's own output contract).

## Fix

None found.

## Nits

- **N1 — `officeName` unparseable-address fallback**: when the recorded `Address` exists but comma-splits to one non-empty segment after the zip strip (e.g. `3224 Lower Mountain Rd Sanborn` with no comma before the state), `officeName` returns the whole address as the office `name` instead of falling back to `Town`. Source: only reachable via malformed record content (records are `<city>, <ST> <zip>` in every fixture and the Buffalo reference); consequence is a cosmetic footer label. Promoted to Fix if a real record lands with a comma-less multi-token address.
- **N2 — violation `file` field is cosmetic**: `footer-offices-check.js` sets `files[].file` to the first HTML page checked regardless of which pages were scanned; wiring prints only `office`+`detail`, so `file` is unused metadata. Source: code read; no behavioral consequence today.
- **N3 — skip message conflates two causes**: Check 31 prints one `[SKIP]` line covering both `distRoot === null` and "no business lane resolved." Both are counted skips by convention (21/29 do the same), and the test only needs `[SKIP]` in-block; richer wording would aid debugging. Not a Fix.
- **N4 — `patchSiteChrome` sets `contact.phone`/`contact.address` to `undefined` when `offices[0]` lacks them**: JSON.stringify drops undefined keys, so output is correct; a hypothetical consumer reading the JS object (not the JSON) sees keys present. Reachable only inside the process; harmless. Not a Fix.

## Traced, not flagged

- `emit-site-chrome.ts` imports `businessDir` from `hooks/infrastructure/paths` (cross-tree). Precedent exists (`admin-satellite-approve` imports `specPath`); `TAMDOMA_TEST_SPEC_ROOT` is honored transitively. Deliberate in plan D5-adjacent default.
- `records.ts` `gbp?.phone` now typed `string | null`; `null` flows into row `value` exactly as before (old yaml produced the same runtime) — behavior-preserving.
- Check 31 reads `facts/gbp-profiles.yaml` never — correct per brief (address comes from `info.md`).
- `gbpOffices` join key = folder `name`, matching `admin-add-business-records` SKILL.md:84 contract (`name` is the office folder under `locations/`).
- `mobile.strategy`, component-map edits, component-side `offices[]` rendering — all sibling-leaf/per-build surfaces per plan D8; correctly absent.
- `footer.contact` deleted unconditionally in `patchSiteChrome` — idempotent migration safety per D4.
- No model-choice criteria in this leaf (all mechanical); no model-choice readings owed beyond the recorded join-mode correction.

## Verdict

`nits` — requesting `merge`.
