# Brief 1 — emitter-crosscheck unit U1

## 1. Goal

Repair the dead emitter cross-check in `checkMetaContentCoverageSpec` (`.claude/skills/test-verify/scripts/verify-spec-contracts.ts`) and add its regression tests (`spec-contracts.test.ts`). Plan decisions D1–D6, binding:

- D1 extraction pattern `/\.push\(\s*([`'"])(META_[A-Z0-9_]+)(?=:|\1)/g`, capture group 2.
- D2 one shared `export function emittedMetaCodes(source: string): string[]` returning sorted unique codes, used by the check and pinned by the test.
- D3 `emitterSource` stays `string | undefined`; `undefined` pushes a failure and an extracted set of size 0 pushes a failure. `runAll` body unchanged — `readOr(emitterPath)` already passes `undefined` on a missing file. Exactly one failure site.
- D4 counterexamples are literal emitter text passed to the checker; `verify-h1-meta-content.js` and `meta-content-coverage.md` are never edited.
- D5 all test additions inside the `meta-content-coverage spec contract` and `runAll` describes only.
- D6 a required `runAll` missing-file regression through a temp-dir fixture (see step 3).

## 2. Acceptance criteria

1. `checkMetaContentCoverageSpec(realSpec, emitterTextWith('findings.push(`META_H1_BOGUS:${x}`);'))` returns a failure containing the string `META_H1_BOGUS`.
2. `checkMetaContentCoverageSpec(realSpec, realEmitter)` returns `[]` and `emittedMetaCodes(realEmitter)` equals `['META_H1_DUPLICATE', 'META_H1_EMPTY']`.
3. `checkMetaContentCoverageSpec(realSpec, 'const x = 1;')` and `checkMetaContentCoverageSpec(realSpec, undefined)` each return non-empty failures; `runAll(tempRoot)` where tempRoot has a copy of the real hook and no emitter returns a failure mentioning the emitter.
4. `emittedMetaCodes` sees a code pushed in backtick or single-quote form (with `:payload` or bare closing quote) but does NOT see a non-pushed quoted string (`const note = 'META_H1_BOGUS:';`).
5. Removing the H1 FAIL declaration line AND its repairs row together leaves a failure naming `META_H1_EMPTY` (proves the cross-check fires independent of fail/repair consistency).
6. Every pre-existing test is unchanged and still green.

## 3. Read-first list

- `ponytail.md` in the implement-issue skill folder.
- `verify-spec-contracts.ts` — `checkMetaContentCoverageSpec` at ~`:116-146`, `runAll` at ~`:170-190`. Pattern to copy: the missing-hook branch in `runAll` and the `Set`-based extraction loops.
- `spec-contracts.test.ts` — meta-content describe ~`:60-82`, runAll describe at bottom, `emitterSource` const at top.
- `verify-h1-meta-content.js` (`:27`, `:30` push forms; `:44` `H1_META_CONTENT_FIXTURE_ROOT` trap).

## 4. Change list and needed interfaces

Owned paths (both committed in one commit):

- `.claude/skills/test-verify/scripts/verify-spec-contracts.ts`: add the `emittedMetaCodes` export + shared pattern constant; rewrite the `emitterSource` block (~`:141-146`) to D1–D3 shape. Nothing else in the file changes. `runAll` body untouched.
- `.claude/skills/test-verify/test/spec-contracts.test.ts`: new tests inside the two existing describes; import `emittedMetaCodes`; `mkdtempSync`/`writeFileSync`/`mkdirSync`/`rmSync` from `node:fs`, `tmpdir` from `node:os`, `join` from `node:path` for the D6 fixture.

Interfaces: `emittedMetaCodes(source: string): string[]`; `checkMetaContentCoverageSpec(spec: string, emitterSource?: string): string[]`; `runAll(repoRoot = '.'): string[]` (unchanged signature; resolves the emitter under `repoRoot` but reads specs from cwd — run from the checkout root).

Prerequisite: none (single unit, one wave).

## 5. Do-not, reasons and exceptions

- Do NOT edit `verify-h1-meta-content.js` or `meta-content-coverage.md` — not owned; counterexamples are text parameters.
- Do NOT add a second emitter failure inside `runAll` — D3 puts the failure in the check only; a second site double-reports.
- Do NOT change or weaken any existing test or assertion — protected text 4a; counts must grow, never shrink.
- Do NOT add files, dependencies, doc edits, or AST parsing — lexical match is the locked scope.
- Do NOT change the signature `emitterSource?: string` — D1 of the settled debate keeps the check-level failure.
- Return a mismatch with evidence instead of widening scope or changing an interface; the exception is a revised brief from the plan author.

Restated: exclusions are not obstacles to route around; anything that conflicts with them is a mismatch, not a fix.

## 6. Ordered steps

Run everything from the worktree root; every `bun test` path needs a `./` prefix.

1. **Red-first tests:** add the criterion-1, -3 (check-level only: code-free text, `undefined`), -4 and -5 tests. Do NOT yet add the `emittedMetaCodes` import, the inventory test, or the D6 runAll test. Run `bun test ./.claude/skills/test-verify/test/spec-contracts.test.ts` before any source edit; capture the output showing the new tests red (the old check returns `[]` on every case) and the 17 pre-existing tests green. Paste this output in the report — it is the 4a "old test passes falsely" leg and the fail-before proof.
2. **Checker edit:** add `emittedMetaCodes` + pattern constant; rewrite the emitter block per D1–D3. Failure message wording is yours but must name the absent input (e.g., emitter source unreadable / no META_ codes found).
3. **Post-fix tests:** add the `emittedMetaCodes` import + inventory assertion (criterion 2) and the D6 `runAll` test: `mkdtempSync` temp root → copy `.claude/hooks/infrastructure/operator-invariants.ts` into the matching temp path → `runAll(tempRoot)` → assert `.some(f => f.includes('emitter'))` (hook copy keeps hook readable, isolating the emitter failure) → `rmSync` in `finally` (no return in the `finally`). `runAll()` real-repo test still asserts `[]`.
4. **Verify:** rerun `bun test ./.claude/skills/test-verify/test/spec-contracts.test.ts` — all green; paste the bun summary (tests count must exceed 17, expects exceed 19).
5. **Commit** both files in one commit; the message ends with a `Test-Change: .claude/skills/test-verify/test/spec-contracts.test.ts added emitter cross-check cases (bogus code, code-free, undefined, non-pushed, paired removal, runAll missing-file, pinned inventory); no existing expectation changed` trailer in the final trailer block.

Advisory size: 2 files, under ~40 turns.

## 7. Commands

```
: "${AKROGON_BASE:=852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c}" && bun run hooks:parity && bun run contracts:verify
```

If `bun` import resolution fails in the fresh worktree, run `bun install` first (frozen lockfile is fine).

## 8. Done-when, evidence and report

Done when: all acceptance criteria hold, the step-1 red output and step-4 green summary are pasted, and the commit exists with the `Test-Change:` trailer. `bun run hooks:parity` + `bun run contracts:verify` pass (note: these are unrelated hook checks; a failure with no cause in your diff is reported, not repaired).

Changed files and reasons: <paths and why>
Tests run: <commands and results, including the pasted pre-fix red output and post-fix bun summary with counts>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
