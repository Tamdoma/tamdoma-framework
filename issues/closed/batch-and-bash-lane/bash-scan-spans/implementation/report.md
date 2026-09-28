# Implementation report: bash-scan-spans

## Changed files and reasons

- `.claude/hooks/infrastructure/browser-policy.ts`: added `ShellSegmentSpan`
  (`{text, separator}`) and `splitShellSegmentsWithSpans`, which records each
  segment's separator and tracks `<(...)` / `>(...)` nesting via the existing
  depth counter (exact two-char match at depth 0). `splitShellSegments` is now
  a string projection over it, so existing callers keep their input.
- `.claude/hooks/validation/classify-spec-bash-mutation.ts`: deleted
  `shellSeparators` (the #43 throw site); `hasPipeConnectedInterpreter` reads
  recorded separators; `splitAdditionalSegments` propagates parent spans.
- `.claude/hooks/tests/classify-spec-bash-mutation.test.ts` (new): criteria
  1-3 regression tests.
- `.claude/hooks/checksums.json`: surgical update of the 3 leaf entries only,
  using the generator's own exported `generateChecksum` (see brief-3 r1 note:
  base file is stale with 16 unrelated drifted entries; full regen would have
  committed unrelated changes).

## Commands run with pasted results

Worker 1 (source, brief-1):
- C1 red before change: `TypeError: null is not an object
  (evaluating 'command.slice(offset).match(...)[0]')` at shellSeparators:786.
- C1 green after: `{"allowed":true}` for `comm <(ls | sort) && ls .spec/x`.
- C2 byte-identity harness (old vs new projection, corpus + 20k fuzz inputs
  without `<(`/`>(`): `compared: 19205 mismatches: 0`.
- `bun run hooks:typecheck`: clean. Targeted suites: browser-policy 7/7,
  write-lane-reachability 39/39, integration-write-non-canonical 12/12.

Worker 2 (tests, brief-2):
- Fail-first via stash: new C1 test throws at shellSeparators:786 on pre-fix
  code; green after pop.
- New file 3/3; browser-policy 7/7, browser-path-policy 5/5,
  integration-write-non-canonical 12/12, write-lane-reachability 39/39.
- Observed C1 verdicts: `comm <(ls | sort) && ls .spec/x` -> allowed true;
  guarded `<(...)` and `$(...)` variants -> allowed false, spec-bash-write
  (locked guarded-substitution rule, per plan).

Worker 3 (checksums, brief-3 r1 after mismatch):
- Mismatch: full regen touched 19 entries (16 upstream drift); B revised to
  surgical 3-entry update. Diff shows only the 3 leaf hashes changed,
  `_generated`/`_version`/others byte-identical.
- Typecheck clean; 5 targeted suites 66 pass / 0 fail.

B full verification (after final worker):
- `bun run hooks:verify`: exit 0, 0 fail (typecheck, state-fixtures
  typecheck, selftest, parity, library/mojibake scans, image-prop-wiring).
- `bun run contracts:verify`: exit 0 (`contracts: ok`, pre-existing warns
  in test-audit-backlink-portfolio only).

## Base and committed head

- Base: `e1239972329b38c00aa8e99f4e6366e7cafcad5c`
- Head: `595777c79` on branch `bash-scan-spans` (4 files, +82/-43)

## Known limitations

- Plan's open limitation stands: genuinely unterminated `$(`, `${`,
  backtick, or `<(` input still truncates `splitAdditionalSegments` scanning
  at the bad fragment; spans make that path crash-immune but the tail stays
  unscanned. Out of scope.
- `.claude/hooks/checksums.json` remains stale for 16 unrelated entries
  drifted upstream of this leaf; left untouched for their owners.

## Unverified criteria

None. Brief criteria 1-5 all verified: C1 no-throw result objects, C2
`allowed: false` on guarded write, C3 `spec-bash-write-unresolved` pinned,
C4 existing suites unmodified and green, C5 typecheck + verify green.
