# Review A: assembly-brief-recorded

Base `7a69026d410270486a2a74c3088196b0b509f1fd`, reviewed head `04c0884212b45ccecfb529ba6a46be2a6dda034e` (three commits: criterion tests red, `Test-Change:` draft repair, product).

## Evidence

- `akrogon verify` green on the reviewed head (`verify leaf 04c0884212…: green`, receipt in report).
- Criterion proofs on head: `check criterion-test-binding: 0` (10 pass, swap-repair flow + fallback + sentinel binding leg) and `check criterion-test-finalize: 0` (20 pass, printed command resolves `briefs/repairs/`). Related suites 424 pass.
- CLI smoke: `assembly-brief.ts /tmp/nonexistent slug` prints the page-brief fallback path, exit 0.

## Against plan and criteria

- D1–D8 land as planned. `generation.brief` records `relative(contentDir, resolve(briefPath))`; callers resolve relative `briefPath` against cwd exactly as `readJson` already did, so no behavior change on relative args. Absolute paths are what production passes; test 1 and the finalize case cover both.
- Criterion 1 proven by the real `assemble-page` flow: post-swap edited body reassembles `ASSEMBLY_OK` through `briefs/repairs/<slug>.json` and reports `ASSEMBLY_FINDING links … no_natural_host` through the page brief (the sentinel-free published body has no `[[BODY_LINK_HOST]]` host). `assertBodyBindings` resolves; the satellite `check` reads no brief per the criterion's own note.
- Criterion 2 proven: record present in evidence and manifest row for both brief shapes, schema acceptance observed through `ASSEMBLY_OK` (assemble validates evidence, manifest page and whole manifest before every write), fieldless evidence returns the page brief.
- `pageUpdate` replay parity: the sentinel-leg test discriminates — a sentinel-bearing body file binds verbatim under the recorded swap brief and flags `hash_mismatch` under the page brief. Shown red at planning (`bound=881c80… recomputed=29faad…`).
- `finalize-network.ts` change is scoped to the EVIDENCE_UNSTAMPED halt; `missingDrafts` uses the same resolved path, consistent.
- `assembly-brief.ts` joins the recorded value under `contentDir`; `minLength: 1` keeps junk out of the resolver's preference. No caller needed a file-exists check (overwrite refusal mode stays reachable by design).
- Sibling-leaf overlap: `lanes/satellite.md` and `body-binding.ts` edits are confined to the R7 lines.
- No `AREA.md` in the diff. Doc surface: `satellite.md` Process 3 and `write-satellite-batch` SKILL's generation-stamp parenthetical updated; behavior they describe changed, docs match. No other doc names `generation`'s field list.

## Findings

None. The reviewer's draft preserving `generation` (the `Test-Change:` correction) matches what real review edits do — the lane edits the draft's fields, not the stamp; the correction carries its source.

Verdict: `ready`.
