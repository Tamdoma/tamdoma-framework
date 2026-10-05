# Positions A: emitter-crosscheck

## Recommendation

Repair the dead cross-check in `checkMetaContentCoverageSpec` with two changes in one function, per the locked design:

1. Replace the code-extraction pattern with one that matches `META_[A-Z0-9_]+` where it **starts a quoted string** and is **followed by `:` or the closing quote** — recommended literal: `/[`'"](META_[A-Z0-9_]+)(?=[:`'"])/g` (lookahead keeps the delimiter unconsumed; implementer may state the consuming equivalent).
2. Make the guard fail instead of skip: `emitterSource === undefined` pushes a failure, and an extracted set of size 0 pushes a failure. `emitterSource` stays an optional parameter; `runAll` needs **no change** because `readOr` already passes `undefined` on a missing file and the repaired check now fails on it.

Plus a small exported seam for criterion 2: `emittedMetaCodes(source: string): string[]` returning the sorted unique extracted codes, used internally by the check, so the test can pin the literal set.

## Concrete changes

### `.claude/skills/test-verify/scripts/verify-spec-contracts.ts`

- In `checkMetaContentCoverageSpec` (~`:135-146`): replace the `if (emitterSource !== undefined)` block:
  - `undefined` → `failures.push('emitter source not readable')` (or wording to that effect).
  - Extract via the new pattern; `emitted.size === 0` → `failures.push('emitter declares no META_ codes')`.
  - Keep the existing `emitted` ⊄ `failCodes` → per-code failure.
- Add `export const emittedMetaCodes = ...` sharing the pattern constant with the check.
- `runAll` unchanged.

### `.claude/skills/test-verify/test/spec-contracts.test.ts` (inside the meta-content describe, plus runAll coverage)

- **Counterexample (criterion 1):** real spec + emitter text with an added `` `META_H1_BOGUS:${record.route}` `` push → `not.toEqual([])` **and** the failure list contains an entry naming `META_H1_BOGUS` (`expect(failures.some(f => f.includes('META_H1_BOGUS'))).toBe(true)` — `not.toEqual([])` alone does not prove "naming the code").
- **Pinned set (criterion 2):** `emittedMetaCodes(emitterSource)` `toEqual(['META_H1_DUPLICATE', 'META_H1_EMPTY'])`; existing real-emitter test stays green (`toEqual([])`).
- **No-code text (criterion 3a):** `checkMetaContentCoverageSpec(spec, 'const x = 1;')` → non-empty failures. (Falsely silent pre-fix.)
- **Missing emitter (criterion 3b):** `checkMetaContentCoverageSpec(spec, undefined)` → non-empty failures. This is exactly the `runAll` + `readOr` path, so the check-level assert covers the missing-file case; an optional belt `runAll('/nonexistent-scratch')` may assert a failure mentioning the emitter (it also surfaces the hook-missing failure — assert `.some(...emitter...)`, not exact contents).

### Proof obligations (protected text 4a, design "Proof")

Run `bun test ./.claude/skills/test-verify/test/spec-contracts.test.ts` **before** the source edit with the new tests already in place — the counterexample and empty/missing cases are red on the old code (old check returns `[]`), which is the "old test passes falsely" leg. Re-run after the fix for the green legs, and record pre/post test and assertion counts from the bun summary (counts must not shrink). Record each command and its result in the implementation report.

## Risks

- **R1 — over-match via bare-prefix pattern:** plain `/META_[A-Z0-9_]+/g` matches `META_CONTENT_FIXTURE_ROOT` inside `H1_META_CONTENT_FIXTURE_ROOT` (`verify-h1-meta-content.js:44`). The quote-boundary requirement is not decoration; it kills this.
- **R2 — under-match repeats today's bug:** a pattern requiring the closing quote immediately after the code (`(META_...)[`'"]` without `:` alternative) is still dead for the `CODE:` template form the emitter actually uses.
- **R3 — double failure:** if `runAll` *also* pushes an emitter-missing message while the check pushes on `undefined`, one defect reports twice. Keep the failure in exactly one layer — recommended: the check (see fork below).
- **R4 — silent-proof trap:** the bun-test lesson (`learnings/LESSONS.md` 2026-09-13) — `bun test <path>` without `./` runs zero tests green. All proof commands must use `./`-prefixed paths.
- **R5 — `runAll` cwd coupling:** `runAll(repoRoot)` resolves the emitter under `repoRoot` but reads specs from cwd; runAll-level tests must run from the repo root. Check-level asserts avoid this entirely.

## Simpler alternative

Narrowest possible patch: `/`(META_[A-Z0-9_]+):/g` plus keep the `undefined` skip. Rejected: it misses a future `'META_X'` quoted form, leaves the missing-file skip intact (criterion 3 unmet), and still can't pin the extracted set. The delta to the recommended fix is ~3 lines; take it.

Fork candidate for rebuttal: the missing-emitter failure could instead mirror the hook pattern — `runAll` pushes a path-named failure and the check requires a string parameter. I recommend against: the check-level failure fixes the defect for every caller, needs zero `runAll` diff, and the design's wording ("The `runAll` path reads the real file and fails when it is absent") is satisfied either way. Open to B's counter.

## Acceptance evidence → done-criteria

| Criterion | Proof |
|---|---|
| 1. Bogus code caught | Pre-fix test run red (old check `[]` on `META_H1_BOGUS` text); post-fix green with failure naming the code. Command: `bun test ./.claude/skills/test-verify/test/spec-contracts.test.ts`. |
| 2. Real pair passes, set pinned | `emittedMetaCodes(emitterSource)` toEqual literal list; real spec + real emitter → `[]`. |
| 3. Empty/missing emitter fails | Two new cases each shown failing pre-fix and passing post-fix. |
| 4a counts | Pre/post `bun test` summaries: test count up by the new cases, assertion count not down. |

Post-merge surface already covered by configured checks: `test:meta-content-coverage` runs this test file inside `framework:verify:core` (merge check `verify`), and `test:verify-spec-contracts` exercises `runAll` end-to-end.

## Read-first list

- `issues/open/skill-rewrite-tooling/emitter-crosscheck/brief.md`, `design.md`
- `.claude/skills/test-verify/scripts/verify-spec-contracts.ts` (`checkMetaContentCoverageSpec`, `runAll`)
- `.claude/skills/test-verify/test/spec-contracts.test.ts`
- `.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js` (`:27`, `:30`, `:44`)
- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` (spec under guard; H1 rows at `:96-97`, `:116-117`)
- `package.json` (`test:meta-content-coverage`, `test:verify-spec-contracts`, `framework:verify:core`)
- `docs/reference-index.md`, `learnings/LESSONS.md`
