# Review A: pagespeed-rank-preflight

Base `3bd424ed8a7662eb01732b36fde6cd5648835e9c`; reviewed head `2f4fbf6ad5e01dced80e32211eebd251eae288a0` (test commit `3b2d29761` + product commit). Serial-solo implement.

## Verified

- D1: `rankPagespeed(runDir)` exported with the whole ranking body; `main()` keeps usage error and runs only under `if (import.meta.main)`. CLI unchanged — `check c5-cli: 0`, 19 tests.
- D2: preflight ranks `<dirname(manifestPath)>/pagespeed.json` after tier validation, before the `tier !== "full"` early return; any throw routes to `failUsage("pagespeed.json: …")` → exit 2 naming the file. Placement is the only correct one: before the early return covers core/extended; before the completeness loop covers full.
- D3: C3 rank sentence removed; collect command and slot-count report intact.
- D4: false doc-contract assertion rewritten to assert `rank-pagespeed.ts` absent from the crawl doc — cited source is design D3; `Test-Change` trailer present on `3b2d29761`.
- All six done-criteria green on the reviewed head (`check c1-tiers: 0`, `c2-stale: 0`, `c3-absent: 0`, `c4-malformed: 0`, `c5-cli: 0`, `c6-crawl-doc: 0`); intended reds recorded at base for 1, 2, 4, 6.
- `akrogon verify` on head: `verify cheap: 0`, leaf green (`check-cheap-1792744068865-3678440.log`).

## Docs check

- `spider-findings-ingest.md` Run Artifacts row still says `pagespeed-ranked.json` is written by `rank-pagespeed.ts` after `pagespeed collect`. True today: the script writes it, invoked by the preflight step 2 runs. Step 2's "Exit 2 is a usage or IO error" already covers the new malformed-file exit. No edit needed.
- `spider-findings-triage.md` rows name `rank-pagespeed.ts` + `cwv-thresholds.yaml` as band source. Still true.
- `whole-skill-crawl.md` updated. No other authoring surface names the removed step (grep clean outside recorded fixtures, which are preserved model output per design).
- No `AREA.md` in the diff.

## Findings

None. Behavior matches plan; no criterion unproven; no stale doc claims found.

## Verdict

ready
