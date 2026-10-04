# Slot B review — 2026-10-03

Verdict: **fix**
Base: `23fe386316be7f45e4d79e3eb171c936653a109c`
Reviewed head: `1db21e5095cc5e4c352dca02640ec2a308224405`
Phase: initial `check.review`. No peer review read. Debate is disabled, so no positions-B/rebuttal-B artifacts exist.

## Verification

- Read brief, design, plan, implementation report, all seven unit verdict tables and wiring evidence. Reviewed all changed runners, tests, fixture changes/deletions and package wiring against those contracts.
- `bun run hooks:selftest`: exit 0, 2059 pass, 0 fail across 131 files, 98.41 seconds. Rerun because the implementation report did not provide the configured standalone selftest result.
- `bun run hooks:parity && bun run contracts:verify`: exit 0, parity 17 pass, contracts ok with existing backlink documentation warnings.
- Focused `bun test` over nine aggregation files plus `test-verify/test/meta-content-coverage.test.ts`: exit 0, 23 pass, 0 fail across 10 files. Rerun for the aggregation/replacement concerns below.
- Reused reported standalone area-script and unit baseline evidence where no specific concern required a rerun. Did not run merge_checks.
- No code edited or committed. Worktree status remained clean. Reproduction copies were created through Python TemporaryDirectory under the exported TMPDIR and removed on exit.

## Fixes

### F1 — kit smoke exits before its retained root-index check

Location: `.claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py`, the `raise SystemExit(main())` above the root-index assertions.

Source: the operator maintenance command documented in `kit/INDEX.md`, run after editing resolver indexes. The documented root-index contract says it contains per-kit resolvers and does not duplicate per-entry resolver rows. This change leaves the existing duplicate-row rejection below an unconditional process exit.

Consequence today: the prescribed maintenance command reports success even when the root index contains duplicate resolver rows. This removes an existing assertion without a delete verdict/source, contradicting the BP7 keep verdict and D4/D7's preservation of retained checks.

Proof: copied the real kit and runner, appended `| citation_key | citation_string |` to the copied root INDEX.md, then ran the documented Python command. Reviewed head: exit 0, `kit smoke check passed`. The base script against exactly that kit: exit 1, `root index duplicates resolver rows`. This is an intentional defect reproduction, not a red configured check requiring a detached-base run.

Repair: include the root-index check in main's collected results before deciding the exit status. Add a regression test covering this actual maintenance contract.

### F2 — replacement report-coverage test blocks on exact prose

Location: `.claude/skills/test-verify/scripts/verify-report-coverage-fixtures.ts`, `specChecks`.

Source: edits to the agent-executed report-coverage subroutine, which declares the WHO/social-layer rule in prose. The replacement requires complete literal sentences such as `both sections 3 and 4 carry ...`, with no consumer that requires those exact words.

Consequence today: a wording change preserving the rule fails `test:report-coverage` and the full merge gate. This contradicts binding outcome-inventory Q2, plan D6 and the requested migration away from incidental output. References such as section numbers and SOCIAL_LAYER_MISSING may remain fixed contracts. Entire sentences are not fixed references.

Proof: ran the head verifier against a temporary copy of its real spec and corpus. Unchanged spec: exit 0, `Results: all checks passed`. Replaced only `both sections 3 and 4 carry` with `each of sections 3 and 4 carries`: exit 1, `[FAIL] spec requires both audience sections`. The audience requirement is unchanged.

Repair: remove exact-sentence coupling and supply proof of the declared outcome. A different sentence regex would keep the same problem. If evidence is insufficient to justify a replacement, apply the brief's open/unchanged rule rather than inventing a prose gate.

### F3 — criterion 2 is not proven for deleted checks

Location: `implementation/verdicts-tcq.md` I4-INV and I4-MC2, corresponding deletions of `verify-invariant-adherence-fixtures.ts` and the discovery/evaluateProcedure cases in `test-meta-content-coverage.ts`.

Blocking criterion: brief done-criterion 2 requires a kept or added test to fail on a seeded break of the guarded behavior for every removed/replaced/advisory check. Plan verification likewise requires the red command to fail and the survivor to catch the break.

Observed evidence: I4-INV weakens the invariant recipe and hard-fail requirement but records `7 passed, 0 failed`, then runs unrelated report/proper-noun/meta tests green after deletion. I4-MC2 changes the meta title cap and uniqueness procedure but records `PASS meta-content-coverage smoke`, then runs the remaining CLI/parser tests green. Neither names a surviving test that turns red on the declared break. These are removed checks, not merely unreferenced fixture files.

Consequence today: the report claims criterion 2 and `Unverified criteria: None` while the required failure-detection outcome is absent for INV-1..INV-7 and MC-4..MC-10. Showing that an old self-copy never caught the break justifies its inventory judgment, but does not prove the criterion's required survivor.

Repair: provide and run the required surviving outcome proof, or retain unresolved checks unchanged per the brief. If the criterion must be changed for checks guarding no guarantee, that is a plan/design handoff to A, not a silent exception or a repair-seat rewrite of those artifacts. Do not create more exact-prose assertions to satisfy this item.

### F4 — retained suites are omitted from merge verification

Location: `package.json` framework:verify:core composition, `implementation/wiring-applied.md`.

Source: the real merge command follows framework:verify into framework:verify:core. A recursive traversal of literal `bun run` aliases found `test:offer-tracking`, `test:backlink-kit-smoke`, `test:variant-review`, `test:cast-draft-changelog` and `test:proper-noun-consistency` unreachable. The first two were added by this leaf and intentionally left out. The latter three are D3-owned retained suites the wiring unit was required to keep wired. Audit DS1..DS16's retained diffusion-scorer test is also described only as run through bun test, not included by the explicit test:ahrefs-client file set.

Consequence today: merges can land with broken retained tracking, index integrity, review-summary, changelog, proper-noun or diffusion proofs because the configured merge command never runs them.

Contract: binding gate-composition Q2 says every retained suite blocks at every merge, and D8/W3-U8 says keep D3 scripts wired. The generic AREA.md ad-hoc browser precedent does not override this leaf's binding decision. Browser use and an operator maintenance consumer are not advisory verdicts. Both newly omitted scripts have keep verdicts.

Repair: complete this group's retained-suite wiring and verify each adopted owned script alone. Preserve the full-run/alias architecture owned by verify-aliases. If a retained suite should become advisory, it needs the authorized verdict and proof rather than a convention-based bypass.

### F5 — single-cohort runner still hides the analysis failure

Location: `.claude/skills/test-audit-backlink-portfolio/scripts/verify-single-cohort-benchmark-fixture.py`, exit after the PAIRS loop.

Source: the real single-cohort fixture verification compares both input byte pairs and independently generated benchmark analysis against the legacy golden. The conversion aggregates only the two byte pairs and exits before the analysis comparison if either pair differs.

Consequence today: one run omits a failing analysis case when an input golden and the analysis golden both drift. The new two-pair test passes while the runner still stops at its own first failing group, contrary to the brief's every-failure requirement and plan D7/I2.

Proof on a temporary copy of the tracked fixtures: changed legacy-golden/manifest.json to `{}` and legacy-golden/analysis/competitor-benchmark.json to `{}`. Runner exit 1 names only `kit/fixtures/canonical-pull/manifest.json`. Restoring only manifest.json makes the same runner exit 1 with `single-cohort legacy bytes changed: analysis/competitor-benchmark.json`. The second failure existed in the first run but was hidden.

Repair: aggregate the analysis comparison with the pair results and add a two-failure proof spanning a pair and analysis, preserving prerequisite failures where computation cannot proceed.

## Documentation and inventory

Opened docs/reference-index.md, .claude/skills/AREA.md, report-coverage.md, content-quality kit/quickref.md and backlink kit/INDEX.md describing the affected live commands/contracts. No AREA.md is changed or deleted in this diff, so the changed-AREA path-listing requirement has no applicable files. Repository searches found no surviving .claude/docs references to the deleted meta-content runner, invariant runner, repair-fixtures directory or generator-fixtures path. No requested documented runtime behavior changed. F1 changes enforcement of the existing maintenance contract and F2 changes verification coupling to its spec.

