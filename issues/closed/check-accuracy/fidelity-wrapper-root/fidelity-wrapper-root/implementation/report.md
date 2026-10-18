# Implementation report: fidelity-wrapper-root

Serial-solo run (plan waves each hold one unit, U1 only). Base `96edc7a12f6df5e56cc28ecaf29257bc13189f80`, head `5a9cc7ebf8229e737eb03fbba318bce3e317dc71`.

## Changed files and why

- `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` — the library authority now tokenizes source into elements with ranges (`scanElements`), collects `comp-*` ids from it, and for `comp-*` elements carrying the `comp-wrapper` class compares the descendant element carrying the declared `data-section` value instead of the wrapper's own tag/class. Zero matches → `Library authority: missing root "<root>" inside "<compId>"`; more than one → `Library authority: ambiguous root "<root>" inside "<compId>" (N matches)`. Non-`comp-wrapper` `comp-*` elements keep the previous direct comparison. Built components extract `data-section` on any tag (`extractDataSections`, replacing the `header|section|footer` regex for that lane); the mockup lane is unchanged.
- `.claude/hooks/tests/internal-gate-function.test.ts` — fidelity descriptors gain `library`/`libraryFile` and `expectExcludes` (Test-Change trailer on 5489dc9b6).
- `.claude/skills/dev-build-astro/test/internal-gate-function/fidelity-library-wrap-{pass,fail,synth}/fixture.json` — new descriptors: recorded-library pass, mutated-built fail, synthetic missing/ambiguous/nested/alias.

## Commands run

- `akrogon run-check --name internal-gate-function -- bun test ./.claude/hooks/tests/internal-gate-function.test.ts`
  - Pre-fix (head a04b7e2b3, intended red): `check internal-gate-function: 1` — `check-internal-gate-function-1792269464151-3905665.log`. The three new fixtures failed on the old wrapper comparison (`Library authority: tag mismatch ... library <div> vs component <section>`); `recording fidelity replays` and all pre-existing fixtures passed.
  - Post-fix (head 5a9cc7ebf): `check internal-gate-function: 0` — `check-internal-gate-function-1792269684750-4043019.log`. 16/16 pass including the two recording replays and the gate-hash lane.
- `akrogon verify` on committed head 5a9cc7ebf: `verify cheap: 0` — `check-cheap-1792269716117-4043997.log`; receipt `verify leaf 5a9cc7ebf...: green`.

## Criterion → proof

- C1 (recorded library, faithful components, extra wrapper classes → pass): `fidelity-library-wrap-pass` replays the recorded `_component-library.html` via `libraryFile`; `[PASS]` with only non-blocking findings. Green in run 4043019.
- C2 (built tag change / removed class → fail): `fidelity-library-wrap-fail` exits 1 containing `tag mismatch` for `comp-hero-home` and `class mismatch` finding for `comp-section-content`. Green.
- C3 (missing/ambiguous root fails naming the component; nested different `data-section` harmless): `fidelity-library-wrap-synth` exits 1 with `missing root "mini" inside "comp-block-mini"` and `ambiguous root "duo" inside "comp-block-duo" (2 matches)`; `expectExcludes` shows `comp-block-nested` produced no error or finding.
- C4 (variant-intent exception + existing recording): `comp-extra-image` in the synth library resolves to built `data-section="extra"` by alias and is skipped (no comparison output); `recording fidelity replays` passed unchanged (exit 0, `[FINDING]`) on the patched verifier, as did its gate-hash lane.

## Decisions taken in-pass

- Plan D8 reverted (recorded in plan.md `## Implementation notes`): editing `fidelity-gate.md` drifts `gate_text_sha256` and forces a two-session live `claude -p` re-record for a wording nuance; the checklist line stays true under the new authority. No doc was changed.
- Fixture corrections committed with the product commit: `stat` removed from the mockups (a `comp-block` root is a `div`, not a mockup-lane marker; it still proves the any-tag component scan) and synth `Nested`/`Extra` roots set to `<div>` to match their library roots.

## Known limitations

- `scanElements` does not tokenize `<script>`/`<style>` bodies; `data-section` inside those would scan as markup. The recorded library has none; named in plan R1.
- Unmatched `comp-*` (no built component) remains a `[FINDING]`, unchanged by design; the missing/ambiguous-root scan runs only after a component match resolves.
- Wall times: all runs were seconds-scale; no command sized minutes or larger ran.
