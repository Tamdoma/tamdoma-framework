# Review A: fidelity-wrapper-root

Base `96edc7a12f6df5e56cc28ecaf29257bc13189f80`, reviewed head `5a9cc7ebf8229e737eb03fbba318bce3e317dc71` (3 commits: test fixtures+lane, trailer citation, product fix).

## Evidence

- `akrogon run-check --name internal-gate-function -- bun test ./.claude/hooks/tests/internal-gate-function.test.ts` on head → `check internal-gate-function: 0`, 16/16 pass (log `check-internal-gate-function-1792269684750-4043019.log`): pass/fail/synth fixtures green, `recording fidelity replays` exit-0 `[FINDING]` preserved, gate-hash lane green.
- `akrogon verify` on head → `verify cheap: 0` (`check-cheap-1792269716117-4043997.log`), receipt `verify leaf 5a9cc7ebf: green`.
- Pre-fix red recorded on a04b7e2b3 (`check-internal-gate-function-1792269464151-3905665.log`): the three new fixtures fail exactly on the reported wrapper comparison.

## Criteria

- C1: `fidelity-library-wrap-pass` replays the recorded `_component-library.html` (8 `comp-wrapper` entries) with faithful `.astro` roots → `[PASS]`, findings only. Meets the criterion including extra wrapper showcase classes (`comp-wrapper py-10` never compared).
- C2: `fidelity-library-wrap-fail` exits 1 with `tag mismatch` (built root `section`→`div`) and `class mismatch` finding (removed `md:py-24`).
- C3: `fidelity-library-wrap-synth` exits 1 naming `comp-block-mini` (missing root) and `comp-block-duo` (ambiguous, 2 matches); `expectExcludes` proves `comp-block-nested` (nested foreign `data-section`) produces no error/finding and every wrapper resolved.
- C4: alias `comp-extra-image` → built `data-section="extra"` skipped (no comparison output); recorded fidelity replay (pre-wrapper shape, no `comp-wrapper`) keeps exit-0 `[FINDING]` via the legacy path.

## Code review

- D1–D4 implemented as planned: tokenizer with element ranges, `comp-wrapper`-gated descendant scan, missing/ambiguous errors naming the comp id, alias flow unchanged, scan positioned after component resolution (unmatched `comp-*` stays a `[FINDING]`).
- Built-component lane reads `data-section` on any tag — required by `comp-block-stat`'s `<div>` root; mockup lane keeps semantic-tag markers.
- No `AREA.md` files in the diff. Docs: `fidelity-gate.md` deliberately unchanged (plan Implementation notes records the reversal; its checklist line stays true under the new authority — no documented behavior falsified). SKILL.md / component-build.md describe the producer contract, not the comparison mechanics; no stale claim.
- Test-Change trailers (5489dc9b6, 5a9cc7ebf) cover every test-matched path with cited sources. Planned-test red recorded before product code. No planned test skipped or filtered.

## Findings

No Fix. Nits:

- N1. Criterion-2 severity reading: "removing a required class fails" could read as class-only-removal must exit 1; the verifier emits the `class mismatch` finding (non-blocking) and the run fails via the tag change. This preserves the documented lane semantic (form differences are findings, per `fidelity-gate.md`) and the recorded replay; promoting it needs a criterion or chart line that names class severity for the library authority.
- N2. `implementation/report.md` omits the refresh record (prior base `916a0e59b`, prior head `f8bc4c8b2` → new base `96edc7a12`, new head at the time); derivable from receipts, not material to verification.
- N3. `extractDataSections` scans `data-section` on any tag inside `.astro` files: a file carrying a second `data-section` (nested block marker in one component file) now errors "multiple data-section markers" where previously only semantic-tag markers counted. The producer contract already forbids multiple markers per component; no realistic source produces it today — promote if a real producer emits nested markers.
- N4. `scanElements` does not exclude `<script>`/`<style>` bodies; `data-section` inside one would count. No realistic source (contract components carry no script/style; recorded library has none) — promote if a produced library or component gains such a block.

## Verdict

nits
