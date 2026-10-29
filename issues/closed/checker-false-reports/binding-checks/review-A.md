# Review A: binding-checks

Base `565f50ed0`, reviewed head `9567d1356` (commits `85c7e6a26` tests,
`9567d1356` fix). Initial review, blind of B.

## Evidence

Diff: 24 files, +329/−10. Product code: `candidate-binding.js`
(`EXTERNAL_SCHEME` gains `:\S` and is exported; `propValues` misfit loop gated on
`propBound[prop].kind === 'literal'`) and `check-extracted-entries.js`
(`EXTERNAL_SCHEME_RE` deleted, export destructured, both uses switched). The rest
is the planned test commit and two test-expectation corrections, each carrying a
`Test-Change` trailer citing its source.

Per-criterion proof (from `implementation/report.md`, spot-checked against the
kept logs):

- C1 `check c1-colon-literals: 0`, `check c1c5-extraction-fixtures: 0` — the
  `colon-prose` fixture reproduces `unresolved-ref heading=Dvojnica: muhara` on
  base (`check plan-c1c5-fixtures: 1`) and passes after.
- C2 `check c2-scheme-boundary: 0` — `ftp:files` and `Dvojnica: muhara` on
  `ctaHref` still `unresolved-ref`; unsafe/supported destination sets unchanged.
- C3 `check c3-single-scheme: 0` — export exists; no own scheme regex remains.
- C4 `check c4-ref-shape-skip: 0` — refs to object/array-itemFields/number/
  boolean props emit nothing; dangling ref still `unresolved-ref`; undeclared
  ref prop still `props-misfit` (membership loop untouched, existing case green).
- C5 `check c5-literal-misfits: 0` — literal wrong shapes still report;
  `object-prop` fixture's string-for-object leg fails with `props-misfit season`.
- Whole spine file `check c-all-spine: 0` — 99/99 (base was 97/2, both new reds).
- `akrogon verify`: `verify leaf 9567d13560fd9623c13e45d5412ca8e765d12e2a: green`.

Judgments:

- The misfit gate sits on the `propValues` loop only; membership
  (`bindingProps`/`shown` vs Props) and dangling-ref paths are outside it —
  matches D2 and the criteria exactly.
- `leafTargetVerdict`/`checkLeafTargets` semantics are identical to the deleted
  local copy; only the definition site moved (both were `:\S` already in the
  extraction file).
- `refValueResolves` behavior is unchanged for every reachable class: real
  schemes still match `:\S`, "Dvojnica: muhara" was `bad` through the not-`/`
  route check both before and after.
- The `165-anchor-comment` correction is legitimate: `anchor: service-area` is
  "Word: text" prose under criterion 1, and the #165 defect stays proven by
  `unbound-unit intro#paragraph-1`.
- Docs: no `AREA.md` exists under either skill; `composition-validator.md`'s
  finding-rule list and `contracts.md` scheme-safety lines still describe the
  unchanged rules. No documented behavior changed.

## Findings

### N1 (Nit)

`leafTargetVerdict`/`checkLeafTargets` still hold their own `PLACEHOLDER_TOKENS`,
`PLACEHOLDER_HOSTS` and host-extraction copies that mirror `isPlaceholderTarget`
and `normalizeRouteValue` in `candidate-binding.js`. Reproduction: the same
two-copies mechanism that produced #448 — a placeholder or host rule changed in
one copy would diverge verdicts between composition-time and extraction-time
checks. Deferred because the locked design scopes unification to the scheme
rule only and today both copies agree, so no wrong verdict exists today.
Promotion evidence: a real composition or extraction run reporting a
placeholder-target verdict the other stage misses (the #288→#448 pattern),
or a leaf chartered to unify target-verdict rules.

## Verdict

`nits` — one deferred-duplication nit; all five done-criteria carry green proofs
on the reviewed head and the verify receipt is green.
