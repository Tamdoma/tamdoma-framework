# Review A: hero-role-fields (check.review)

Base: 1d0f1c422d82de316c2ecaaf64b7ed20d33ce416. Reviewed head: 03911b21e957774512ad108aeedd2db2c6c232a1 (implement head a4fea6a2b plus a trailer-only empty commit; no code delta). Blind review; peer review not read.

## Scope kept

- No AREA.md in the diff; no area-file duty beyond this line.
- No `issues/` paths on the branch.
- Design exclusions untouched: extract-template-family.ts, content-extraction.md, candidate-binding.js, content-authority.js, and required-field/binding-shape logic show no diff; required-field enforcement still comes from the merged candidate-binding-check contract.
- No approved designs touched; the diff is docs, skill prose, validators, fixtures, recordings, stubs, one spec, package.json, and checksums.

## Verification evidence (rerun at reviewed head)

- `node .../test/verify-hero-check-fixtures.js`: 6/6 pass.
- `node .../scripts/verify-section-content-purity-fixtures.js`: 14/14 pass.
- `bun test --isolate ./.claude/hooks/tests/family-membership-spine.test.ts`: 21 pass, 0 fail (6 new stage-8 tests, stage 8 stand-in gone).
- Traces present: 3 trace.zip files under hero-small-h1/.e2e-evidence.
- Recorded composer meta is honest: capture_command is the real record script, source_revision is a full sha, launch.skip_permissions is false, child is claude-opus-5-5/medium.
- Recorded writer heroes carry H1 plus hook plus value plus a phone CTA line with no link target, matching the composer's recorded rationale that the missing CTA target is reported, not invented.
- Remaining eyebrow references outside the diff (N1 slice keys, EmDash kit, Gate 9 text) are consistent with eyebrow-optional; no stale role-wide hero requirement found by grep.
- Report's prior full runs are accepted as evidence: hooks:selftest 2620/0, e2e 3/3 with red/green break proof, typechecks, scans, and all fixture suites green.

## Findings

### Nits

- N1: Plan D3's third sentence (composition-override merge skips writer-bound hero display props when the writer value is missing) is not implemented; enforcement lands one gate earlier instead (blank-shown at Gate 12, design phase before build). Why deferred: no observable consequence today, because a missing writer line halts at finalize before extraction can fill it, and the merge itself sits on the excluded extraction-method surface. Promotion evidence: a composition path that reaches extraction with a missing writer line and no prior binding check.
- N2: section-shape-contract.md audit verdicts still list hero shipped required_fields as heading, eyebrow, subheadline while the live contract is ['heading']. Pre-existing drift in candidate-binding-check's rule area, not introduced here. Why deferred: no reader acts on the audit table; the scan test pins the live value. Promotion evidence: any reader acting on the tabled claim.

## Verdict

`nits` — criteria C1-C8 each hold a passing test that would catch its failure; the two nits above carry no consequence today.
