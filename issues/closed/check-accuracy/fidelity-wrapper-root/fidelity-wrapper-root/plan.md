# Plan: fidelity-wrapper-root

## Scope

The library authority inside `verify-mockup-fidelity.js` compares the element that carries the `comp-*` id — which the contract makes a `div.comp-wrapper` showcase container — against the built component root. Every contract-conforming library fails as a tag mismatch (#287). Fix: for `comp-*` elements carrying the `comp-wrapper` class, the library authority reads the descendant element carrying the declared `data-section` value (any tag, any depth) and compares that descendant's tag and class with the built component. A missing or ambiguous root fails, naming the `comp-*` id. The wrapper's own showcase classes (`comp-wrapper py-10`, labels, extra showcase utilities) are never compared. Elements without `comp-wrapper` (the pre-wrapper library shape in the recorded fidelity replay) keep the legacy wrapper comparison.

## Decisions

- D1. Descendant-root comparison is gated on the `comp-wrapper` class, not on the element's tag or the presence of `data-section` inside. The contract defines one wrapper shape: `<div id="comp-..." class="comp-wrapper">` around the root (`design-create-components/kit/contracts.md` wrapper markup). `div.comp-wrapper` → descendant scan; every other `comp-*` element → today's direct comparison unchanged (recorded fidelity replay: `<header id="comp-section-hero">`, `<div id="comp-rich-text">` keep their result — criterion 4).
- D2. The descendant scan matches `data-section="<root>"` on any tag anywhere below the `comp-*` element, where `<root>` is `compIdToRoot(lib.compId)`. Nested blocks carrying a different `data-section` value never count; exactly one match must exist — zero matches errors `Library authority: missing root "<root>" inside "<compId>"` and two or more error `Library authority: ambiguous root "<root>" inside "<compId>" (N matches)`, both naming the component. The `comp-*` element itself carrying `data-section` is a self match, not a descendant: `comp-wrapper` + own `data-section` + no descendant match → missing root.
- D3. Extraction is a one-pass tokenizer, not nested-tag regex. It scans `<tag ...>` / `</tag>` / `/>` tokens, skipping comments/`!`/`?` openers, tracking the element stack, and recording each element's attributes and element range. `comp-*` ids are collected on this pass; the descendant scan then selects open-tag tokens inside a `comp-wrapper` element's range. Regex over nesting fails the real shape already on record: `comp-block-stat`'s root is `<div data-section="stat">` inside `<dl>` (non-semantic tag, depth 2). The same tokenizer replaces `extractMarkers`' `header|section|footer` regex for `.astro` components too: the producer contract puts `data-section` on whatever the root tag is, and the recorded library's `stat` root is a `div`, so the built side must read `data-section` on any tag — otherwise `comp-block-stat` never matches. Mockup markers keep the current `header|section|footer` rule (mockup markers are top-level semantic sections).
- D4. Image-variant handling is unchanged and runs on `compIdToRoot(lib.compId)`: direct root match compares tag+class; base↔`-image` alias matches skip comparison; no component match stays a `[FINDING]`. The missing/ambiguous-root scan runs after the component match is resolved, same position as the current tag/class comparison.
- D5. Real good case: the recorded library `.claude/hooks/tests/fixtures/declared-surfaces/recordings/components/output/_component-library.html` (8 `comp-wrapper` wrappers) replayed through the real verifier with eight `.astro` components that copy the library root subtree's markup verbatim, and a mockup holding one `data-section` marker per root. `_component-map.json` is not copied into the fixture project: the recorded map is `needs-creation` with `comp-hero-home` declaring `consumes_shape: ["hero"]` (not a `SECTION_SHAPE_ROLES` value), which fails `--strict` for reasons outside this leaf; omission emits the existing non-blocking `not found` warning. Answers the design's open question: the built pair is produced in the test from the recorded library.
- D6. Synthetic variations are labelled in their fixture dirs and use minimal synthetic libraries (not the recording): the mutant-built-component failures ride the real recorded library (mutating the built side is the producer's reader), while missing/ambiguous/nested-different wrappers are synthetic library shapes.
- D7. The fixture lane gains optional `library` (inline HTML string) and `libraryFile` (repo-relative path) fields on `kind: "fidelity"` descriptors; when present the file is written/copied to `<project>/_component-library.html` and `--component-library-path` is appended to `--strict`. No new fixture kind, no new machinery — same descriptor-plus-materialize path the fidelity lane already uses.
- D8. `fidelity-gate.md` line 82 is updated to name the real boundary: "matches the declared `data-section` element inside the `comp-*` wrapper" — the current wording ("matches the library's canonical markup") describes the buggy reading.

## Read-first

- `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` — `extractCompSections` (L102), `compIdToRoot` (L42), the library-authority loop (L307), `stripSectionPadding`/`normalizeClassTokens`, report/error lists.
- `.claude/hooks/tests/internal-gate-function.test.ts` — `FidelityFixture` interface, `materializeFixture` fidelity branch (L129), `runVerifier`, fixture-dir discovery.
- `.claude/skills/dev-build-astro/test/internal-gate-function/fidelity-pass-class-order/fixture.json` — descriptor format precedent.
- `.claude/hooks/tests/fixtures/declared-surfaces/recordings/components/output/_component-library.html` — real good case (read-only).
- `.claude/skills/design-create-components/kit/contracts.md` — wrapper markup contract (~L138) and three-prefix id convention (L156-158).
- `.claude/skills/dev-build-astro/subroutines/phases/fidelity-gate.md` — Gate 1 doc surface (L82).
- `.claude/hooks/tests/fixtures/internal-gate-function/recordings/fidelity/` — pre-wrapper recording whose verdict must hold.

## Interfaces touched

- `extractCompSections(html)` gains `dataSection`/`range` (tokenizer result) on each `comp-*` entry — internal to the script.
- `FidelityFixture` gains optional `library?: string`, `libraryFile?: string` — test-side descriptor fields.

## Checklist

Every wave holds exactly one unit (shared paths: verifier script + test file + fixture lane) → serial-solo run; A implements the plan directly.

### Wave 1 — unit U1

Owned paths:
- `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js`
- `.claude/hooks/tests/internal-gate-function.test.ts` (Test-Change trailer on this file)
- `.claude/skills/dev-build-astro/test/internal-gate-function/fidelity-library-wrap-pass/` (fixture.json)
- `.claude/skills/dev-build-astro/test/internal-gate-function/fidelity-library-wrap-fail/` (fixture.json)
- `.claude/skills/dev-build-astro/test/internal-gate-function/fidelity-library-wrap-synth/` (fixture.json)
- `.claude/skills/dev-build-astro/subroutines/phases/fidelity-gate.md` (L82 wording)

Shared test resource: none. Depends on: none. No other unit.

- [ ] Tokenizer + `comp-wrapper`-gated descendant scan in `verify-mockup-fidelity.js`; missing/ambiguous errors name `lib.compId`; alias skip and `[FINDING]` unmatched path unchanged (D1-D4).
- [ ] Fixture lane accepts `library`/`libraryFile` (D7); three new descriptor dirs with `synthetic:` comments naming what they prove.
- [ ] `fidelity-gate.md` L82 names the `data-section` element inside `comp-*` wrapper (D8).
- [ ] Doc line: `fidelity-gate.md` is the only affected doc; SKILL.md and kit contracts already describe the wrapper contract and need no change.

## Criterion → evidence map

- C1 (real library + faithful components + extra wrapper classes → pass). Real boundary: the verifier itself over the recorded library, built `.astro` files and mockup. Before: `[FAIL]` tag mismatch `<div>` vs component tags. After: `[PASS]` (findings allowed). Catches: wrapper-tag comparison, #287. Command: `bun test ./.claude/hooks/tests/internal-gate-function.test.ts -t 'fidelity-library-wrap-pass'`. Size: seconds. Rerun: verifier change, fixture change.
- C2 (changed built tag or removed required class → fail). `fidelity-library-wrap-fail`: faithful project from the recorded library except `Hero.astro` root `section`→`div` (error `Library authority: tag mismatch` + `comp-hero-home`) and `Content.astro` root missing `md:py-24` (finding `class mismatch` for `comp-section-content`). Command: same test, `-t 'fidelity-library-wrap-fail'`. Size: seconds. Rerun: verifier or fixture change.
- C3 (zero matches → fail naming component; two → fail naming component; nested different `data-section` → not ambiguous). `fidelity-library-wrap-synth`: synthetic library with (a) `comp-block-mini` with no `data-section` descendant → `missing root`, (b) `comp-block-duo` with two `data-section="duo"` descendants → `ambiguous root`, both naming the comp id; (c) `comp-block-nested` whose wrapper nests a block carrying `data-section="other"` beside the single matching root → contributes no error; verdict fail on (a)+(b) with `nested` absent from output. `expectIncludes` asserts the error substrings; `expectExcludes` asserts `"comp-block-nested"` nowhere in verifier output. Size: seconds.
- C4 (variant-intent exception + existing fidelity recording keep results). The `recording fidelity replays` lane already proves the pre-wrapper recording's exit-0 `[FINDING]` result through the patched verifier (D1 fallback); variant-intent is covered inside `fidelity-library-wrap-synth`: `comp-extra-image` resolves to built `data-section="extra"` by the base↔`-image` alias and is skipped — asserted by `expectIncludes` on `comp-extra-image` unmatched-[FINDING] text being absent vs direct: see fixture `comment`; the alias skip keeps it out of `[FAIL]` (its tag/class differ deliberately) while `comp-hero-home-image` in the pass fixture exercises the direct non-alias path. Command: same test file, `-t 'recording fidelity|fidelity-library-wrap'`. Size: seconds.

Proof command for all: `akrogon run-check --name internal-gate-function -- bun test ./.claude/hooks/tests/internal-gate-function.test.ts` — an existing runner (`bun:test` toolkit, committed suite); no new proof machinery. `merge_covers cheap` runs at merge.

## Planned-test red record

`akrogon run-check --name internal-gate-function -- bun test ./.claude/hooks/tests/internal-gate-function.test.ts` → `check internal-gate-function: 1 .../implementation/check-internal-gate-function-1792269464151-3905665.log` (14 pass, 2 fail).

- `fixture fidelity-library-wrap-pass` FAILED (intended): `[FAIL] Library authority: tag mismatch ... library <div> vs component <section>` for all seven wrapped components — the reported bug; `stat`/`comp-block-stat` unmatched because built-side `data-section` on `<div>` is invisible to the current `header|section|footer` marker scan (D3).
- `fixture fidelity-library-wrap-fail` FAILED (intended): same wrapper-comparison failures — the mutant-built side is invisible under old comparison.
- `fixture fidelity-library-wrap-synth` FAILED (intended): `[FAIL] tag mismatch for "comp-block-mini|duo|nested"` under the old comparison; expected `missing root`/`ambiguous root` strings absent (no descendant scan yet).
- `recording fidelity replays` PASSED: pre-wrapper library shape kept exit-0 `[FINDING]` — the criterion-4 baseline holds under the old code and must hold under the new D1 gate.

## Implementation notes

- 2026-10-17: D8 reverted — `fidelity-gate.md` is left unchanged. Its checklist line names the parity intent, not the comparison mechanics, and stays true under the descendant-root authority; editing it drifts `gate_text_sha256` for the recorded fidelity replay, forcing a two-session live `claude -p` re-record for wording only. `fidelity-gate.md` is therefore not touched; the "affected doc" line in the checklist is satisfied by no doc change.

## Risks / limits

- R1. Descendant scan must not count `data-section` inside `<script>`/`style` or comments; tokenizer's skip-states cover comments; script/style bodies are not in the recorded library — noted limit, not handled by design scope.
- R2. `[FINDING]`-only runs: a `comp-*` element with no component match still reports unmatched under the new code path the same as today — unchanged behavior.
- Open limitation preserved: the legacy (non-`comp-wrapper`) comparison is retained verbatim; pre-contract libraries keep current results, including current weaknesses (the direct-tag comparison on a `comp-*` semantic element stays).
- Note for review (design wins, no conflict): design's standing interpretation labels mutant-built cases synthetic — they still ride the real recorded library, so only the mutation is synthetic.