## Test-Change trailers

The range is `23fe386316be7f45e4d79e3eb171c936653a109c..1db21e5095cc5e4c352dca02640ec2a308224405`. Path matching was judged using the registered akrogon `src/test-files.ts` segment/basename rule. All trailers are in the final citation commit; this review does not impose an extra per-original-implementation-commit formatting criterion.

Assessment by cited source: admin deletions name retirement/root-lock survivors and SB1/SB3 seeded failures. Mockup generator, audit repair fixtures and content-quality expected.json deletions name searches finding no consumer. Backlink legacy-golden change cites the real canonical discovery-field addition and named legacy input mirror. Audit runner change cites D7. Satellite-content fixture repairs cite current effort pins, body hash/link evidence, schema 0.6.0, link plans and renderer chrome inputs. Satellite-content catalog rewrite cites disk/catalog membership semantics. Those sources justify the changes. The content-quality report-shape relaxation cites D6, but its recorded prose rewording is not the criterion-2 behavior-break proof. Invariant/meta deletion evidence has F3's gap. Trailers provide citations, not substitutes for the required red/green outcome evidence.

```text
Test-Change: .claude/skills/admin-factory-update/test/lifecycle-retired.fixtures.ts W3-U7 verdicts-admin.md: merged/deleted scenarios proven redundant by seeded break; new schema-gate fixtures prove the producer gate
Test-Change: .claude/skills/admin-factory-update/test/root-lock.fixtures.ts W3-U7 verdicts-admin.md: merged/deleted scenarios proven redundant by seeded break; new schema-gate fixtures prove the producer gate
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/generator/_batch-assignments.yaml W1-U1 verdicts-mockup.md: dead generator fixtures deleted, no consumer; runner converted to collect-all
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/generator/blueprint.yaml W1-U1 verdicts-mockup.md: dead generator fixtures deleted, no consumer; runner converted to collect-all
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/generator/manifest.yaml W1-U1 verdicts-mockup.md: dead generator fixtures deleted, no consumer; runner converted to collect-all
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/generator/objective.txt W1-U1 verdicts-mockup.md: dead generator fixtures deleted, no consumer; runner converted to collect-all
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/single-cohort-benchmark/legacy-golden/manifest.json W2-U6 verdicts-audit.md: stale legacy golden re-synced from canonical manifest (baseline red)
Test-Change: .claude/skills/test-audit-design-impeccable/test/repair-fixtures/assets/hero.svg W2-U6 verdicts-audit.md: self-referencing dead fixture dir deleted
Test-Change: .claude/skills/test-audit-design-impeccable/test/repair-fixtures/content.md W2-U6 verdicts-audit.md: self-referencing dead fixture dir deleted
Test-Change: .claude/skills/test-audit-design-impeccable/test/repair-fixtures/ia.md W2-U6 verdicts-audit.md: self-referencing dead fixture dir deleted
Test-Change: .claude/skills/test-audit-design-impeccable/test/repair-fixtures/objective.txt W2-U6 verdicts-audit.md: self-referencing dead fixture dir deleted
Test-Change: .claude/skills/test-audit-design-impeccable/test/repair-fixtures/reference.html W2-U6 verdicts-audit.md: self-referencing dead fixture dir deleted
Test-Change: .claude/skills/test-audit-design-impeccable/test/repair-fixtures/repairs.json W2-U6 verdicts-audit.md: self-referencing dead fixture dir deleted
Test-Change: .claude/skills/test-audit-design-impeccable/test/repair-fixtures/tokens.yaml W2-U6 verdicts-audit.md: self-referencing dead fixture dir deleted
Test-Change: .claude/skills/test-audit-design-impeccable/test/repair-fixtures/variant-01-brief.md W2-U6 verdicts-audit.md: self-referencing dead fixture dir deleted
Test-Change: .claude/skills/test-audit-design-impeccable/test/repair-fixtures/variant-01.html W2-U6 verdicts-audit.md: self-referencing dead fixture dir deleted
Test-Change: .claude/skills/test-audit-design-impeccable/test/repair-fixtures/variant-02-brief-r1.md W2-U6 verdicts-audit.md: self-referencing dead fixture dir deleted
Test-Change: .claude/skills/test-audit-design-impeccable/test/repair-fixtures/variant-02.html W2-U6 verdicts-audit.md: self-referencing dead fixture dir deleted
Test-Change: .claude/skills/test-audit-design-impeccable/test/run-fixtures.ts W2-U6 verdicts-audit.md: run-fixtures converted to collect-all per D7
Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-ambiguous-positive/expected.json W2-U4 verdicts-tcq.md: dead expected.json fixtures deleted, no reader
Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-esq-pass/expected.json W2-U4 verdicts-tcq.md: dead expected.json fixtures deleted, no reader
Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-fail-affiliation/expected.json W2-U4 verdicts-tcq.md: dead expected.json fixtures deleted, no reader
Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-fail-credential/expected.json W2-U4 verdicts-tcq.md: dead expected.json fixtures deleted, no reader
Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-fail-name/expected.json W2-U4 verdicts-tcq.md: dead expected.json fixtures deleted, no reader
Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-missing-data/expected.json W2-U4 verdicts-tcq.md: dead expected.json fixtures deleted, no reader
Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-multi-record-leak/expected.json W2-U4 verdicts-tcq.md: dead expected.json fixtures deleted, no reader
Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-multi-record-pass/expected.json W2-U4 verdicts-tcq.md: dead expected.json fixtures deleted, no reader
Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-ner-augmenter-hit/expected.json W2-U4 verdicts-tcq.md: dead expected.json fixtures deleted, no reader
Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-pass/expected.json W2-U4 verdicts-tcq.md: dead expected.json fixtures deleted, no reader
Test-Change: .claude/skills/test-content-quality/test/fixtures/proper-noun-suppression-marker/expected.json W2-U4 verdicts-tcq.md: dead expected.json fixtures deleted, no reader
Test-Change: .claude/skills/test-content-quality/test/run-fixtures.ts W2-U4 verdicts-tcq.md: report-shape check loosened to headings per D6
Test-Change: .claude/skills/test-verify/kit/fixtures/invariant-adherence/artifact-matrix/case.json W2-U4 verdicts-tcq.md: spec-local copy deleted; break invisible to it
Test-Change: .claude/skills/test-verify/kit/fixtures/invariant-adherence/artifact-presence/case.json W2-U4 verdicts-tcq.md: spec-local copy deleted; break invisible to it
Test-Change: .claude/skills/test-verify/kit/fixtures/invariant-adherence/direct-no-workspace/case.json W2-U4 verdicts-tcq.md: spec-local copy deleted; break invisible to it
Test-Change: .claude/skills/test-verify/kit/fixtures/invariant-adherence/mini-blueprint-active-workspace/case.json W2-U4 verdicts-tcq.md: spec-local copy deleted; break invisible to it
Test-Change: .claude/skills/test-verify/kit/fixtures/invariant-adherence/missing-declaration/case.json W2-U4 verdicts-tcq.md: spec-local copy deleted; break invisible to it
Test-Change: .claude/skills/test-verify/kit/fixtures/invariant-adherence/superseded-declaration/case.json W2-U4 verdicts-tcq.md: spec-local copy deleted; break invisible to it
Test-Change: .claude/skills/test-verify/kit/fixtures/invariant-adherence/unsupported-recipe/case.json W2-U4 verdicts-tcq.md: spec-local copy deleted; break invisible to it
Test-Change: .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts W1-U2 verdicts-wsc.md: migrated to bun:test, count check rewritten to set equality
Test-Change: .claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/evidence/best-tucson-hvac.json W1-U2 verdicts-wsc.md: baseline red repaired, re-bound to committed body/schema
Test-Change: .claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/network-config.json W1-U2 verdicts-wsc.md: baseline red repaired, re-bound to committed body/schema
Test-Change: .claude/skills/write-satellite-content/test/phase-close.test.ts W1-U2 verdicts-wsc.md: baseline red repaired (effort pins, schema drift)
Test-Change: .claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts W1-U2 verdicts-wsc.md: baseline red repaired, re-bound to committed body/schema
```

