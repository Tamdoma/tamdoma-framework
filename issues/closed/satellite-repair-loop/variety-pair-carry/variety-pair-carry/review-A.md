# Review A: variety-pair-carry

- Base: `66983326ba` (origin/main at the implement refresh)
- Reviewed head: `3e34fefc1eb0b23331e22246644756c702f109cc`
- Verdict: **nits**

## Verification evidence read

- implementation/check-c-criteria-1795901646138-347598.log — the seven proof cases PASS on the reviewed head.
- implementation/check-c-full-fixtures-1795901712253-351074.log — full runner exit 0, 298 PASS / 0 FAIL.
- implementation/check-c-unit-gates-1795901719644-384562.log — 148 tests across the six collateral suites pass.
- implementation/check-c-fixture-network-1795901744837-385447.log, check-c-schema-gate-1795901745015-393340.log, check-c-hooks-verify-1795901857294-395303.log — all exit 0.
- implementation/check-setup-1795901869129-520753.log, check-cheap-1795901894410-520753.log — `akrogon verify` green receipt on the committed head.
- implementation/report.md runs the commands plan.md names on the rebased head; no proof predates the rebase. No planned test is skipped or filtered.

## What was reviewed

Full diff `66983326ba..3e34fefc1e` (17 files, +830/−62): records library (carry read/write, design keys, lattice single-sourcing, merge), schema 1.2.0, prep carry computation and unit shape, the three docs, the seven proof cases and the collateral version updates. Traced end to end: prep capture → `buildVarietyCarry` → carry file → batch contract (`carry_path` repo-rooted, matching `spec_path` convention) → worker instruction → `writeVarietyFindings` merge → `varietyCoverageComplete` → `mergeVarietyFindings` → envelope. Confirmed prep's `kindsBySite` and verify's `sitemapKinds` derive from the same `readSitemap` rows with the same `not_found` handling, so the carry lattice and the coverage lattice cannot drift apart. Confirmed the lattice refactor preserves `varietyCoverageComplete`'s exact-matrix/no-duplicates semantics. Confirmed `parseVarietyFindings` treats `design_keys` as optional (worker input never carries them) while `writeJsonAtomic` validates the written file against the JSON schema that requires them — writer always emits the field.

## Criteria judgment

1. Criterion 1: proven end-to-end — photo-swap round carries the full lattice, stray verdict replaced, capture hashes stamped fresh against round-two manifests, keys recorded, envelope passes. The merge direction (`carriedByPosition` before `writtenByPosition`) is correct.
2. Criterion 2: proven — one case per key leg mutating site-2, exactly the touching pairs judged. Renderer-version mutation correctly changes only the build record bytes.
3. Criterion 3: pairs touching unpackaged sites proven judged every round; homepage half exercised end-to-end (see N1).
4. Criterion 4: three no-keys variants proven — absent findings, keyless findings, pre-leaf 1.1.0 file — each judging the full lattice.
5. Criterion 5: `rendered-satellite-variety.md` steps 1/3/5 state judge-only-listed, never rewrite carried, homepage always yours. Read and correct. The `carry_path` optional-input description matches the resume-backfill behavior.

## Docs check

Changed-behavior docs opened: `rendered-review-prep.md` (step 3/5 text matches implementation — carry written right after the spec, resume writes only when missing, inventory gains the file), `rendered-review-verify.md` (merge/stamp/record text matches), `test-rendered-satellite-batch/SKILL.md` unchanged — its declared `review: [path, spec_path, carry_path]` already covers the new key. No `AREA.md` files in the diff; no doc claim found false against the implementation.

## Findings

No Fixes.

### Nits

- **N1** — criterion 3's homepage half is exercised end-to-end but with inputs indistinguishable across rounds: the round-two `homepage_photos` the worker writes is textually identical to round one's, so a hypothetical future regression substituting the prior round's homepage block into the merged file would pass the suite undetected. Deferred because the carry mechanism structurally cannot carry `homepage_photos` today (no path in prep, merge or schema touches it, and the writer copies the worker input verbatim), so there is no defect with a consequence today; the distinguishing-input strengthening is one line in the C1 case. Promotion evidence: any change introducing a homepage-aware carry path.
- **N2** — the photo-layout key hashes photos.json entries in file order, so a pure reordering of entries with unchanged content re-judges every pair of the site. Conservative-direction only (re-judgment cost, never stale carry), matching the leaf's own key-change cases; production reordering flows are not evidenced. Promotion evidence: a real repair flow that reorders entries without changing placements.
- **N3** — the implementation was written during the plan.synthesis pass, before the plan existed, and the red evidence was produced by stash/restoration rather than the planned test-first order; the commits were rewritten once for trailer compliance. Deferred because it is process history, not a property of the diff, and the final evidence chain (red on pre-product, green post, all reruns fresh on the rebased head) is complete. Recorded for the operator, not repairable.

## Notes for B

- The lenient read of unparseable prior findings (all-judge) mirrors the photo carry's posture; the pre-leaf 1.1.0 leg proves it.
- `buildVarietyCarry` and the other new exports are consumed only by prep internally; the export surface is broader than current use but each export is single-sourced per plan D7.
- Trapped-race note: `writeVarietyFindings` reads the carry file fresh at write time; a same-round resume cannot produce a mismatched carry because a fresh prep always rewrites it, and a resumed round keeps exactly the carry the round started with.
