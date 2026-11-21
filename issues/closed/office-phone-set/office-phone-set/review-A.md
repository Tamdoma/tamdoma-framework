# Review A: office-phone-set

Base `008cc39638`, reviewed head `289ff07cc43d3c54be444823b35c6ccdeece7db4`.

## Diff reviewed

- `check-candidate-bindings.js`: `--business` flag + record read through `resolveDeclaredArtifact`/`readGbpProfiles`, `businessContact.phones` (D2, D3).
- `candidate-binding.js`: phone side of `contact-mismatch` is set membership; `expected=` joins the set, deduped record-order-then-`--phone` (D4).
- `composition-validator.md`: `business_data_path` top-level `required`, Input-table row, `--business <business_data_path>` on both Gate 13 command lines, bullet split (D5).
- Planned tests: 5 fixture cases, spec-root fixture, `office-phone-set.test.ts`, criterion-4 draft case, flag forwarding; A's corrections (env `.spec` suffix, component-map depth, `offer_slug: PROJECT`, landing staging) each carry `Test-Change:` trailers with worker-mismatch or plan-D6 citations.

## Criteria check

- C1 union: `office-phone-union`/`-mismatch`/`-no-flag` green on `check c12-fixtures: 0`; set order and `expected=` strings match the pinned text; a record-only impl fails `office-phone-no-flag`.
- C2 absent/null/malformed: existing phone cases unchanged and green; `office-phone-null-skip` and `office-phone-malformed` (halt names `facts/gbp-profiles.yaml`) green.
- C3 spec-root: `check c3-specroot: 0`, 20 pass, discriminator test proves record arms the rule (exit 0 without it).
- C4 draft: `check c4-draft: 0`, 263 pass; `business_data_path === '/.spec/shared/business/'` source `shared_business` on all 4 blueprints; no blueprint rows needed (P3 conditional satisfied); `skill-dependencies.yaml` untouched.
- C5 spine replay: `check c5-spine: 0`, 110 pass.
- `akrogon verify` on the committed head: `verify leaf 289ff07cc43d3c54be444823b35c6ccdeece7db4: green`.
- Proof freshness: criterion proofs ran on the tree content now committed as `289ff07cc` (proofs ran after the test-fix edits, before the commit; `git status` was otherwise clean). Receipt exists.

## Code judgment

- `check-extracted-entries.js` (the only other `checkBinding` caller) passes no `businessContact` — untouched path confirmed.
- `BusinessFactsError instanceof` + `halt('INVALID_INPUT', error.message)` keeps the reader's file-naming message; `factsFileExists` guard means absent dir/file never reaches the reader (no `MISSING_BUSINESS_DATA`). Matches brief.
- Email path refactored to single-member array — behavior identical (`expected.join(',')` reproduces old string).
- Blank-string record phones filtered at both layers; dedup preserves first occurrence.
- `learnings/` untouched; no AREA.md in the diff.

## Documented behavior

No `AREA.md` or index docs in the diff. Gate 13 prose updated where the flag changed; the recordings mentioning `--phone` are intentionally stale (plan D7, re-record leaf owns them). One doc wording concern below as N1.

## Findings

### Nits

- **N1 — "Absent flags skip contact checks" understates the new path.** `composition-validator.md` Gate 13 bullet ends with that sentence, unchanged from before, but with `--business <business_data_path>` always passed by both commands, a finding can appear with zero `--phone`/`--email` flags present. Consequence today: a validator agent triaging an unexpected `contact-mismatch` may wrongly assume omitted contact flags mean no phone check ran and mis-route the finding. Deferred because the command line itself carries `--business`, so the check's authority is visible; evidence promoting it to a Fix is an agent actually dismissing a real phone finding on that basis.

No Fixes. No operator actions. No uncovered live proofs in the plan — `check.review` launches none; all criterion proofs are static-CLI/draft runs already green.

## Verdict

`nits`
