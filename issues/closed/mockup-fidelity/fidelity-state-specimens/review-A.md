# Review A: fidelity-state-specimens

Base: `7aa04d702b` (post-refresh merge-base with origin/main). Reviewed head: `8b0cad0c8c`.
Diff reviewed: `origin/main...HEAD` — `verify-mockup-fidelity.js`, `internal-gate-function.test.ts`, three fixture descriptors (one updated, two new).

## Findings

### Fixes

None.

### Nits

- **N1 — unmatched library wrapper is a finding, not a strict error.** A
  `comp-wrapper` whose root resolves to no built component now reports
  `has no matching data-section component` as `[FINDING]` where the old code
  could also reach `ambiguous root` as an error (only when the root itself had
  ≥2 specimens). The leaf's criterion "fails when no component exists for the
  root" is satisfied through the mockup lane (`Missing component`), proven by
  the `absent` fixture case; making the library-side line an error would widen
  the diff beyond K5 — a comment above the line already claims strict errors
  for this case, which predates the leaf. Realistic source to promote: a
  consumer report where an unmounted library component (`needs-creation` map
  status already covers the built-strict case) needed a blocking verdict.

## Evidence

- Criterion 1: `check post-rebase-fidelity` (exit 0, head `8b0cad0c8c`) —
  `fidelity-library-wrap-synth` duo (two tag-divergent specimens, build matches
  specimen two → silent), `fidelity-library-multi-specimen` (pass + `absent`
  fail via `Missing component`), mutation test (`<span>` no-match →
  `Library authority: tag mismatch`, no `ambiguous`), all wrap/recording
  siblings green. Fail-first evidence in `check c1c2-red-fail-first`.
- Criterion 2: `fidelity-pass-multi-section-file` passes strict mode with two
  `data-section` markers in one file (formerly `ERROR: multiple data-section
  markers`); verdict `P6 check "one data-section per file": removed — no
  source` recorded in `implementation/report.md`, per V18-corr and signpost W2.
- `akrogon verify` green on `8b0cad0c8c` (report).
- Code trace: `matchesSpecimen` = tag equal + class comparison non-erroring
  (strict-equal, multiset-equal → order finding, or wrapped-with-no-missing-
  required-token → finding); authority picks full match → first tag-match →
  roots[0]; `missing root` unchanged at `roots.length === 0`; `libSpecimenCount`
  scoped correctly for unwrapped libs (legacy comparison preserved, proven by
  `fidelity-library-wrap-pass`/`wrap-fail` staying green). D2 removal keeps
  duplicate-key, dynamic-marker and no-marker behavior.
- Sibling sweep: only `internal-gate-function.test.ts` reads verifier output;
  `page-assembly-fidelity-carrier.test.ts` is a different "fidelity" concept;
  no live consumer of the deleted `ambiguous root` string exists in-repo
  (D3 confirmed).
- `Test-Change` trailers on `d80c876f86` cite both changed test files.
- Report readers (design "Open for the plan"): resolved in plan D3 + report.
- Docs: no AREA.md in diff; `fidelity-gate.md` checklist lines unchanged and
  still true; `contracts.md` single-specimen example left unedited (out of leaf
  ownership) — no documented behavior contradicts the diff. One line: no
  documented behavior changed.

## Count lines

No covered operations: `akrogon run-check` wrapped local `bun test`/`grep` only;
`readiness.yaml` grants empty; leaf check logs and `issues/timings.jsonl` match
the report's count section. Verdict `ready`.
