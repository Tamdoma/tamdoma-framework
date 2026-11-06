# Review A: recipient-multiset

Base: `d3ea4ee1b0ca8b3644bfd2cc48c334eaf225d851` (post-refresh `AKROGON_BASE`)
Reviewed head: `7584b000eb182ec0b3671036a72924a3cd6d70b7`
Diff: 3 product files (+21/−16), 3 test files (+300/−6, plus the 3-line correction commit).

## Evidence

- `akrogon verify` on `7584b000e`: `green` (receipt written by the command; `cheap` ran and passed).
- Leaf proof logs re-read via `akrogon log`: `implement-update-tests-2` 62/0, `implement-provision-tests` 40/0, `implement-domain-tests` 53/0 — all on head.
- Plan-time red logs cited in `plan.md` exist and match the criteria they claim: `check-plan-red-update-tests` (7 new-case reds), `check-plan-red-provision-tests` (1), `check-plan-red-domain-tests` (import failure on missing `sameRecipients`), plus the two discarded violation runs per file (`dedupe-violation`, `coerce-violation`).
- `git status` clean; worktree contains only committed state.
- `git log` trailers: three `Test-Change` lines citing the added cases, one per touched test file, plus the correction commit's trailer citing the observed run.

## Judgment vs criteria

- C1: `remoteMismatches` now compares via `sameRecipients` (`update-run.ts:160`), so a reordered read-back yields zero misses → receipt save + intent removal. The mock PATCH reverses the stored form's `notificationEmails`, exercising exactly the incident path. Verified green.
- C2: reconcile path unchanged in structure; `sameIntentChange` (`update-run.ts:133`), `remoteMismatches` and `appliedMatches` all accept reorder-equal recipients, so both rerun orders reach the existing no-PATCH reconcile. `Object.assign(entry.applied, intentChange)` saves the rerun's own order — correction 3a confirmed (`intentChange` derives from `updateDelta(reconcile.prior, parsed.change)`, not `reconcile.change`).
- C3: receipt-at-intended branch fires under multiset equality; `removeIntent` only, receipt byte-identical — test asserts the file bytes, not just the parsed value.
- C4: `updateDelta` (`update-run.ts:181`) emits no `notificationEmails` for a pure reorder → the `Object.keys(delta).length > 0` guard short-circuits before `saveIntent`; no intent, no PATCH, `already-applied` info.
- C5: all four drift surfaces route through `sameRecipients` — `unrelatedDrift`/`diffApplied` on the non-reconcile path, `diffApplied` info on the reconcile path, `driftProblems` (via `diffApplied`, `settings.ts:79`) and the input-versus-applied check (`provision-run.ts:206`).
- C6: strictness preserved — `sameRecipients` requires array, equal length, all strings, equal sorted elements. Keep tests cover added/removed/changed/dup-count PATCH, dup-count intent-conflict, dup-count and non-list read-back mismatch, provision dup-count recipient-diff and non-list drift. Plan-time violation runs (dedupe-compare, scalar-coercion) demonstrated the keep cases go red on a wider compare.
- C7: `[...intended].sort()` / `[...actual].sort()` sort copies; receipt byte-identical in the C3 case, intent byte-identical under refusal, and the `never reorders its input lists` unit test. `toIntentChange` already spreads new arrays, so no aliasing concern.

## Code read

- `sameRecipients` (`settings.ts:48`): length check before element checks; `typeof` check before sort, so the string comparator is safe. Sparse-array inputs fail the length or element test — correct.
- `sameIntentChange`: `left` (stored intent, schema-validated array) keeps its `Array.isArray` guard; `right` (fresh request, always an array when defined) is the `unknown` side. Undefined-one-side still returns false → `intent-conflict` preserved.
- `appliedMatches`: `value` (intent field, `unknown`) is now the `actual` argument; receipt `notification_emails` is the `intended` side. Reorder-tolerant prior/intended matching is the criterion-3 requirement.
- `diffApplied`: `applied.notification_emails` as `intended`, `form.notificationEmails` (`unknown`) as `actual` — non-list values still drift via `sameRecipients`'s own array check.
- `sameStrings` fully removed; `grep` confirms zero remaining references.
- Six call sites routed through the one function; design exclusions respected — no schema, parser, wiring-proof or `.spec` change.

## Docs

`integrations/formspark/README.md` and `integrations/docs/*.md` describe commands and credentials; none claims recipient ordering. No documented behavior changed — one line, no AREA.md in the diff.

## Nits

- N1: C2 `test.each` carries `change` and `expected` columns equal per row; the third column adds nothing the input doesn't already state. Deferred: the assert still locks the receipt to the rerun's order; promoting evidence would be a stored order differing from the request.
- N2: `sameRecipients` sorts both lists per call (O(n log n), n ≤ 100). Deferred: called at most a few times per run.

## Findings

None blocking.

## Verdict

ready
