# Review A: secondary-census-audit

Base `30aa3d723`, reviewed head `c81cf12b8`. Diff inspected end to end against plan D1–D9, brief criteria 1–6, and design exclusions.

## Evidence

- `check c-impl: 0` (44/44 across both test files on the reviewed head), `check c5: 0`, `akrogon verify` green on `c81cf12b8` — carried from `implementation/report.md`, logs on disk.
- Ad-hoc live probe this pass: writer manifest passed but `--secondary` flag absent with a template present → `assign: template compositions exist; --secondary is required`, exit 1, `compositions/` untouched (only `custom/` + `templates/`).
- Criterion-by-criterion trace:
  - C1: expansion green via fixture test + spine 3b (`privacy` carries no slot).
  - C2: `UNASSIGNED_PAGE` on stderr names `privacy`; tree hash-equal including a seeded `assignment-manifest.json`. Ordering holds: membership resolves before the normalization loop and before `writeFileSync(manifestPathOf(...))`.
  - C3: flag-absent (both directions now confirmed) and file-missing all exit 1 naming the input; nothing written.
  - C4: custom-only path never reads census inputs (`templates.length > 0` gate).
  - C5: contract lines present in both docs; `inputs.secondary_path` absent.
  - C6: stage 3b positive expansion + negative refusal both present.
- Design conformance: `{error,unit,producer,detail}[]` printed on stderr (recorded interpretation); `resolveFamilies`/`loadSecondary`/`loadWriterManifest` unchanged; landing blueprint untouched (no templates → no requirement); the obsolete unresolvable-membership test deleted with reason; `capture.ts` seed edits not run; recorded model outputs (findings/repairs/transcripts) byte-identical — only the input seed `phase-handoff.json` dropped `secondary_path`, consistent with the new contract.
- No remaining `assign` caller passes a stale path: audit doc and `capture.ts` updated; spine `--secondary` sites read `<compositions_dir>/_secondary-units.txt`.
- `Test-Change:` trailers cover every changed test-matched file including the fixture files; commit order is tests-first.

## Docs

- `composition-slot-audit.md` Step 0 now covers every `assign` exit 1 under `VALIDATION_BLOCKED` — the `SITE_MEDIA_DERIVATIVE_MISSING` named-halt sentence is preserved as a distinct case first? Inspecting: the text lists generic exit-1 halt first, then the SITE_ case; both halt, order is doc style, no behavior change. Fine.
- `composition-validator.md` Gate 0 fixed name is clear; `image-prop-wiring.md`/`contracts.md` describe `check` only, unchanged and still true.
- No `AREA.md` in the diff; no index paths affected.

## Findings

Fixes: none.

Nits:
- N1: `loadDocs` and `loadCompositions` each re-read the same `custom/`+`templates/` dirs (both `.json` walks). O(files) and matches existing structure; deferred — dedup would be churn for one extra readdir pass. Promotes only if a real perf profile shows it.
- N2: criterion-3 test exercises flag-absent (wm first) and both missing-file paths but not the secondary-only-flag-absent variant; the live probe above confirmed it behaves identically (exit 1, names `--secondary`). Deferred — same code branch, criterion result shown.

## Verdict

nits

## Operator actions

none