## Operator actions

None. No credentials or live mutations required.

## check.repair — 2026-10-03

Starting head: `1db21e5095cc5e4c352dca02640ec2a308224405`. A's initial review has no Fixes. B repaired F1, F4 and F5. F2 and F3 remain for A as specified below.

### Repairs

- F1: regression commit `422302a84`, fix commit `9ca73dc99`. Before: `bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/fixture-runner-aggregation.test.ts -t 'rejects duplicate resolver'` failed, expected exit 1, received 0. After: the full fixture-runner-aggregation file passed 5 tests and `bun run test:backlink-kit-smoke` exited 0. Root-index validation now runs within the error collector before the exit. The existing kit aggregation fixture now carries the required root INDEX.md input, justified by the documented maintenance contract.
- F5: regression commit `178278136`, fix commit `4d08d7fad`. Before: the `-t 'byte pair and analysis'` test failed because the output named only canonical-pull/manifest.json and omitted analysis/competitor-benchmark.json. After: all 6 aggregation tests passed and `bun run test:backlink-single-cohort-benchmark` exited 0. The analysis comparison joins the pair failures before the final non-zero exit.
- F4: regression commit `54911c351`, fix commit `962787efb`. Before: `bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/merge-wiring.test.ts` failed at reachability of a retained suite. After: it passed all 6 named command references. Wired offer-tracking, backlink-kit-smoke, variant-review, cast-draft-changelog, proper-noun-consistency and the new journey-diffusion alias into the existing core composition. Alias architecture and the root guard remain owned by verify-aliases. The new boundary test is automatically included by test:ahrefs-env-runner.

### Handed to A

- F2: replacement proof of the report-coverage outcome is a missing planned proof unit. A must choose and record a compliant outcome proof or an open/unchanged verdict. The old test executes its own copy and the replacement inspects exact prose. Replacing sentence substrings with more regexes would not repair it. B does not invent a different verification contract or rewrite the plan/design.
- F3: criterion 2 has no red survivor for the deleted invariant/meta procedure checks. Resolving the mismatch between the delete verdicts and the unconditional done-criterion requires A's plan/report ownership or the missing outcome proof units. B cannot change plan.md/design.md or silently waive this criterion.

No operator actions are open. Repair proof logs are under the exported TMPDIR at `check-repair-proof-rhnh1xwl/`; terminal results will be appended after the run. No merge_checks are run during repair. Criterion 2 remains incomplete for F3. F2's check currently exits 0 but its verification contract remains defective.

### Final repair verification

Final head: `b54bbfa78c72710aff63cf85f1630d7efff0c2c8`. Additional F1 proof refinement: `b54bbfa78` verifies clean-index exit 0 and duplicate-index exit 1 without requiring uncited diagnostic wording. Full regression file: 6 pass, 0 fail. Biome lint of both changed/new test files passed.

Criterion 1: all 37 owned/adopted standalone scripts exited 0. Criterion 3: all converted-runner tests remain green, including the added pair+analysis and root-index regressions. Criterion 4 and every configured checks command passed at the final head. Criterion 2 remains incomplete as recorded in F3. F2 still requires A's proof/verdict repair.

Logs directory: `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl`. Every entry below keeps the actual exit status. No reporting pipeline was used to infer success.

| Command | Exit | Log |
|---|---|---|
| `bun run test:content-quality` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/00.log` |
| `bun run test:report-coverage` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/01.log` |
| `bun run test:local-business-coverage` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/02.log` |
| `bun run test:markdown-field-coverage` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/03.log` |
| `bun run test:canonical-section-coherence` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/04.log` |
| `bun run test:composition-rules` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/05.log` |
| `bun run test:gtm-import-gate` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/06.log` |
| `bun run test:analytics-apply-gate` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/07.log` |
| `bun run test:consent-jurisdiction` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/08.log` |
| `bun run test:section-traceability` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/09.log` |
| `bun run test:audit-design-impeccable` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/10.log` |
| `bun run test:factory-update` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/11.log` |
| `bun run test:schema-version-bumps` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/12.log` |
| `bun run test:mockup-refine` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/13.log` |
| `bun run test:variant-plan` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/14.log` |
| `bun run test:token-contrast` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/15.log` |
| `bun run test:satellite-tokens` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/16.log` |
| `bun run test:cast-draft-changelog` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/17.log` |
| `bun run test:proper-noun-consistency` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/18.log` |
| `bun run test:ahrefs-env-runner` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/19.log` |
| `bun run test:meta-content-coverage` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/20.log` |
| `bun run test:ecommerce-coverage` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/21.log` |
| `bun run test:stem-sampling` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/22.log` |
| `bun run test:offer-import-gate` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/23.log` |
| `bun run test:analytics-selftest-aggregation` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/24.log` |
| `bun run test:backlink-kit-smoke` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/25.log` |
| `bun run test:backlink-canonical-pull-fixture` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/26.log` |
| `bun run test:backlink-diff-fixture` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/27.log` |
| `bun run test:backlink-disavow-tail-build` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/28.log` |
| `bun run test:backlink-single-cohort-benchmark` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/29.log` |
| `bun run test:backlink-toxicity-spam-kits` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/30.log` |
| `bun run test:backlink-validation-fixtures` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/31.log` |
| `bun run test:backlink-promotion-smoke` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/32.log` |
| `bun run test:data-led-pr-campaign` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/33.log` |
| `bun run test:journey-diffusion` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/34.log` |
| `bun run test:offer-tracking` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/35.log` |
| `bun run test:variant-review` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/36.log` |
| `bun run hooks:parity` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/final-parity.log` |
| `bun run contracts:verify` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/final-contracts.log` |
| `bun run hooks:parity && bun run contracts:verify` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/final-test.log` |
| `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/final-test_changed.log` |
| `bun run hooks:selftest` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/final-selftest.log` |
| `bun run test:ahrefs-env-runner` | 0 | `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/final-repaired-tests.log` |

Final hooks:selftest: 2059 pass, 0 fail, 105.50 seconds. The repaired test:ahrefs-env-runner (including merge wiring and all 6 aggregation cases) passed after the last test edit.

### Satellite-content environment failure and base comparison

The extra whole-folder proof `bun test ./.claude/skills/write-satellite-content/test/` initially exited 1: 246 pass, 1 fail, 1 error. Its terminal error was `Cannot find package 'markdown-it'` imported by dev-render-satellite/scripts/render-page.ts. Log: `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/37.log`. The dependency was already declared and locked, and neither renderer imports nor dependencies changed in this repair. Ran `bun install --frozen-lockfile` in the leaf and installed the same frozen dependencies in a detached base checkout at `23fe386316be7f45e4d79e3eb171c936653a109c`. Both installations completed with exit 0.

The exact same folder command ran once to terminal completion on the detached base, without a timeout, then on the installed leaf. The detached checkout was removed before reporting the outcome. The base result does not establish that its failures explain the leaf's missing dependency, so there is no red-on-base stop or base code-defect claim. Its four obsolete-input failures are the already-repaired W1-U2 fixtures, which contradict current real assembly hash binding and effort-pin contracts. No further repair was needed.

- `base-install`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/base-install.log`.
- `base-satellite-tests`: exit 1, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/base-satellite-tests.log`.
- `leaf-satellite-tests`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-proof-rhnh1xwl/leaf-satellite-tests.log`.

Base failing names:

- readable-outbound-links e2e > AC5.1/AC5.3 pools, providers, briefs, assembly, verify, and render run green
- content-writing closes through the parallelizable branch with the manifest
- content-verify closes through the repairs_with branch with the gate handoff
- prep closes from completion, not via the CLI

Base concrete errors: anchor_judgment_body_mismatch plus anchor_judgment_unmatched for Sunrise Air, and effort-pin-missing on each of the three phase dispatch fixtures. These are fixed in the reviewed implementation by rebinding authored body evidence and supplying the required pin/transcript inputs. The leaf's installed full-folder rerun passed 256 tests, 0 fail, 3547 assertions across 19 files in 25.57 seconds.

