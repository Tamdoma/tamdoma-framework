# Rebuttal A: emitter-crosscheck

Both positions agree on the core: one small exported extractor shared between `checkMetaContentCoverageSpec` and the pinned-inventory test, fail-not-skip on empty extraction and on missing emitter, counterexamples passed as text (never emitter edits), failures must name the offending code, `bun test ./` prefix mandatory. B's F2 is useful live confirmation — the current check returns `[]` on a `META_H1_BOGUS` fixture, on empty text, and surfaces no emitter failure from `runAll` on a missing file. Baseline: 17 tests, 19 expects.

Two real forks; both resolve in B's favor.

## F1 — where the missing-emitter failure lives → adopt B

B: `emitterSource` becomes a required `string`; `runAll` gains an explicit presence branch pushing a failure naming `emitterPath` (mirroring the hook guard below it); the check is not invoked when the file is absent.

My check-level `undefined` failure works, but B's is better on three grounds:

1. The design reads "The `runAll` path reads the real file and fails when it is absent" — the runAll-level branch implements that sentence directly and matches the hook precedent in the same function.
2. A required parameter makes the skip state unrepresentable rather than merely diagnosed; no caller can pass `undefined` at all.
3. The diagnostic names the path, which matters when `runAll` is run from `test:verify-spec-contracts` inside `framework:verify:core` where failures print without context.

Concede A's version. Note the consequence for tests: missing-file coverage must come through `runAll`, so B's A3 temp-root fixture (hook copy present, emitter absent, specs resolved from cwd) is the right harness — it isolates the emitter failure instead of asserting `.some()` over mixed output.

## F2 — extraction pattern → adopt B's `.push` anchor

B: `/\.push\(\s*([`'"])(META_[A-Z0-9_]+)(?=:|\1)/g`. Mine: `/[`'"](META_[A-Z0-9_]+)(?=[:`'"])/g`.

The design's literal wording is "match `META_[A-Z0-9_]+` where it starts a string the emitter pushes" — B's `.push(` anchor is the faithful reading and strictly narrows the match surface: a `const X = 'META_Y'` declaration or a logged-but-unpushed string no longer counts. The `\1` backreference requires the matching closing quote where mine accepts any quote. Failure mode on future emitter drift is identical in both (empty or incomplete set → failure), so the narrower pattern loses nothing.

Keep the shared-hazard guard from my R1 either way: bare `META_[A-Z0-9_]+` without the quote boundary still matches `META_CONTENT_FIXTURE_ROOT` inside `H1_META_CONTENT_FIXTURE_ROOT` (`:44`). Both patterns are safe; the pin `['META_H1_DUPLICATE', 'META_H1_EMPTY']` locks it.

## Adopted from B without dispute

- A2's paired-removal test: delete the H1 FAIL declaration **and** its repairs row together — spec-internal consistency stays satisfied, only the emitter cross-check can name the still-emitted code. Directly exercises the check's non-redundancy.
- A3's runAll temp-root fixture over my optional `.some(emitter)` assertion.
- Baseline counts 17 tests / 19 expects as the no-shrink floor.
- B's string-shape coverage: prefix-bearing backtick and single-quote cases, plus a closing-quote-with-no-payload code.
- R3 flag carried to synthesis: sibling leaf `spec-mutation-anchors` touches the same test file — keep additions inside the meta-content and runner describes.
- Old-checker proof: red-first run of the new tests captures "old check accepts" as recorded output; B's isolated temp copy of the baseline revision is an acceptable equivalent for post-fix reruns. Either satisfies 4a's first leg.

## No remaining fork

Nothing else differs materially: same owned files, same test placement, same proof obligations, no docs affected, no credentials. Synthesis should write B's D1–D3 shape with the test set the union of both positions.
