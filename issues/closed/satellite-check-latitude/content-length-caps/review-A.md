# Review A: content-length-caps

- Base: `9586d0127b55be1265cdbf773f6be505c2474ed0` (`add issues`, == `origin/main`)
- Reviewed head: `d57fabf6df4e4d0f392592176ac31e69b282e465`
- Diff: 13 files — 2 scripts, 2 schemas, 5 instruction/doc files, 4 test files. Matches plan.md's owned-surfaces list exactly; nothing outside it.

## Criterion check against the diff

1. **meta_description cap gone, non-empty kept**: `assemble-page.ts:399` and `verify-network.ts:526` now test only `typeof !== 'string' || length === 0`. Both schemas keep `type: string, minLength: 1`, `maxLength` deleted. Kept failure still fires for empty/missing.
2. **disclaimer count cap gone, presence+hash kept**: `disclaimer_sentence_count` block deleted (no other reference exists repo-wide); `disclaimer_sentence_absent`, `disclaimer_body_sha256_mismatch`, and `dependentRequired` unchanged. `disclaimer_sentences.maxItems` deleted.
3. **instructions match checkers**: `repair-links/paragraphs/review.md` now say `(non-empty)`; `disclaimer-instruction.md` states verbatim presence + hash, no count; `SKILL.md` route table no longer claims a one-sentence limit. Repo-wide grep for `180`, `at most one ... disclaimer`, `disclaimer_sentence_count` outside tests: zero hits. Page-kind files only point at the shared instruction (no restatement needed).

## Tests vs criteria

- `assemble-page.test.ts`: >180 description assembles (195-char fixture with length assertion), empty + missing refuse, two verbatim marked sentences assemble, absent/hash refusals kept. Repins the old refusal test to the new contract — cited by the brief's criterion 2, valid.
- `verify-network.test.ts`: long description verifies clean; empty and absent flag `meta_description_missing_or_invalid`. `metaDescription` option added to `writeEvidence`.
- `content-batch-schemas.test.ts`: >180 accepted, two sentences accepted, missing hash still rejected.
- `topic-fact-docs.test.ts`: scans all instruction surfaces for both caps.
- Proofs were committed red-on-base first (`681a71272`, per-file `Test-Change` trailers), greens rerun on the product diff before the product commit, and `akrogon verify` is green on head `d57fabf6d` (receipt in `implementation/`).
- Intended-red records in `plan.md` match what the failing logs showed.

## Report check

`implementation/report.md` records base/head, both commits, per-criterion proof table with log paths, verify receipt, and the documented audit-triage limitation (design says report, don't change — correctly left alone).

## AREA.md / doc pointers

No `AREA.md` touched by the diff; none exist under `write-satellite-content`. Documented behavior that changed (the two limits) is the diff's own doc edits; the route-table row and shared instruction now describe the enforced rule.

## Findings

- Fixes: none.
- Nits: none worth recording as reusable.

**Verdict: ready**
