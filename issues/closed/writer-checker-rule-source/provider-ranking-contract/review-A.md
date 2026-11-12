# Review A — provider-ranking-contract

Base: `cd21483bd5` (origin/main after the mid-pass refresh). Reviewed head:
`82dbcb9436fa` (9 commits). Reviewed blind; no contact with slot B.

## Scope reviewed

- `implementation/report.md` and the four worker reports + run-check logs.
- Product diff: `provider-ranking.ts` (new), `build-providers.ts` (+3/−50),
  `generate-sitemap.ts` (+4/−19), `content-weaver-contract.ts` (+3/−15).
- Test diff: `provider-ranking.test.ts` (new), `provider-contract.test.ts`
  (new), `build-providers.test.ts` (+3 rows +1 test), `verify-network.test.ts`
  (chain describe + import/cwd fixes), `assemble-page.test.ts` (T10 describe).

## Product review

- `provider-ranking.ts` is a verbatim move of the producer's
  `compareRanked`/`expectedEvidenceProviders` plus `checkProviderRanking`
  following the producer's own check order (unknown → duplicate → membership
  → non-finite → order-dups → permutation → sorted-equality). Confirmed
  against the pre-diff producer source.
- All three callers make exactly one call: build-providers.ts:249,
  generate-sitemap.ts:493, content-weaver-contract.ts:601. Old copies fully
  deleted (`sortedByValue`, `orderedValues`, `nullCriterion`,
  `expectedEvidenceProviders`, `missing/extra evidence entry` texts all
  gone). Grep confirms no fourth copy; remaining `ranking.evidence` reads
  are consumers of the validated dossier (`resolveBinding` binding lookup,
  dossier-number/category-total sets), not rule restatements.
- Preserved surfaces verified in the diff: sitemap keeps
  `nullCriterionAllowed` + both `null <criterion>` reasons byte-identical,
  drawable filter, permutation/client/pool checks; producer keeps
  permutation, name-uniqueness, `CLIENT_NOT_RANKABLE`; loader keeps shape
  and permutation checks; `resolveBinding` untouched.
- Failure envelopes unchanged: `HaltError`/`schemaInvalid`,
  `SitemapGenerationError` with reason in `details`,
  `providersInvalid(cause)`. Code strings (`PROVIDERS_SCHEMA_INVALID`)
  intact; the `/PROVIDERS_SCHEMA_INVALID/` consumer in negative-suite.ts
  still matches.
- One new refusal class vs the base producer: non-finite evidence value.
  Named consequence, tested, and consistent with the sitemap's prior
  `Number.isFinite` clause — the rule now holds it once.

## Test review

- Spec-first reds were recorded at base before product code; the chain
  test's red was reproduced verbatim (`missing evidence entry`).
- T5 proves single-definition both directions through `spyOn` on the module
  namespace (plan D9's recorded fallback; `mock.module` stub persistence on
  bun 1.4.4 is documented in the test comment and report).
- T3's per-leg assertions isolate divergences; the unrankable-entry and
  non-finite cases each hit a different base copy — good rule-shape proof.
- T6 pins the criterion-6 reason byte-equal; T10 covers both refusal
  bindings plus the honest unrated item.
- My two test-only corrections (spyOn/details.reason and the
  cwd-capture-before-activateRunRoot fix) are test-machinery fixes under the
  wrong-expectation exception, committed with `Test-Change:` trailers; the
  duplicate-import removal after the rebase is a mechanical lint repair.
  No existing expectation was weakened or deleted.

## Doc / AREA.md / index check

- No `AREA.md` in the diff; the changed-behavior docs read:
  `arch-discover-providers/SKILL.md` line 30 correctly kept (D8 — it
  describes operator-override input, not the dossier rule); `.claude/skills/
  AREA.md` lists select key files and `ranked-window.ts` is not catalogued
  there either, so no pointer owed for `provider-ranking.ts`. No documented
  behavior claim is contradicted.

## Verification evidence

- Full plan batch: 525 pass / 0 fail on head `6e80eddbdf`; the one file
  changed after (`verify-network.test.ts`, import removal) re-proven at
  160 pass / 0 fail on `82dbcb9436`.
- `bun run hooks:typecheck` clean. `akrogon verify` on `82dbcb9436` → green
  (receipt written); earlier cheap rerun red was the `noRedeclare` from the
  rebase collision, fixed in `82dbcb943`.
- Single-definition grep: `checkProviderRanking(` at exactly the three call
  sites plus its definition; `compareRanked` defined only in the library.

## Findings

### Nits

- **N1 — A's two integration runs bypassed the plan's `akrogon run-check`
  command form.** The 525-file batch and the 160-run on
  `verify-network.test.ts` ran as bare `bun test`, so no kept log exists for
  them (worker legs used `run-check`; `akrogon verify` wrote its own
  receipt). Concern: audit trail gap only — results are real, stated with
  head SHAs in `report.md`, and trivially rerunnable. Deferred: not wrong
  behavior, not a missing test, and every planned command's semantics were
  satisfied; promotion evidence would be a requirement that every A-side
  run must produce a kept log.

### Fixes

None.

## Verdict

`nits` — all seven done-criteria have green proof on the committed head,
the diff is the plan's shape, and no defect or contract break was found.