Base terminal tail:

```text
4 tests failed:
(fail) readable-outbound-links e2e > AC5.1/AC5.3 pools, providers, briefs, assembly, verify, and render run green [90.70ms]
(fail) content-writing closes through the parallelizable branch with the manifest [70.52ms]
(fail) content-verify closes through the repairs_with branch with the gate handoff [30.13ms]
(fail) prep closes from completion, not via the CLI [54.35ms]

 199 pass
 4 fail
 3512 expect() calls
Ran 203 tests across 18 files. [24.14s]
```

Installed leaf terminal tail:

```text

 256 pass
 0 fail
 3547 expect() calls
Ran 256 tests across 19 files. [25.57s]
```

Iteration-created Python __pycache__ removed. Worktree clean after committed repairs. No merge_checks run. Remaining handoff: F2 and F3 to A.

## Re-check after check.fix — 2026-10-03

Verdict: **fix**. Repair base: `b54bbfa78`. Reviewed head: `74e2eb1d673eb0d669497da37aead957a11a056e`. Inspected only the four-file repair diff, its report/verdict updates and affected spec/consumer references. F1, F4 and F5 remain repaired. F2 and F3 remain open. No unrelated initial findings added.

### Verification

- `bun run test:report-coverage && bun run test:verify-spec-contracts && bun test ./.claude/skills/test-verify/test/`: exit 0, both CLI checks green, 17 tests pass across 3 files.
- `bun run hooks:parity && bun run contracts:verify`: exit 0, parity 17 pass, contracts ok with existing warnings.
- Merge-wiring regression: exit 0, all 6 command references reachable. The repair adds test:verify-spec-contracts to core and preserves B's wiring.
- Ran the exported repair checkers directly against real spec strings with the mutations below. No spec or code file was edited. Worktree clean.

### F2 — exact prose coupling remains in the new checker

The original report-coverage wording-equivalence probe now passes, so that local symptom is fixed. However, the repair introduces `specRequires(..., 'hard-fail semantics', 'hard-fail')` in checkInvariantAdherenceSpec. It treats an English phrase as a fixed runtime reference despite no consumer requiring that spelling.

Source: the agent-executed invariant-adherence spec's existing unsupported-kind requirement. Changing only `must hard-fail` to `must halt with failure` preserves its requirement and HALT code, but the new checker returns:

```text
hard-fail semantics: spec is missing fixed reference "hard-fail"
```

Consequence: the newly wired test:verify-spec-contracts blocks a harmless prose edit. Binding D6's named-contract/consumer rule remains violated. This instance is introduced by the repair, not an expansion into an unchanged checker. The phrase does not run literally like a command, numeric cap, recipe discriminator or HALT identifier.

Required repair: remove the uncited phrase gate. Do not replace it with another synonym regex. Supply outcome proof where justified or apply the brief's open/unchanged rule.

### F3 — the added survivors do not guard the removed behaviors

The brief's done-criterion 2 is unchanged. Its required outcome is failure on a break of each removed/replaced guarded behavior, not failure when a code token or path disappears. The new tests demonstrate token consistency but do not close the previously recorded outcome-proof gap.

Reproduction: called checkMetaContentCoverageSpec on the real meta spec with `exact-string uniqueness` changed to `prefix uniqueness`, passing the real emitter source. Result: `[]` (green). Called checkInvariantAdherenceSpec on the real invariant spec with `every declared target must appear` changed to `any declared target may appear`, passing the real hook source. Result: `[]` (green). These are the same guarded uniqueness/recipe outcomes named by I4-MC2/I4-INV and the deleted evaluator cases. Matching emitted code names or recipe-kind names does not exercise those decisions.

The replacement for report coverage also returns `[]` when the real spec's `both sections 3 and 4 carry` is changed to `either section 3 or 4 carries` and `either section 3 or section 4 lacks` becomes `both sections 3 and 4 lack`. This is the I4-RC1 behavior break the prior replacement caught. The new corpus checker reads labels and section membership without executing or evaluating the changed rule.

Consequences: the gate remains green on the declared behavior breaks, while the report claims F3 repaired and no unverified criteria. Criterion 2 remains incomplete for the removed invariant/meta procedures and the replaced report-coverage outcome. This confirms an earlier finding against the repair's claimed survivors, not a new coverage wish.

Required repair: prove the named outcomes with a real surviving boundary, or retain the unresolved baseline checks and record open verdicts as the brief permits. Static source-token membership may be useful evidence for reference integrity, but it cannot stand in for the missing outcome proof. A criterion/design change belongs to A and cannot be implied by calling the English phrase a fixed reference.

### Repair-range Test-Change trailer

```text
Test-Change: .claude/skills/test-verify/scripts/verify-report-coverage-fixtures.ts check.repair F2: sentence assertions violated D6; corpus coherence retained, spec contract moved to verify-spec-contracts.ts
```

The source justifies removing sentence assertions. The cited migration does not itself prove the preserved behavior, as F3 shows. Both new files are new tests/checks and need no old-expectation deletion citation. No AREA.md changed. Opened the three affected verify subroutine pages and the named producer/hook references. No documented runtime behavior was intentionally changed.

Operator actions: none. Next requested phase: check.repair, with F2 and F3 still unresolved.

## check.repair round 2 — 2026-10-03

Starting head: `74e2eb1d673eb0d669497da37aead957a11a056e`. Reviewed the latest re-check findings and A's initial review (no A Fixes).

F2 repaired: regression commit `2eac120f2`, fix commit `650aaa96b`. The added equivalent-unsupported-recipe wording test failed before the fix: expected [], received `hard-fail semantics: spec is missing fixed reference "hard-fail"`. Removed that uncited prose check. The old test requiring a failure when the English phrase disappeared was removed because D6 and the real equivalent-wording reproduction contradict that expectation. It was source-token proof, not behavior proof. After: test:verify-spec-contracts and test:report-coverage exit 0; the full test-verify/test folder has 17 pass, 0 fail. Biome lint passes for both touched files. No plan/design files edited.

### Handed to A

- F3: still a missing planned outcome-proof unit. The new token-reference checkers stay green when the declared report audience gate, meta uniqueness rule and invariant matrix rule are weakened. B cannot substitute those token checks for criterion 2 or change the plan/design. A must supply the named behavior proof or retain unresolved baseline checks with open verdicts. The report's claims that F3 is repaired and no criteria are unverified need correction as part of that work.

Proof disposition: reran the three owned scripts affected by this repair (verify-spec-contracts, report-coverage and meta-content-coverage), including 17 spec/CLI tests. Reused prior standalone-script and aggregation evidence for unchanged runners. Criterion 2 remains unresolved only under F3. Criterion 3 has no runner change in this pass. Configured checks results will be appended after their terminal result. No merge_checks run. Operator actions: none. Worktree clean.

### Round 2 terminal verification

Final head: `650aaa96b`. Every configured check passed. hooks:selftest: 2059 pass, 0 fail, 96.49 seconds. Affected owned scripts/spec tests pass.

