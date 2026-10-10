# Brief 1 — U1: static checker script classification + declared-reveal scope

## 1. Goal

Fix motion-coverage-probes done-criteria 1–3 in `.claude/skills/_shared/libraries/motion-vocabulary/` and both entry points (decisions D1, D2, D3 in `plan.md`): classify `<script>` elements by HTML spec before parsing (data blocks skipped, `src` bodies never evidence), narrow reveal candidates to declared `[data-animate]` selectors and `data-animate` inline styles, migrate fixtures, and give `run-mockup-coverage.js` a `--record` mode that emits a sha256-bound JSON record per file.

The real bug (GitHub #126): `extractMarkupSourceRecords` parses every `<script>` body as JS, so a compliant mockup with `<script type="application/json" id="font-delivery">` fails `MOTION_JS_PARSE_ERROR`, and the "hidden + transition = reveal" inference flags working drawers/accordions as broken.

## 2. Acceptance criteria

1. A fixture with `<script type="application/json">` and `<script type="application/ld+json">` beside a working `[data-animate]` reveal exits 0 through `run-mockup-coverage.js` and `analyzeMockupHtml`.
2. `<script>const = ;</script>` (classic, no type) fails `MOTION_JS_PARSE_ERROR` with correct file, line and column. `<script type="module">` bodies still parse; `<script src>` bodies are skipped; `type` values `importmap`, `speculationrules`, `text/plain` are skipped; absent `type` + `language="javascript"` (any case) parses.
3. A `[data-animate]` hidden rule with no working driver still fails `MOTION_HIDE_WITHOUT_DRIVER`; `opacity:0` + `transition` on a non-`data-animate` selector or inline `style="opacity:0"` without `data-animate` produces no finding.
4. `verify-motion-coverage.js --self-test` and `verify-pitch-motion-coverage.js --self-test` both pass and give the same verdict class on equivalent input.
5. `run-mockup-coverage.js --record <file>` prints a JSON object `{files: [{path, sha256, status, findings}]}` where `sha256` is the sha256 of the file's bytes and `status` is `pass|fail`; exit code unchanged (0 pass, 1 findings/parse error). Without `--record`, current stderr lines are unchanged.
6. `bun .claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts` passes with the migrated corpus.

## 3. Read-first list

- `.claude/skills/_shared/libraries/motion-vocabulary/index.js` — `extractMarkupSourceRecords` (~line 76), `selectorLooksLikeReveal` (~142), `extractCssEvidence`/`analyze` (~298, ~724). The whole file; it is the spec.
- `.claude/skills/_shared/libraries/motion-vocabulary/scripts/run-mockup-coverage.js`, `scripts/verify-fixtures.ts`, `fixtures/corpus.json`, `README.md`
- `.claude/skills/dev-build-astro/scripts/verify-motion-coverage.js`, `.claude/skills/dev-create-pitch/scripts/verify-pitch-motion-coverage.js` (identical twins — edit both or neither)
- `.claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/{pass,fail}/src/`, `.claude/skills/dev-create-pitch/scripts/fixtures/pitch-motion-coverage/{pass,fail}/src/`
- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md` Step 6 (the record line)
- `plan.md` D1–D3, `.claude/skills/_shared/libraries/../../skills/implement-issue/ponytail.md` equivalent: read `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

Pattern to copy: `run-mockup-coverage.js` itself for CLI shape; `verify-fixtures.ts` `record()` blocks for corpus case style.

## 4. Change list and needed interfaces

- `index.js`: in `extractMarkupSourceRecords`, parse the `<script>` opening tag's attributes (small attribute regex or the already-imported `node-html-parser` on the matched tag). Emit a `js` record only when executable per D1: `src` present → skip; `type` absent/empty → executable, or absent + non-empty `language` → executable; ASCII-lowercased `type` in the JS MIME set (`text/javascript`, `application/javascript`, `text/ecmascript`, `application/ecmascript`, `text/jscript`, `text/livescript`, `text/x-ecmascript`, `text/x-javascript`, `module`, `importmap`) → executable; any other `type` → skip the body. Keep `embeddedRecord` location bookkeeping unchanged.
- `index.js`: `selectorLooksLikeReveal` returns true only when the selector contains `data-animate` (attribute match or text); remove the `reveal|motion` keyword arm and the transition/animation/will-change decl check. `selectorHasNativeState`/`selectorIsExcluded` unchanged.
- `index.js`: in the `inline-style` branch of `extractMarkupSourceRecords`/`extractCssEvidence`, only candidate elements whose record `selector` contains `data-animate` (the `animate` flag already captured there) — non-`data-animate` inline hidden styles stop producing candidates.
- Corpus migration: for every corpus case whose CSS selectors don't carry `data-animate`, either migrate selectors and JS driver selectors to `[data-animate]`/`motion-visible` (preserving each case's expected verdict and what it tests) or delete the case when its whole purpose was the removed inference. Cases to delete outright (they only exist because hidden+transition implied a reveal): `generic-same-rule-transition-is-candidate-fail`, `generic-split-rule-transition-boundary-pass`, `inline-style-driver-pass`, `inline-style-offset`, `embedded-style-offset` only if it cannot be re-expressed with `data-animate` (migrate it if the offset assertion still means something), `narrower-ancestor-terminal-fail`, `extra-pseudo-terminal-fail`, and the `native-*`/`benign-*`/`non-content-pseudo-element`/`reduced-motion-exclusion`/`keyframe-exclusion`/`grouped-*`/`attribute-*`/`descendant-*`/`child-*`/`reverse-*`/`pseudo-state-*`/`element-rooted-*`/`shadowed-*-query-*`/`singular-*` selector-coverage cases — migrate each to `data-animate` selectors rather than delete where the covered mechanism (selector covering, native-state bases, terminal-class derivation) is still live code; delete only where no `data-animate` form exercises the same path. New corpus cases: `font-json-beside-reveal`, `jsonld-beside-reveal`, `classic-parse-error-location` (expectedLine/expectedColumn), `module-script-driver-pass`, `src-script-body-ignored`, `importmap-skipped`, `undeclared-hidden-transition-not-reveal` (expect []), `legacy-language-attribute` (parses).
- `run-mockup-coverage.js`: add `--record` flag; prints the JSON record; sha256 via `crypto.createHash('sha256').update(content)` where `content` is the same `utf8` string parsed.
- Fixtures `motion-coverage/{pass,fail}` and `pitch-motion-coverage/{pass,fail}`: migrate `fail` motion.css to a declared `data-animate` hide with no driver (still exit 1), keep `pass` green.
- `README.md`: add a "Static scope" note — covers declared `data-animate` reveals only; undeclared motion is not statically checked; non-executable `<script>` types are data blocks with their own gates.
- `variant-assembler.md` Step 6: after the existing CLI paragraph add one line — record the run via `--record` output naming artifact path and sha256 in the execution log per variant.

