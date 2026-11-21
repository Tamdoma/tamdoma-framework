# Review A — progression-field-write

Base: `3695f13851` (origin/main at review start). Reviewed head: `7b2c0e077b39f96dbbe730462b4aab07526474a4`.
Diff: `hook-state-checkpoint.ts` (flowDepthDelta + upsertProgressionField rewrite + advance/rewind routing) and `progression-field-write.test.ts` (new test file + trap-window assertion).

## Verification evidence

- `check-pf-write-fix-1795207592641-288651.log` — leaf test file, 9 pass / 0 fail (after final test-file edit).
- `check-pf-write-adjacent-1795208342753-905013.log` — 12 files touching hook-state-checkpoint, 321 pass / 0 fail.
- `check-pf-write-verify-1795208372018-925208.log` — `hooks:typecheck` + `hooks:verify-mojibake` clean.
- `check-pf-write-lint-1795208546472-1002655.log` — 9/9 after the lint fix.
- `akrogon verify` → green receipt on `7b2c0e07`.
- Base-red evidence: `check-pf-write-base-1795207309601-77174.log` (5 fail); E1/E2/E3 temp breaks each red as designed, reverted.

## Findings

### F1 — pending blank/comment lines are dropped at end of frontmatter (Fix)

In `upsertProgressionField`, when `replacing` is still armed at end of input, lines held in `pending` are silently dropped: they were never pushed to `out`, and nothing after the loop emits them. Plan D2 states the contract: pending lines "are emitted byte-identical when the next substantive line ends the value … **or at end of frontmatter**."

Realistic source: a workspace `state.md` whose frontmatter ends with a comment or blank line after the last field a writer touches — e.g. `blocked: false\n# note\n` or `selection_log: []\n\n`. Any of the four writers (advance, rewind, reconcile, entry) then eats the trailing lines on every write. Consequence today: silent byte-loss of a trailing comment/blank on every transition — small but real data divergence, and a direct break of the stated extent contract. Hits done-criterion 2 (a comment and a blank line placed directly after each field a writer replaces survive byte-identical): at the end-of-frontmatter position they do not.

Code: the loop ends with `replacing == true` and `pending` non-empty; the old splice was removed but no emit was added. One-line repair: after the loop, `for (const p of pending) out.push(p);` (no `replacing` guard needed — `pending` is only populated while armed).

Coverage gap, same finding: the criterion-2 tests place traps after every written field but never at the end-of-frontmatter position — a state ending `blocked: false\n# trap\n\n"q": x\nhk: v` with the writer on `blocked` would have caught this.

### N1 — single-quote mid-scalar opens a quote span in `flowDepthDelta` (Nit)

`flowDepthDelta` treats any `'` as opening a quoted span, even mid-token (`key: d'arc`); YAML treats a mid-token `'` in a plain scalar as literal, so a following `[`/`]` on the same key line would be mis-counted and the old-value extent would end early (a real multi-line value would leak a line). Not reachable today: the four writers' managed fields take slug-like scalars without quotes, so no key line can carry this shape. Evidence to promote: a writer accepting a phase name with a quote, or managed fields gaining a quoted scalar.

### N2 — `expectTrapsAfterKey` window assumes single binding (Nit)

The `blueprint_bindings` trap-window finds `  network_id:` and checks the next four lines. With two or more bindings the rendered block has extra data lines and the window would slide — the assertion would read the wrong four lines. Only `network_id` is bound in this test today, so nothing fails; flagged as test-brittleness, not a defect.

### N3 — no `implementation/report.md` (Nit)

The pass produced run-check logs and the green verify receipt but no `report.md`; evidence is traceable from the logs and the commit message, so the gap is not material to correctness or verification. Noted for completeness.

## Other checks

- **Docs**: no AREA.md or doc asserts the old unanchored-replace or continuation-drop behavior (plan D6 re-verified); only the `upsertProgressionField` comment changed, matching new state. No documented behavior changed other than the intended one.
- **Test-Change trailer**: `.claude/hooks/tests/progression-field-write.test.ts` cites the bindings multi-line-window reason — correct source.
- **Proof recency**: the green leaf run (`check-pf-write-fix-1795207592641`) and the post-lint rerun (`check-pf-write-lint-1795208546472`) both postdate the latest edits to test and production code.
- **Count/grants**: no paid or live operations; run-check logs only.
- **Abandoned captures**: two timed-out full-suite captures were cleared with `cleared-<run>.md` notes before this review.
- **Red-check judgment**: no red unrelated to the leaf's diff appeared.

## Verdict

`fix` — F1 is a contract-breaking byte-loss at end-of-frontmatter, directly violating criterion 2 and plan D2's stated extent.
