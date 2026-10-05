# Review A: emitter-crosscheck

**Base:** `852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c` · **Reviewed head:** `7e450022b`
**Diff:** `verify-spec-contracts.ts` +17/-6, `spec-contracts.test.ts` +56/-0. Commit carries the `Test-Change:` trailer correctly naming added cases and unchanged expectations.

## What the diff does (verified against D1–D6)

- D1 pattern `/\.push\(\s*([`'"])(META_[A-Z0-9_]+)(?=:|\1)/g` capture 2 — exact; `\1` backreference inside the lookahead is correct (requires matching closing quote or `:`); the `H1_META_CONTENT_FIXTURE_ROOT` trap at emitter `:44` is excluded by the quote boundary.
- D2 `emittedMetaCodes` exported, sorted-unique, shared with the check; test pins `['META_H1_DUPLICATE', 'META_H1_EMPTY']`.
- D3 `undefined`/empty extraction → single failure (`emitter source is unreadable or pushes no META_ codes`); `runAll` body untouched; one failure site only — no double report.
- D4 counterexamples are literal text; emitter and spec untouched in the diff.
- D5 additions confined to the `meta-content-coverage` and `runAll` describes.
- D6 temp-root `runAll` test present: hook copied, emitter absent, cleanup in `finally` (no return).

## Verification evidence

- `bun test ./.claude/skills/test-verify/test/` on the lane: `30 pass / 0 fail / 40 expect() calls`.
- `bun run test:verify-spec-contracts`: `all checks passed`.
- `test_changed` (`hooks:parity` + `contracts:verify`): `contracts: ok`, parity green.
- Red-first evidence in report/transcript: 5 new tests red on the old checker (it returned `[]` on bogus, code-free, undefined, single-quote push, and paired removal).
- Missing-file leg I verified directly at base: extracted `verify-spec-contracts.ts` at `852bf22ef`, ran `runAll(tempRootWithHookNoEmitter)` under `bun` → `runAll failures: []`, `emitter failure present: false`. The criterion-3 literal missing-file case was therefore a silent pass pre-fix, and is green post-fix via the D6 test. (Probe ran in `$TMPDIR`; nothing committed.)
- Paired-removal test logic verified: spec regexes extract `META_H1_EMPTY`/`META_H1_DUPLICATE` (matchAll stops at `:`), so removing both H1 rows keeps fail/repair consistent while the emitter still pushes `META_H1_EMPTY` — the cross-check alone catches it. Exercises non-redundancy as designed.

## Doc surfaces

No `AREA.md` in the diff; `spec-contract`/`emitter` grep across `test-verify` skill docs hits only an unrelated `redirect-continuity.md` line. One line: no documented behavior changed.

## Findings

**N1 (Nit)** — `'a quoted but non-pushed META_ code is not seen'` asserts the failure list lacks `META_H1_BOGUS` rather than asserting `emittedMetaCodes("const note = 'META_H1_BOGUS:';")` is `[]`. Deferred: the current form already fails if the pattern over-matches, so the guarding property holds; would promote only if the check were refactored so a non-failure-path extraction escaped the assertion.

**N2 (Nit)** — `implementation/report.md` omits wall time for the `checks` command (plan sized it minutes; observed seconds). Not material: commands, exit status and results are pasted. Would promote only if a reviewer needed the duration to judge a sized command.

No Fixes. Every done-criterion has a catching test; no realistic-source defect found; no doc drift; trailer rule satisfied.

## Re-check after check.fix (2026-10-05)

The check.fix repair produced **no code diff** — the merge-check red was an orphaned-process `.temp` race, resolved by killing the orphans and rerunning. Reviewed head unchanged at `7e450022b`; the entire prior review stands verbatim. New evidence since: base `framework:verify` at `852bf22ef` green (fast 123s / core 1789s, zero nonzero exits) and lane `framework:verify` green (fast 127s / core 1784s) — logs in `implementation/merge-repair/`. The previously red merge check is therefore green with no defect found.

Verdict unchanged: `nits`. N1 and N2 stand; no repair-introduced defects to add (no repair diff exists).

## Verdict

`nits` — two deferred items above, reaffirmed on re-check of unchanged head `7e450022b`.