- `bun run hooks:parity`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-f2-ldy5qhtu/parity.log`.
- `bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-f2-ldy5qhtu/contracts.log`.
- `bun run hooks:parity && bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-f2-ldy5qhtu/test.log`.
- `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-f2-ldy5qhtu/test_changed.log`.
- `bun run hooks:selftest`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-f2-ldy5qhtu/selftest.log`.
- `bun run test:verify-spec-contracts && bun run test:report-coverage && bun run test:meta-content-coverage`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-f2-ldy5qhtu/specs.log`.

All tests completed without interruption. No code changes after these checks. No generated source files or bytecode remain. Next requested phase: check.fix for F3 only.

## Re-check after check.fix round 3 — 2026-10-03

Verdict: **fix**. Repair base: `650aaa96b`. Reviewed head: `7b5b3268888a9de4e09b20e205e14fe8a118d856`. Reviewed only this repair diff and the affected contracts/report/verdicts. F1, F2, F4 and F5 remain repaired. F3 is partially repaired but remains blocking. No unrelated initial findings added.

### F3 — unresolved outcome preservation

The invariant runner and its seven corpus fixtures are restored exactly from `23fe386316be7f45e4d79e3eb171c936653a109c`, wired into merge core and marked open. Their targeted run passes all seven cases. This satisfies D4's permitted open/unchanged disposition for the invariant portion.

The six meta procedure cases are restored and run. However, MC-4 discovery scenarios are still absent from execution: `test-meta-content-coverage-cases.ts:233` defines `assertDiscoveryPaths()` but never calls it. The baseline runner called it at line 416. The production package command runs the new file and prints PASS without executing unresolved, outside-workspace, found, ambiguous or nested discovery assertions. The verdict/report claim identical discovery coverage and an open, running restoration. This omission was introduced in the repair of the existing F3 gap. Consequence: that prior check remains effectively removed without survivor proof. It violates D4's keep-running-unchanged requirement and criterion 2. Restore its invocation.

RC-1 through RC-3 remain merge-or-replace. Adding `report-coverage/pass-single/case.json` supplies an expected label, but neither report checker evaluates its outcome against the WHO rule. Re-ran the prior F3 probe on the actual report-coverage spec: changed `both sections 3 and 4 carry` to `either section 3 or 4 carries`, and `either section 3 or section 4 lacks` to `both sections 3 and 4 lack`. The exported checkers returned `{"changed":true,"spec":[],"corpus":[]}`, including the added single-section fixture. No source file was edited.

Source/criterion: the I4-RC1 guarded behavior and criterion 2 explicitly require the surviving check to fail when a replaced behavior breaks. The fixture's note itself says its existence makes drift visible to corpus review. Metadata coherence does not execute that judgment. Consequence: the replacement remains green for the same declared behavior break while the round-3 report claims criterion 2 complete. Supply the outcome proof, or retain the unresolved baseline outcome checks with open verdicts as D4 permits. Correct the report's completion claim.

### Verification

- `bun run test:invariant-adherence && bun run test:meta-content-coverage && bun run test:report-coverage && bun run test:verify-spec-contracts`: exit 0. Invariant seven cases pass, meta folder 17 tests pass and six procedure cases pass, both report/spec checks pass.
- `bun run hooks:parity && bun run contracts:verify`: exit 0. Parity 17 pass, contracts ok with existing warnings.
- `bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/merge-wiring.test.ts`: exit 0, one test and six assertions pass. Initial invocation without the leading `./` was interpreted as a filter and matched no files, corrected with the exact path above. It was not a failing test.
- Inspected the affected report-coverage documentation and its current both-sections requirement. No intended documented runtime behavior changed. No AREA.md changed. No code edits or commits during review. Worktree clean. No merge_checks run.

### Repair-range Test-Change trailer

```text
Test-Change: .claude/skills/test-verify/scripts/verify-report-coverage-fixtures.ts corpus coherence retained; pass-single case added to pin both-sections gate per check.review F3
```

Judged against the test-file path rule and cited F3 source: this trailer names an unchanged runner in this repair. The new case needs no old-expectation citation. Its claimed gate proof is unsupported by the live probe above. Restored invariant expectations match baseline exactly. Meta restoration still omits the MC-4 invocation.

Operator actions: none. Next requested phase: check.repair for F3 only.

## check.repair round 3 — 2026-10-03

Starting head: `7b5b3268888a9de4e09b20e205e14fe8a118d856`. Read the latest B re-check and A review. F3 is the only unresolved Fix.

F3 meta discovery portion repaired. Regression commit `51785cdc1` seeds an exception inside the restored discovery assertions and executes a temporary copy of the real runner. Before the fix, the runner exited 0 despite that exception, so the test failed with Expected 1 / Received 0. Fix commit `60fdb33ea` restores the baseline `assertDiscoveryPaths()` invocation before procedure cases. After the fix, the seeded runner exits 1 with SEEDED_DISCOVERY_FAILURE and the unmodified runner passes all discovery/procedure cases.

`bun run test:meta-content-coverage && bun run test:invariant-adherence && bun run test:report-coverage && bun run test:verify-spec-contracts`: exit 0, 18 tests pass, seven invariant cases pass, both report/spec checks pass. Temporary seeded copies are removed in finally. The changed existing script does not match src/test-files.ts's path rule, so no Test-Change trailer is required. The regression test is new.

### Handed to A

- F3 report outcome proof and its completion claim: this remains a missing planned proof unit. RC-1..RC-3 are merge-or-replace while their survivors stay green on the I4-RC1 WHO gate break. A must provide the required outcome proof or retain unresolved baseline outcome checks and mark their verdicts open under D4. The implementation report must reflect that disposition. B does not change plan/design or substitute metadata checks for criterion 2.

Proof disposition: criterion 1's previously recorded complete owned-script run is reused for unchanged suites, with all affected verify scripts rerun above. Criterion 2 is repaired for meta discovery but remains incomplete for report coverage. Criterion 3 has no converted runner change in this pass. Prior aggregation and merge-wiring regressions rerun: seven tests, 23 assertions pass. Criterion 4 and every configured checks command are running and their terminal results follow. No merge_checks run. No operator actions. Worktree clean after the two commits.

### Round 3 terminal verification

Final head: `60fdb33ea`. Every configured check passed. hooks:selftest: 2059 pass, 0 fail, 95.44 seconds. Contracts pass with existing warnings.

- `bun run hooks:parity`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-f3-98drwmi8/parity.log`.
- `bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-f3-98drwmi8/contracts.log`.
- `bun run hooks:parity && bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-f3-98drwmi8/test.log`.
- `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-f3-98drwmi8/test_changed.log`.
- `bun run hooks:selftest`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-f3-98drwmi8/selftest.log`.

All runs completed. Worktree clean, no generated bytecode or temporary source files remain. Next requested phase: check.fix for F3's report-coverage portion only.

## Re-check after check.fix round 4 — 2026-10-03

Verdict: **fix**. Repair base: `60fdb33ea`. Reviewed head: `a1a7d2fcb432490b8a2fa08c0a22e8cb40582ab7`. Inspected only the three-file repair diff, affected report-coverage documentation and implementation report/verdicts.

F1, F2, F4 and F5 remain repaired. F3's discovery/invariant restoration remains intact. Its original both-to-either report probe is now caught when applied to the new declared gate data: `gate: either` produces `pass-single: declared gate "either" computes PASS, corpus expects FAIL`. The replacement now evaluates that rule instead of merely reading labels. However, the repair introduces F6 below, so criterion 2's outcome proof still cannot be accepted as complete.

### F6 — declared gate values silently evaluate as both

Source: the changed report-coverage spec explicitly documents three legal gate values, including `vacuous-pass`, meaning WHO-rendered never fails. A spec author selecting that documented rule feeds the declared field through checkReportCoverageCorpus → parseGate → evaluateReportGate. The new evaluator only handles `either` separately; `vacuous-pass` falls through to the `both` computation at verify-spec-contracts.ts:72. This is a defect introduced by this repair.

Reproduction against the real spec and real corpus, without editing files:

```text
gate=both: spec=[], corpus=[]
gate=either: spec=[], corpus=[pass-single: declared gate "either" computes PASS, corpus expects FAIL]
gate=vacuous-pass: spec=[], corpus=[]
gate=invalid: spec=[], corpus=[]
```

Consequence today: the newly declared never-fail rule does not compute its documented outcomes. The replacement falsely passes on that weakening because it continues enforcing both internally, masking the change it is meant to detect. This contradicts the documented live input contract and criterion 2's required failure when the guarded outcome breaks. The added seeded-break tests only exercise either/deletion, missing this permitted state.

The same boundary casts arbitrary parsed strings to GateRule without validating them, so unsupported values also fall through as both. Fix the declared-state boundary and implement each supported rule explicitly, or reduce the documented legal states to the ones actually supported. Prove the supported never-fail weakening turns the corpus check red if retained, and reject unsupported declarations. Do not silently substitute both.

### Verification

- `bun run test:report-coverage && bun run test:verify-spec-contracts && bun run test:meta-content-coverage && bun run test:invariant-adherence && bun run hooks:parity && bun run contracts:verify`: exit 0. Verify folder: 20 tests pass. Restored meta discovery/procedure runner passes, invariant seven cases pass, parity 17 pass, contracts ok with existing warnings.
- Live gate-value probe above completed with exit 0. It directly calls the exported checkers on copies of the actual spec using the current corpus.
- No AREA.md changed. Read the changed report-coverage page. No code edits or commits during review. Worktree clean. No merge_checks run.

### Repair-range Test-Change trailers

```text
Test-Change: .claude/skills/test-verify/subroutines/verify/report-coverage.md check.fix F3 round-4: gate declared as data so the corpus evaluation catches a quantifier weakening
Test-Change: .claude/skills/test-verify/test/spec-contracts.test.ts added seeded-break tests for the gate field
Test-Change: .claude/skills/test-verify/kit/fixtures/report-coverage/pass-single/case.json new corpus case pinning the both-sections gate (check.review F3)
```

Judged against src/test-files.ts: the existing matched test file only gains tests, with no old expectation deleted or altered. Those new tests demonstrate either/deletion correctly. The fixture named by the third trailer is unchanged in this repair. The documented gate change is within F3's repair scope, but F6 disproves its complete evaluation claim.

Operator actions: none. Next requested phase: check.repair for F6. Earlier F3 outcome work is partially verified as recorded above.

## check.repair round 4 — 2026-10-03

Starting head: `a1a7d2fcb432490b8a2fa08c0a22e8cb40582ab7`. Latest re-check Fix F6 repaired. No other Fix remains.

Regression commit `5725c37f9` adds two tests from the documented gate input contract. Before: vacuous-pass returned FAIL instead of PASS, and unsupported gate declarations returned no failures. Test command `bun test ./.claude/skills/test-verify/test/spec-contracts.test.ts` exited 1 with 15 pass / 2 fail. Test-Change trailer cites F6 and the new cases; no existing expectation changed.

Fix commit `ee038062e` validates the parsed gate against its three supported values once at the boundary, reports missing/unsupported declarations, and evaluates vacuous-pass explicitly. After: `bun run test:report-coverage && bun run test:verify-spec-contracts && bun run test:meta-content-coverage && bun run test:invariant-adherence` exits 0. Verify folder has 22 pass, 0 fail, 32 assertions. Discovery/procedure cases pass. Invariant seven cases pass. The never-fail mutation now causes the corpus outcome check to fail, while real both and equivalent prose pass. No plan/design changes.

Done-criterion proof: (1) prior complete owned-area-script evidence reused for unchanged suites, all affected verify scripts rerun above; (2) F3's declared both-to-either seeded break passes as a regression, F6's vacuous-pass/unsupported regressions now pass, unresolved invariant/meta procedures are restored and running under open verdicts, remaining I4 proofs are unchanged from their recorded runs; (3) verify aggregation test passes in the full verify folder, prior converted-runner proof reused for unchanged runners, backlink aggregation/root/analysis and merge-wiring regressions rerun with seven pass / 23 assertions; (4) configured checks terminal results follow.

F1 through F6 are repaired. No Handed to A items or operator actions. Worktree clean after committed repairs. No merge_checks run.

### Round 4 terminal verification

Final head: `ee038062e`. Every configured checks command passed. hooks:selftest: 2059 pass, 0 fail, 94.17 seconds.

- `bun run hooks:parity`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-f6-0nqqwrtn/parity.log`.
- `bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-f6-0nqqwrtn/contracts.log`.
- `bun run hooks:parity && bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-f6-0nqqwrtn/test.log`.
- `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-f6-0nqqwrtn/test_changed.log`.
- `bun run hooks:selftest`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-f6-0nqqwrtn/selftest.log`.

All runs completed. No code changes after verification. No generated or temporary source files remain. All Fixes closed. Next requested phase: merge.

## Merge rebase — 2026-10-03

Prior reviewed/repaired head: `ee038062e`. Old base: `23fe386316be7f45e4d79e3eb171c936653a109c`. Rebase target/refreshed AKROGON_BASE: `f4a41391407873c6aceb12dd8ac25b1a71c9cc93` (origin/main). Resolved head: `2e8d45b0e7361367709d3aea40f22dd2e06b0c68`. Full required range-diff recorded in `merge-range-diff.txt`.

Conflicts: readable-outbound-links fixture retained review rank placement and info home placement from both true sides, keeping the leaf's explicit home value and upstream's rank link. Package resolution preserves upstream root-state guard + fast/core sequential aggregation and all upstream checks, adds every leaf-adopted core step, preserves upstream audit-satellite-network test-folder command and leaf audit-design-impeccable/variant-review additions. No expectation changed beyond the already cited fixture source. Checks will run on this integrated head.

### Merge terminal checks — 2026-10-03

Rebase target: `f4a41391407873c6aceb12dd8ac25b1a71c9cc93`. Final rebased head: `9b52e3a60c87b151e4f1ff3367c1178dd6a23def`. Correction commit `9b52e3a60` restores upstream framework:verify and framework:verify:fast entrypoints accidentally omitted during a later package conflict resolution. Merge-wiring regression then passes. Range-diff updated for this final head.

- `bun run hooks:parity`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-checks-8ibiba3e/0.log`.
- `bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-checks-8ibiba3e/1.log`.
- `bun run hooks:parity && bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-checks-8ibiba3e/2.log`.
- `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-checks-8ibiba3e/3.log`.
- `bun run hooks:selftest`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-checks-8ibiba3e/4.log`.
- `bun run framework:verify`: exit 1, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-checks-8ibiba3e/5.log`.

