# Review A — verify-reviews-repairs, check.review

Base: 7addeb478897 (origin/main at implement-end rebase). Reviewed head: fe13501c0b8f3109240a8d3c1d59381525493de1. 35 files, +1271/−87.

## Verification evidence

- `akrogon verify` green on the reviewed head: "verify leaf fe13501c0b8f3109240a8d3c1d59381525493de1: green" (check-cheap log under implementation/).
- Full diff read against plan D1–D18, brief done-criteria 1–7 and design L1–L9/R-corrections; the leaf-* run-check logs in implementation/ corroborate each criterion proof.
- AREA.md check: no AREA.md file in the diff — nothing to list.
- Doc surfaces for changed behavior: `dev-render-satellite/SKILL.md` line 159 carries a typed-halt inventory (see N1); no doc carries a wrong claim — the inventory never claimed exhaustiveness (DILUTOR_* and SCHEMA_SITE_ORIGIN_SPLIT halts documented elsewhere in the same file are absent from it too). verify.md step 5, lanes/satellite.md and the blueprint Close Branches match the design exactly.

## Per-criterion judgment

1. Admission/route/validation — implemented exactly per D1–D3; positive admission, negative admission (control phase still refused), typo-key rejection, lane resolution all proven green. The schema bump 1.0.5→1.0.6 deviates from design D2's letter ("no schema version bump") under the mechanical schema-version-bumps guard, with the reasoning recorded in report.md — consumer harm the design reasoned about does not materialize (unknown-key rejection is version-independent; older blueprints validate in legacy mode as before). Accepted as a guard-forced refinement honestly recorded, not a weakening.
2. Review-due halt — exact placement per D4; `haltErr` prepends VERIFY_ so the emitted line is correct; the loadCopyCycle eager-write removal is justified by the R1 no-state-write assertion and behaviorally identical on accepted runs. Green.
3. Close refusals — scan and postClose filter match D7 verbatim; the double lowercasing is belt-and-braces over the already-lowercased parse. Green.
4. copy_findings — structured items additive beside the unchanged string item, validated by the same schema gate. Green.
5. Build floor — halt before any write, byte-identical tree asserted, no-record route untouched. Green.
6. Prep sole creator + recorder real verify — the COPY_REVIEW_SEALED proof rides the seal's own stdout, justified because the scratch consumer is deleted on success. The evidence-restamp repair in normalizeRecordedAttribution is harness-internal consistency, no expectation touched. Green.
7. Checker — verbatim sequence pin per D13; the re-review session assertion catches mis-ordering. Green.

## Fixes

None found.

## Nits

- N1: `dev-render-satellite/SKILL.md`'s typed-halt inventory omits SATELLITE_COPY_REVIEW_DUE. Not a wrong claim (the inventory is demonstrably non-exhaustive already) and plan D15 declared the halt self-describing, so deferred; it would promote to a Fix if a consumer is shown treating that parenthetical as the complete halt set.
- N2: a re-review that refinalizes one page can in principle re-stale sibling pages if the weave rewrites their link sections, re-halting the next verify run — a loop-shaped concern. No concrete reproduction exists (the live-replay driver is unproven until its next recording per design L9, and the scenario sits inside C's recorded standing dissent on L6, which the design settled). Would promote with one real trace of a verify run halting VERIFY_COPY_REVIEW_DUE on a page the triggering repair never touched.
- N3: the cadence-capture seal at skip-block entry seals the whole lane including any mid-cycle pages; the harness is design-accepted-unproven (L9), so no consequence is demonstrable today. Would promote with a failing cadence capture trace.

## Verdict

nits
