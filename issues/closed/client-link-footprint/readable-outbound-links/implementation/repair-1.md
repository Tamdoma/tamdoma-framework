# Brief R1: check.fix round 1 (F1 + safe nits)

## 1. Goal

Repair review findings without weakening criteria: F1 (both reviews: numberless
fact bindings rejected), review-B N1 (unused import), review-A N1
(relative-target exemption), review-A N3 (stale comments). Refines plan D13.

## 2. Numbered acceptance criteria

- AR1.1: a binding with `dossier_ref.kind: "fact"` naming a real dossier fact with
  matching `source_url`/`observed_at` resolves even when the fact claim contains no
  digits; it covers no number in sentence scanning. Regression tests: the
  "EPA-certified technicians" profile-linked case and the "Family owned and
  operated" null-profile website-form case from the two reviews both pass; unknown
  fact key/provenance still throws `CLAIM_BINDING_UNKNOWN_FACT`.
- AR1.2: `PROVIDER_LINK_WRONG_TARGET` fires only for `^https?://` targets; an anchor
  naming a provider with a relative target (e.g. `[Alpha Services](/alpha-review)`)
  passes. Test pinned.
- AR1.3: `CLAIM_CHECK_KIND` unused import removed from `verify-network.ts`; the
  `EMPTY_GEOGRAPHY` comments in `assemble-page.ts` and `verify-network.ts` describe
  the actual `provider_context ?? EMPTY_GEOGRAPHY` behavior.
- AR1.4: every test that passed at lane head still passes (except tests pinning the
  exact F1/N1 old behavior, which are updated to the corrected behavior with the
  reason recorded); section 7 passes.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`
  (`resolveBinding`, `PROVIDER_LINK_WRONG_TARGET` check)
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` (comment only)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (import only)
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (smallest diff, no new
  abstractions)

## 4. Change list and needed interfaces

Files owned: `content-weaver-contract.ts`, `assemble-page.ts` (one comment),
`verify-network.ts` (one import line),
`test/content-weaver-contract.test.ts`,
`test/review-page-contracts.test.ts` (only if it pins the old behavior).

- F1 fix: delete the `if (numbers.length === 0) fail()` in the fact branch of
  `resolveBinding`; keep the fact-exists and provenance checks. Nothing else in the
  validator changes.
- N1 fix: guard the `mentioned.length > 0` throw with a `^https?://` test on
  `link.target` (footer targets are absolute URLs and keep existing behavior).
- No prerequisites; lane head has U1-U6 landed.

## 5. Do-not, reasons and exceptions

- Do not implement review-A N2 (anchor URL scanning) or N4 (schema title): B
  deferred both with recorded reasons; inventing the behavior here exceeds repair.
  Exception: none.
- Do not change validator behavior beyond AR1.1/AR1.2: repair scope is fixed.
  Exception: none.
- Do not weaken or delete passing tests except those pinning the corrected F1/N1
  behavior, each recorded with its reason. Exception: none.
- Do not change scope or an interface on conflict: return a mismatch with evidence
  to the plan author instead. Exception: a revised brief from B authorizing it.
- Restated: F1 plus the three named nits only, no N2/N4, no test weakening, and
  mismatch rather than rescoping.

## 6. Ordered steps

1. Failing regression tests first (AR1.1, AR1.2); show red.
2. Contract edits (AR1.1, AR1.2); show green.
3. Import plus comments (AR1.3).
4. Owned-test pass (AR1.4), then section 7, then reread section 8 and fill the report.

Advisory size: about 5 files and under 15 turns; work clearly beyond it returns a
mismatch with evidence, not a hard cutoff.

## 7. Commands

From the worktree root, after `bun install`:

```bash
export AKROGON_BASE=58f3701efdbd29ea2381cf6e6d6c6d02b16350a9
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted checks (with `./` prefix): `bun test` on the two owned test files.
Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when AR1.1-AR1.4 hold with red/green evidence and section 7 passes. Commit only
owned paths in the worktree and return the commit ID with pasted command results.
Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
