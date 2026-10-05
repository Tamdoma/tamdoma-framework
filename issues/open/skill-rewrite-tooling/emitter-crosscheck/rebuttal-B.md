# Slot B rebuttal: emitter-crosscheck

The positions agree on the defect, a shared exported extractor, the literal real-code inventory, no-code refusal, unchanged emitter/spec files, and the four-part proof with counts preserved. Two implementation choices and one proof gap need resolution.

## Resolved recommendations

D1. Accept A's narrower missing-input implementation. Keep `emitterSource?: string`, append a missing-source failure when it is `undefined`, and leave `runAll`'s `readOr(emitterPath)` call unchanged. The existing public interface explicitly permits this state. Converting it from skip to failure fixes the defect at every caller and satisfies the locked design without a second filesystem branch. This replaces B's required-string recommendation. Report the failure in this layer only, avoiding duplicate findings.

D2. Retain B's push-boundary extraction: `/\.push\(\s*([`'"])(META_[A-Z0-9_]+)(?=:|\1)/g`, capture 2. The locked design says the code starts a string the emitter pushes. A's `/[`'"](META_[A-Z0-9_]+)(?=[:`'"])/g` instead counts any quoted code prefix. A read-only Bun probe demonstrated:

- `const note = "META_H1_EMPTY:";` produces A inventory `['META_H1_EMPTY']` and B inventory `[]`. With the real spec, A's proposed check would pass despite there being no emitted code.
- `findings.push(\`META_H1_EMPTY:${record.route}\`);` followed by `const note = "META_H1_BOGUS:";` produces A inventory `['META_H1_EMPTY', 'META_H1_BOGUS']` and B inventory `['META_H1_EMPTY']`. A would report an undeclared emitted code that is never pushed.

Use one shared `emittedMetaCodes(source: string): string[]` helper with sorted unique output. Accept A's literal expected order `['META_H1_DUPLICATE', 'META_H1_EMPTY']`. The essential acceptance condition is the independent exact set. Test the declared string shapes, and include the non-pushed string example because it distinguishes these recommendations and can otherwise defeat the no-code criterion.

D3. Keep a required `runAll` missing-file regression. Passing `undefined` directly to the checker proves handling of an input state, but does not prove the runner still checks the emitter file. If a later change omits the cross-check call, that unit test remains green. B's temporary root containing the real hook but no emitter is the cheapest isolated proof of the named file-boundary criterion. Keep cwd at the checkout so the current spec/corpus paths work, assert an emitter-specific failure, and remove the fixture in `finally`. A generic missing-source diagnostic is sufficient under D1, so withdraw B's requirement that it contain the filesystem path. Do not delete or modify the live emitter.

## Proof and scope

A1. Add the undeclared-code, empty/code-free text, and actual missing-file regression tests before changing the checker. Run `bun test ./.claude/skills/test-verify/test/spec-contracts.test.ts` and record their red results against the old code. Add the new extractor import/inventory assertion after implementing the export, so a missing export does not prevent the pre-fix behavioral tests from executing.

A2. After the repair, run the same targeted tests, pin the real inventory through the shared extractor, and retain the real spec/emitter pass. Keep the spec-deletion fixture removing both the H1 FAIL declaration and repairs row to prove the cross-check catches a code loss independently of fail/repair consistency. The old checker returns `[]` on the named bogus-code counterexample, as established during positions. Record commands and results for all four proof parts and the criterion-3 red/green cases. The unchanged baseline is 17 tests and 19 assertions.

A3. Run `bun test ./.claude/skills/test-verify/test/`, `bun run test:verify-spec-contracts`, and configured `bun run hooks:parity` and `bun run contracts:verify` before handoff. Do not add rewrite-harness changes, broad path refactors, documentation edits, or whole-suite requirements. The lexical matcher remains limited to literal first arguments of `.push`; it is not an AST inventory and can match commented push examples. That limitation is explicit and does not reopen the locked scope.

No peer rebuttal was read. This pass changes only `rebuttal-B.md`, not code or the position artifacts.