Full merge check completed with exit 1. All configured checks passed (hooks:selftest: 2052 pass). Variant-review passed in 456.24 seconds, site-nav e2e passed in 354.04 seconds, report/spec/invariant checks passed.

### Merge repair findings

- F7: upstream and leaf both added effort-pin setup to phase-close.test.ts. Automatic merge retained duplicate model/effort YAML keys and two forkTranscript declarations. The real satellite-content suite now fails its three phase-close scenarios with `duplicated mapping key (7:1)`. Whole-repo lint also fails noRedeclare at line 298, citing earlier declaration at line 270. Source is the real test fixture dispatch through pretool/subagent-stop after integration, breaking configured merge verification. Keep one coherent skill pin and one transcript helper matching that pin. This is a rebase integration repair, with existing expectations preserved.
- Exact lint diagnostic confirmed via `bun run lint --diagnostic-level=error --max-diagnostics=10`: exit 1, forkTranscript redeclared. No other lint error reported.

No push attempted. No trailer preflight or merged command run. Generated backlink Python bytecode removed. All test runs completed without interruption. Next requested phase: check.fix under the merge skill's red-check rule.

## Re-check after merge repair F7 — 2026-10-03

Verdict: **ready**. Repair base: `9b52e3a60`. Reviewed head: `7fe9d8fc92aeeab153d99cbc3298fefaf95fb5c4`. Inspected only the one-file repair diff, its live fixture setup and repair commit. No new findings.

F7 repaired: fixture skill YAML now declares model/effort once using FIXTURE_PIN, and the sole forkTranscript helper uses that same pin. Removed the merge-created duplicate helper and hardcoded YAML pair. All existing outcome assertions remain unchanged. Earlier F1..F6 remain repaired.

Verification:
- `bun run test:satellite-content`: exit 0, 256 pass, 0 fail, 3547 assertions across 19 files in 22.19 seconds. All three previously failing phase-close scenarios pass, plus finalize.
- `bun run lint --diagnostic-level=error --max-diagnostics=10 && bun run hooks:parity && bun run contracts:verify`: exit 0. Lint checks 1117 files with no errors, parity 17 pass, contracts ok with existing warnings.
- Worktree clean. No code edits or commits during review. No documented runtime behavior changed, only test-fixture declarations deduplicated. No AREA.md changed. Full merge check remains for the merge phase.

Repair-range Test-Change trailer:
```text
Test-Change: .claude/skills/write-satellite-content/test/phase-close.test.ts merge F7: dedupe duplicated model/effort keys and redeclared forkTranscript after upstream+leaf pins collided; suite 256 pass, lint clean
```