No exports change shape; `MotionVocabularyInputError` gains nothing new (parse errors on classic/module scripts keep MOTION_JS_PARSE_ERROR).

## 5. Do-not, reasons and exceptions

- Do not touch `page-measure.mjs`, `review-variants.mjs`, `check-review-summary.ts`, `rendered-variant-review.md` or any `.ts` under `.claude/hooks/` — owned by U2/U3; touching them double-owns the wave. Exception: none; return a mismatch instead.
- Do not extend driver recognition to click handlers or parent-state classes — foreclosed by the operator (1c). Exception: a revised brief from A.
- Do not change `terminalClassesFor`, `selectorCovers`, `collectRecordDrivers` unless a migrated corpus case proves a real defect — the analyzer's driver machinery is still load-bearing for `[data-animate]` pages.
- Do not add `extractMarkupSourceRecords` attribute parsing via `node-html-parser` if it re-parses the whole document; parse just the matched open tag text.
- Do not add files to `.claude/hooks/` — checksums would need regen owned by U3.
- Do not weaken a corpus expectation to green; migrate or delete with reason.

## 6. Ordered steps

1. Write the new corpus cases and run `verify-fixtures.ts` — expect the JSON-block cases red (bug reproduction: show the fail output) — then implement classification, rerun green (the before/after proof for #126 part 1).
2. Delete/migrate the inference cases, implement D2 narrowing, rerun (fail-first: undeclared `hidden+transition` produces no finding after; `data-animate` hide-without-driver still fails).
3. `--record` mode + `variant-assembler.md` line.
4. Migrate entry-point fixtures; run both `--self-test`s.
5. `bun run hooks:parity && bun run contracts:verify`.
6. README scope note.

Advisory: ~6 files edited + corpus; under 40 turns.

## 7. Commands

`bun install` first (worktree has no node_modules). Then per step: `bun .claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts`, `node .claude/skills/dev-build-astro/scripts/verify-motion-coverage.js --self-test`, `node .claude/skills/dev-create-pitch/scripts/verify-pitch-motion-coverage.js --self-test`, and the changed-test gate `bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=01f44f41d15b7fbd22e5726208a6c3e16d6678c0`.

## 8. Done-when, evidence and report

All six criteria pass with pasted outputs. Commit trailers: every commit touching a `fixtures/` path or `corpus.json`/`verify-fixtures.ts` gets `Test-Change: <path> <source: operator Taken 1a/2a in motion-analysis fork; reason>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
