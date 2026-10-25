# Review A: homepage-chain-recording

Base: `89cec7291` (AKROGON_BASE) — reviewed head: `f9c4edc51` (70 commits, 603 files).
Green receipt present for the head tree (`verify leaf 55cb64ee: green`; HEAD's two commits are empty, same tree). Spine proof at `check spine-g20-r7: 0`; recorder tests `check record-cmd-g20-layout2: 0`; typecheck `check typecheck-g20c: 0`. Paid run G20 log `implementation/check-paid-run-g20-1792853079064-3066724.log`, spend.json cumulative 6.640346, both manifests carry acceptance.

## Scope judged

Command (`record-homepage-chain.ts`, 1323 lines), `lib/homepage-lookalike.ts`, the two check CLIs, spine executors + step rows + `runPhases`/`mainRelSet`, seed + planted + recordings trees, `chain-negative.ts`, `phase-lib.ts` isolation fix, `dilutor-liveness-stub.ts` re-wrap, and the repair-scope product edits (design-prep handoff mode/spec_path, renderer pin threading, `homepageDesignFamilies` shared rule, page-measure surface change, contrast judging moved to rendered page, run-fixtures case updates). All consistent with plan D1–D14 and the G-series fixes documented in `implementation/report.md`/`notes.md`.

## Findings

- **F1 — report.md drops the two unproven statements criterion 5 / plan D14 require.** Plan D14: "states unproven: review judgment at 10 sites, any look-alike other than the planted one"; the standing design's group-size check repeats it. The new "Criteria — all proven" section claims criterion 5 met, but no line states either unproven item (`grep '10-site\|target size\|other look-alike'` finds only historical derisking notes). Realistic source: operator/merger reading the report to judge what the paid run proved. Consequence: the report over-claims — size-10 judgment and other-look-alike evidence are exactly what this 2-site single-planted run did not produce. Criterion hit: brief criterion 5 / plan D14. Fix: two lines in the criteria block.

## Nits

- **N1 — `s3-site-2-planted` content is regenerated, not captured.** The planted tree in the landed recording was produced by re-running `instantiatePlantedLookalike` after the run (commit `a9d1f539b`), because `writeRecordingSet` copied the post-repair dir. The recorder now snapshots at plant time, so this cannot recur, and the byte-compare the spine runs is the check's stated semantics; but the committed recording can no longer distinguish a run-time plant that diverged — it proves the rule over itself. The commit message and report disclose it. Deferred: consequence is evidentiary, not behavioral; promotion evidence would be a future paid run showing a real-vs-regenerated divergence.
- **N2 — `renderer-upgrade.json` restored, not captured.** Same class as N1: design-prep's output is deterministic given the seed ledger, so `{to_version 1.11.0, site_ids [site-2, site-1]}` is verbatim what the run wrote, but it was authored post-hoc, not copied. Disclosed in the report.
- **N3 — README's paid-capture line still names the G1 literal.** `fixture-network/README.md` Command inventory shows `--grant "G1: ..."`; the landed recordings' `meta.json` carry the G20 literal. The command itself refuses any literal but the compiled-in one, so the doc is a description of the mechanism (one-run grant, USD 15 bound) rather than a runnable command; the grant identity could mislead a reader about which grant authorized the landed evidence.

## Verdict

`fix` — F1 blocks (a scenario criterion 5 names). N1–N3 are deferred concerns, all disclosed in the report.