The file matches src/test-files.ts. The cited real merge-check failures justify removing duplicate fixture declarations. This preserves the outcome assertions and enforces matching declared/observed effort. No expectation changed.

Operator actions: none. Next requested phase: merge.

## Merge retry — 2026-10-03

Prior reviewed head: `7fe9d8fc92aeeab153d99cbc3298fefaf95fb5c4`. Rebased without conflicts onto `a591cccb6ad01482ac9d0336bb8e24077576d568`. Current head: `573466d1577772668c854b96f7d5250539ea44b0`. Refreshed AKROGON_BASE to that target. All checks rerun because integration changed.

### Merge retry terminal results

Checked head: `573466d1577772668c854b96f7d5250539ea44b0`. Target: `a591cccb6ad01482ac9d0336bb8e24077576d568`. Every configured check and merge check exited 0. Full framework:verify core completed in 1531.99 seconds. All suites completed without interruption.

- `bun run hooks:parity`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-retry-qmrjgdc7/0.log`.
- `bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-retry-qmrjgdc7/1.log`.
- `bun run hooks:parity && bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-retry-qmrjgdc7/2.log`.
- `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-retry-qmrjgdc7/3.log`.
- `bun run hooks:selftest`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-retry-qmrjgdc7/4.log`.
- `bun run framework:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-retry-qmrjgdc7/5.log`.

F7 remains repaired inside the full run. Python bytecode removed. Worktree clean. No live external fixtures created.

### Competing-push retry

Push after green checks/preflight was refused non-fast-forward. Fetched and rebased without conflicts onto `ae2648643de46a2ccf2c9db287ee54469bb92b7d`. New head: `68f1d6e25947247d20588820d3bdb46b42d657d1`. Refreshed AKROGON_BASE. Every configured check and merge check reruns on the new integration.

### Competing-push retry terminal results

Checked head: `68f1d6e25947247d20588820d3bdb46b42d657d1`. Target: `ae2648643de46a2ccf2c9db287ee54469bb92b7d`. Full core completed in 1525.27 seconds. Every check passed.

- `bun run hooks:parity`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-competing-99k09wu0/0.log`.
- `bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-competing-99k09wu0/1.log`.
- `bun run hooks:parity && bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-competing-99k09wu0/2.log`.
- `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-competing-99k09wu0/3.log`.
- `bun run hooks:selftest`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-competing-99k09wu0/4.log`.
- `bun run framework:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-competing-99k09wu0/5.log`.

All runs completed. Generated Python bytecode removed. Worktree clean.

### Second competing-push retry

The second green push was refused non-fast-forward. Fetched emdash cleanup commits and rebased without conflicts onto `76f1d4cb31a187ccf5b63f38305f88771e9a142b`. New head: `306ea6a454f7549a04c6b4fae038199b9eb47b99`. Refreshed AKROGON_BASE. Repeating every check because code/integration changed.

### Second competing retry terminal results

Checked head: `306ea6a454f7549a04c6b4fae038199b9eb47b99`. Target: `76f1d4cb31a187ccf5b63f38305f88771e9a142b`. Full core completed in 1517.51 seconds. All checks passed.

- `bun run hooks:parity`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-competing2-nev2gi1_/0.log`.
- `bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-competing2-nev2gi1_/1.log`.
- `bun run hooks:parity && bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-competing2-nev2gi1_/2.log`.
- `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-competing2-nev2gi1_/3.log`.
- `bun run hooks:selftest`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-competing2-nev2gi1_/4.log`.
- `bun run framework:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-competing2-nev2gi1_/5.log`.

All runs completed. Generated bytecode removed. Worktree clean.

### Third competing-push retry

Push again refused non-fast-forward after green checks. Prior head: `306ea6a454f7549a04c6b4fae038199b9eb47b99`. Old base: `76f1d4cb31a187ccf5b63f38305f88771e9a142b`. Rebase target/refreshed AKROGON_BASE: `2c12c25e2c4cd767a55db14b044d883727ce7c95`. Resolved head: `1aa3fc65b72db2a713c762a16ceb502f4e297e75`. Range-diff in merge-range-diff-site-build.txt. Package conflicts preserve upstream sequential redirect-continuity legs, all site-build adoption steps, root guard/fast/core entrypoints and every leaf adoption. Local-business aggregation check retained. Obsolete entrypoint-restoration commit became empty because upstream keys are already preserved. No test expectation changed. All checks rerun.

### Third competing retry terminal results

Rebase target: `2c12c25e2c4cd767a55db14b044d883727ce7c95`. Rebased head: `1aa3fc65b72db2a713c762a16ceb502f4e297e75`. Configured checks all pass. Full merge check completed and returned exit 1.

- `bun run hooks:parity`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-competing3-xu6jwvem/0.log`.
- `bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-competing3-xu6jwvem/1.log`.
- `bun run hooks:parity && bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-competing3-xu6jwvem/2.log`.
- `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-competing3-xu6jwvem/3.log`.
- `bun run hooks:selftest`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-competing3-xu6jwvem/4.log`.
- `bun run framework:verify`: exit 1, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-competing3-xu6jwvem/5.log`.

### Merge repair findings

- F8: newly reached test:sb-mpa-meta exits 1 before its intended behavior proof. Output: `[FAIL] run-meta: output missing "gate failed: composition-coverage"; output missing "gate failed: analytics-id"`, followed by `ENOENT: No such file or directory: could not open the "node_modules" directory (open)` and `mpa-navigation: bun install failed`. Real merge source is the newly adopted upstream package command. The dependency installation failure prevents the scenario from exercising either guarded outcome.
- F9: newly reached test:emdash-kit exits 1. Output: `Cannot find package 'workerd' from .../test/emdash-kit/site/node_modules/miniflare/dist/src/index.js`, an unhandled error between tests, 113 pass / 1 fail / 1 error. Its fixture installation claimed 590 packages installed immediately before this error. Real merge source is the upstream adopted fixture suite. Diagnose and repair fixture dependency installation/runtime so the complete suite executes.

These are observed failed mandatory merge-check steps, not inferred coverage concerns. A should repair the real dependency/runtime cause without removing adopted checks or weakening their assertions. Neither error requires a secret or operator permission on current evidence. No incomplete/base-run claim made.

Other steps, including satellite-content F7, variant-review and restored report/invariant checks, completed and passed. No push attempted on this failed head. Prior push attempts were refused, so no leaf commit landed remotely. No broadcast or merged phase invoked. Generated Python bytecode removed. Next requested phase: check.fix under the merge skill's red-check rule.

## Re-check after merge repair F8/F9 — 2026-10-03

Verdict: **fix**. Repair base: `1aa3fc65b72db2a713c762a16ceb502f4e297e75`. Reviewed head: `bf0462acfff599f6617956bb2a27f11caba6c7bc`. Inspected only the three-file repair diff and affected dependency lifecycle/runner references. Earlier F1..F7 remain repaired. F8 is repaired. F9 remains open.

### F8 repaired

The navigation runner removes a dangling node_modules symlink before installing fixture dependencies. Warm `bun run test:sb-mpa-meta && bun run test:mpa-navigation` passes: meta-test reports both seeded failures, normal navigation completes five browser tests and every gate passes. Also moved the original navigation dependency tree temporarily under TMPDIR, making the meta-test's scratch symlink target absent. `bun run test:sb-mpa-meta` still exits 0. The original dependency tree is restored. Log: `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/review-f8-f9-cold-zkx_rg6q/mpa.log`.

### F9 remains reproducible from an absent fixture install

Removing mid-suite cleanup makes the warm suite pass: `bun run test:emdash-kit` exits 0, 115 pass, 622 assertions across 14 files. The scan-mojibake dependency-tree exclusion exists, so the old cleanup rationale is correctly removed.

However, the actual merge source also includes first execution with no installed fixture dependencies. Tested that state by moving the original emdash fixture node_modules tree under TMPDIR, running the exact package command, then restoring the original tree in finally. The suite installs 590 packages in cache-response.test.ts and both cache tests pass, but worker-response.test.ts still throws:

```text
error: Cannot find package 'workerd' from '.../.claude/skills/dev-build-astro/test/emdash-kit/site/node_modules/miniflare/dist/src/index.js'
113 pass
1 fail
1 error
618 expect() calls
Ran 114 tests across 14 files. [3.40s]
error: script "test:emdash-kit" exited with code 1
```

Exit 1. Full log: `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/review-f8-f9-cold-zkx_rg6q/emdash.log`.

Source: the same real adopted merge command and cold fixture dependency state that produced F9. Consequence: a fresh fixture install still makes mandatory framework verification red. This confirms the existing finding against A's repair, not an unrelated initial defect. The failed fixture files are directly touched by the leaf/repair. No unrelated-red/base-defect claim made. Removing cleanup alone has not repaired the complete dependency-resolution lifecycle. Fix the cold installation/import boundary so the same whole-folder command passes with the fixture dependency tree initially absent. Preserve the worker-response checks.

### Other verification

- `bun run lint --diagnostic-level=error --max-diagnostics=10 && bun run hooks:parity && bun run contracts:verify`: exit 0. Lint 1131 files, parity 17 pass, contracts ok with existing warnings.
- Cold-probe backup initially used rename across filesystems, which failed before changing either tree. Retried with shutil.move. Both original trees restored on success/failure. Only the two logs remain in the backup folder, no dependency copies or temporary helpers. Worktree clean.
- No code edits or commits during review. No AREA.md changed. No documented production behavior changed. Followed affected runner and dependency cleanup references, including the unchanged e2e lifecycle. No full merge_checks run during review.

### Repair-range Test-Change trailers

```text
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/cache-response.test.ts merge F9: remove mid-suite node_modules deletion that raced workerd resolution
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts merge F9: keep installed fixture tree; mojibake scan already skips node_modules
Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/run.js merge F8: unlink dangling node_modules symlink before bun install
```

All three files match src/test-files.ts. The existing merge failure justifies their fixture-lifecycle changes, and no existing outcome assertion changed. The F8 claim is confirmed even with a dangling target. The F9 trailer explains a useful change but does not establish the cold outcome, which is still red.

Operator actions: none. Next requested phase: check.repair for F9 only.


## check.repair F9 — 2026-10-03

Repair base: `bf0462acfff599f6617956bb2a27f11caba6c7bc`. Fixed head: `069b4ef824e5b4dc1dbbfbe8dd1b7d86de2014e2`. F9 repaired. F1..F8 remain repaired. Handed to A: none. Operator actions: none.

### Reproduction and repair

The real cold `bun run test:emdash-kit` command still failed before repair, despite `site/node_modules/workerd/lib/main.js` existing immediately afterward. A fresh Bun process running worker-response.test.ts then passed both worker tests. Log: `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/f9-probe-i97z9007/run.log` (113 pass / 1 fail / 1 error, missing workerd). This isolates the failure to installation during the existing Bun test process, rather than a missing lockfile dependency or worker behavior. No claim about Bun internals is needed.

- Test commit `8a7e17726`: adds a cold scratch suite regression. It copies the real skill without installed dependencies, preserves supporting repository paths, excludes itself to prevent recursive test runs, recreates the cache-before-worker discovery order, and executes the actual package command. Initial scratch copies discovered the worker first and passed, so they did not reproduce the reported source. The final regression does: missing workerd from Miniflare, 113 pass / 1 fail / 1 error inside the child, parent 0 pass / 1 fail. Red log: `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/f9-regression-red.log`.
- Fix commit `069b4ef82`: the package command runs the pinned frozen-lockfile fixture install before starting Bun's test process. Removes both in-process installation paths. Cache headers, redirect Location/status and adapter fallthrough assertions remain unchanged. Scratch ancestor mapping and lint corrections are included. Regression then exits 0, 1 pass / 2 assertions. Green log: `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/f9-regression-green.log`.
- Full warm package command: 116 pass / 624 assertions / 15 files, exit 0. Log: `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/f9-suite-green.log`.
- Full actual cold package command, with the original fixture dependency tree moved under TMPDIR and restored in finally: 116 pass / 624 assertions / 15 files, exit 0. Log: `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/f9-fixed-cold-rmxiwir2/run.log`. Original tree restored, backup directory holds only its log. The nested scratch regression also passed during this run. No temporary helper was saved in the worktree.
- Lint: exit 0, 1132 files. Log: `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/f9-lint.log`. Initial forEach lint error corrected before fix commit.

### Done-criterion evidence

1. Prior complete owned-area-script proof is reused for unchanged suites, including the latest completed merge run where every owned step passed. This pass changes only the upstream EmDash fixture installation boundary. The affected whole-folder command passes warm and cold as above.
2. Prior I4 proof is reused for unchanged removed/replaced checks, with open invariant/meta procedures retained. Reran report coverage, spec contracts, meta content and invariant adherence: all pass, including 22 Bun tests / 32 assertions, meta spec cases and 7 invariant scenarios. Final invariant output: `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/f9-criteria.log`. F9 has explicit failing-before/passing-after evidence.
3. Reran all converted runner aggregation proofs plus merge wiring: 21 pass / 65 assertions across nine files, and design-impeccable 2 pass / 4 assertions. Logs: `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/f9-aggregation.log`, `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/f9-design-aggregation.log`.
4. Every configured checks command was launched against refreshed base `2c12c25e2c4cd767a55db14b044d883727ce7c95`; terminal results follow below. No merge_checks run in check.repair.

No AREA.md or production behavior changes. Searched skill/kit docs and reference index for the affected fixture command and found no documented claim to update. The dependency lifecycle change is justified by the real mandatory merge failure. All changed existing matched test files have individual Test-Change trailers citing F9. The new regression needed no prior assertion change. Worktree clean after the fix commit.

### Configured checks terminal results

- `bun run hooks:parity`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-f9-s2zhvy2r/parity.log`.
- `bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-f9-s2zhvy2r/contracts.log`.
- `bun run hooks:parity && bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-f9-s2zhvy2r/test.log`.
- `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-f9-s2zhvy2r/test_changed.log`.
- `bun run hooks:selftest`: exit 0, log `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/check-repair-f9-s2zhvy2r/selftest.log`.

All configured checks pass. No remaining Fix or operator action. Next requested phase: merge.


## Merge after F9 repair — 2026-10-03

Rebase target: `2c12c25e2c4cd767a55db14b044d883727ce7c95`. Prior reviewed and resolved head: `069b4ef824e5b4dc1dbbfbe8dd1b7d86de2014e2`. Fetch succeeded; rebase reported up to date. No conflicts or integration changes. Refreshed akrogon config still reports the same base. Worktree is clean.

Reuse the unchanged successful five configured checks from check.repair at this exact head and base (`check-repair-f9-s2zhvy2r/results.json` and individual logs recorded above). Full merge check rerun: `bun run framework:verify`, exit 0, 1896.33 seconds. Log: `/tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/merge-f9-xhm_az8j/verify.log`; terminal result JSON alongside it. Core completed in 1760.69 seconds. F8 test:sb-mpa-meta passed, F9 test:emdash-kit 116 pass, EmDash e2e passed, every remaining step including variant review and invariant adherence passed. Network audit logged Lighthouse warnings and still passed. No advisory command configured.

Completion-owner briefs were gathered previously into `merge-completion-briefs.md` and reread in this pass before any folder move. No remaining Fix, Nit or operator action. Push/preflight results follow.

First preflight refused generated untracked Python bytecode under the backlink scripts. Removed only that test-generated __pycache__ directory. This corrects the preceding clean-worktree claim: tracked files were clean, and generated bytecode needed cleanup. No code or integration changed. Repeating preflight without rerunning unchanged successful checks.

Final preflight: `akrogon phase test-cleanup-content-design merged --slot B --check` printed `ok`. Fast-forward push succeeded: `2c12c25e2..069b4ef82 HEAD -> main` on origin. Tested and pushed full head: `069b4ef824e5b4dc1dbbfbe8dd1b7d86de2014e2`.
