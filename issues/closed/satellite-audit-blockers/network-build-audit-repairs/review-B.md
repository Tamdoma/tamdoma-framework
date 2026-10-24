# Review B: network-build-audit-repairs

Date: 2026-10-19. Phase: check.review (initial, blind).
Base: `c71f316ec937efa3739b8ac2e8ecf6f1863dc313`.
Reviewed head: `85944dbb4c6a3c4b6dfaf39155cebfd8395f6e3c`.
Verdict: **fix**.

## Fixes

### F1 — Default-policy provenance does not contain a version

Source: a real network-comparison invocation using the legacy overlap marker, including the in-flight networks this leaf repairs. `satelliteConfigSchemaDefault` (`satellite-ledger.ts:268`) returns the schema `$id`; `resolveOverlapThreshold` (`audit-core.ts:331`) places that identifier in `sourceVersion`, and `pairwiseResults`/`pair` emit it as `threshold_source_version`.

The current value is `https://tamdoma.local/schemas/seo/satellite-network/satellite-network-config.schema.json`. This is an unversioned schema identity, not a policy version. The schema separately declares version `0.6.0`. Consequently every marker-based comparison currently records a source and threshold but omits the version of the default policy used. This violates the locked overlap-threshold decision requiring comparison output to record the default policy **with its version**. This is an output-contract defect today, not a hypothetical change to the threshold.

Trace: `check review-B-policy-provenance: 0 implementation/check-review-B-policy-provenance-1792445841859-712906.log`, read back with `akrogon log`, printed:

```json
{"policy":{"value":0.3,"schemaId":"https://tamdoma.local/schemas/seo/satellite-network/satellite-network-config.schema.json"},"schemaVersion":"0.6.0"}
```

Record the actual version of the schema-backed policy in the comparison provenance. Plan D1/D2 and the marker test currently equate the version with `$id`, so those expectations also need correction against the locked design. Preserve the schema default as the single threshold definition and leave raw config hashes unchanged. Prove the corrected version through the existing marker network-comparison fixture and post-audit validation.

## Verification

Read the brief, design, plan, implementation report, reference index, skills area, audit skill, changed quickref and all three changed validation pages. No AREA.md changed. No lesson removal or claim needed evidence review. No debate artifacts were produced (`debate: no`). No peer review was read. No code was changed or committed.

The four behavior repairs otherwise follow the scoped design: exact marker resolution preserves other halts, the sampler retains required kinds and fills extras, only sitemap-authorized noindex pages skip seo while requiring the renderer's exact meta, and planner/draws/audit consume the shared geography rule. The renderer actually emits the meta string checked by the audit (`dev-render-satellite/scripts/render-page.ts:448`). Lighthouse, contrast and replay consumers all use the same sampler. The comparison schema and writer both use `2.1.0`.

Read back the implementation's kept red and green logs. Base reproductions show the marker halt, `3 < 5` sample halt, `page-2:seo` failure, and inherited-region TypeError. The final full fixture sweep passes all new cases, the tampered-binding case, existing overlap cases and rendered-review regressions:

- `check audit-fixtures-full: 0 implementation/check-audit-fixtures-full-1792445638852-653638.log`.
- `check plan-suite: 0 implementation/check-plan-suite-1792445672731-681379.log`.
- `check satellite-network-suite: 0 implementation/check-satellite-network-suite-1792445699966-689566.log`.
- `check fixture-network: 0 implementation/check-fixture-network-1792445708487-695968.log`.
- Configured verification: report records `akrogon verify` green on the reviewed head; read back `implementation/check-cheap-1792445756554-699297.log`. No configured runner, filter or check changed in the diff. Existing green evidence was reused rather than rerunning unchanged suites.

The final noindex/identity helper correction passes the site ID instead of hardcoding site-1. The final sample proof retains independent required-page and count assertions and exercises the audit drift boundary. Its recorded inputs now match the intended smaller sample instead of the fixture helper's default all-pages recording. All final cases appear in the later full green fixture sweep. The corrections keep the required observable outcomes; they do not justify F1's incorrect version expectation.

Recording provenance independently checked: `check review-B-recording: 0 implementation/check-review-B-recording-1792445858780-714152.log`, read back with `akrogon log`. Committed Lighthouse JSON and the chart's raw noindex recording have identical SHA-256 `ff87b7da89a15c1754c44578202718c7ed973b06cff24e3593248f4e6539d729`. No fresh Lighthouse or paid/live external operation was needed. No grants or operator actions apply.

Review diagnostics were kept through `run-check`: `review-B-diff`, `review-B-context`, `review-B-contracts`, `review-B-integration`, `review-B-policy-provenance`, and `review-B-recording`. Two inspection commands (`review-B-threshold-coverage`, `review-B-fixture-source`) ended 1 solely because the installed skill's referenced `../lesson-rule.md` was absent and a subsequent filename search found no copy. These were documentation searches, not failed product tests or configured checks. No reusable Nit or lesson write is proposed.

## Test-Change trailers

Path classification checked against installed akrogon's `src/test-files.ts`.

`919a3cf010fa6e21148bdec3d5f4bb022b3de519`:

- `Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts adds marker-resolution, minimum-sample, noindex-floor and shared-geography cases; retargets THRESHOLDS_NOT_CALIBRATED to url_slug_jaccard_threshold, replaces LIGHTHOUSE_SAMPLE_TOO_SMALL with a passing minimum-coverage case, extends 'content overlap is text-sensitive' with threshold/threshold_source assertions, and mirrors the effective-site rule in writeRendererArtifacts (per_site_overrides city, inherited region)`.
- `Test-Change: .claude/skills/test-audit-satellite-network/test/fixtures/lighthouse-12.8.2-noindex.json new input — raw Lighthouse 12.8.2 recording (2026-10-19, runLighthouse command form) proving the noindex seo 63 floor case; source issues/chart/satellite-audit-blockers/proofs/`.

`85944dbb4c6a3c4b6dfaf39155cebfd8395f6e3c`:

- `Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts implementation-era test corrections — the noindex/identity helper runPerSiteExpecting takes the site id, the minimum-sample case records the expected list per leg and calls sampledPageFiles on the resolved site root (matching the audit's absolute paths); no existing expectation changed beyond the planned retarget/replace from the plan commit`.

Judgment: retargeting/replacing old halt assertions follows criteria 1 and 2, fixture geography changes follow criterion 4, and the recording is byte-identical to its cited real source. Implementation-era helper/sample corrections have the concrete causes described above. F1 identifies the remaining incorrect provenance expectation.

## Nits and operator actions

None.

## 2026-10-19 check.repair

Read both initial reviews, brief, design, plan and implementation report. A's verdict is ready with no Fixes. B's F1 is the only open Fix. Current head remains `85944dbb4c6a3c4b6dfaf39155cebfd8395f6e3c`; worktree is clean.

Confirmed the producer still emits `policy.schemaId` as `sourceVersion`, and the existing marker comparison case explicitly asserts `overlap.threshold_source_version === schemaId`. Evidence: `check repair-B-disposition: 0 implementation/check-repair-B-disposition-1792445987434-722245.log`, read back with `akrogon log`.

No repair commits or code changes in this pass. No proofs rerun because no proof inputs changed. No operator actions or reusable Nits remain. The existing runner and fixture cover this repair; no new machinery or external operation is required.

### Handed to A

- **F1** — Exception: correction of a test expectation. Correct the marker comparison's existing schema-ID expectation and plan D1/D2 against the locked requirement to record the default policy's version, repair the producer accordingly, and prove it through `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'overlap marker passes per-site'` via `akrogon run-check`, with red-before/green-after evidence and current configured verification. B cannot change that existing expectation under check.repair's ownership rule.

## 2026-10-19 check.review after check.fix

Verdict: **ready**. F1 resolved. No new Fixes, Nits or operator actions.

Prior reviewed base: `c71f316ec937efa3739b8ac2e8ecf6f1863dc313`.
Prior reviewed head: `85944dbb4c6a3c4b6dfaf39155cebfd8395f6e3c`.
Handed-off base: `c71f316ec937efa3739b8ac2e8ecf6f1863dc313`.
Reviewed repaired head: `57bdaeaa18ba36920d3a93c23a9ea603a7936940`.

Re-read skill, ponytail, brief, design, plan including the dated correction, implementation report and prior B review. Independently computed `git range-diff` between the recorded ranges: the two original commits are unchanged, with only `d2ffd219c` and `57bdaeaa1` added. Reviewed only those repairs. Worktree clean; no review code changes or commits.

F1's producer now reads the schema's `_schema_version` const and returns `schemaVersion`; the resolver passes it to the existing pairwise output. The shipped value is `0.6.0`. The corrected marker fixture compares output against that schema version independently of the producer helper. Threshold 0.3, marker handling, explicit values and raw config remain unchanged by the repair. The dated plan note supersedes D1/D2's schema-ID choice while retaining the locked design. The changed overlap-validation documentation accurately states what the version field contains. No AREA.md or lesson files changed.

Evidence read back through `akrogon log`:

- `check recheck-B-repair-diff: 0 implementation/check-recheck-B-repair-diff-1792446468813-782809.log` — independent range-diff, complete repair diff, commits/trailers and affected documentation.
- `check f1-red-version: 1 implementation/check-f1-red-version-1792446040091-726870.log` — corrected marker fixture fails its provenance assertion before the producer fix.
- `check f1-green-version: 0 implementation/check-f1-green-version-1792446055979-729842.log` — same planned marker fixture passes after the fix, exercising near-copy blocking, distinct-pair passing and post-audit validation.
- `check f1-fixtures-full: 0 implementation/check-f1-fixtures-full-1792446140140-735261.log` — current full audit sweep includes all four repair cases and existing regression cases.
- `check f1-ledger-suite: 0 implementation/check-f1-ledger-suite-1792446166527-747709.log` — 78 tests pass, none fail.
- Configured `akrogon verify` reported green on the repaired head in the implementation report; read back `implementation/check-cheap-1792446197495-752698.log`. No check command or runner configuration changed. Current proof runs follow the final test/helper changes; unchanged proof evidence remains applicable. No redundant rerun needed.

Repair Test-Change trailer (`d2ffd219ccf106fd4b9ea04279f7eec3be43e3b0`):

`Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts corrects one expectation — threshold_source_version === config schema _schema_version const — per design.md 1a 'the default policy (with its version)' and review-B F1`

Accepted: the existing assertion's correction cites the locked design and F1's traced real marker-comparison source. The test remains at the same boundary and has red-before/green-after evidence. The product commit changes no test files. Prior trailers retain the initial review's judgment. No reusable Nit remains to record and no external/live action was required.

## 2026-10-19 merge attempt b8218508-8af6-4724-badc-df492960783b

Applied top and rejected head: `57bdaeaa18ba36920d3a93c23a9ea603a7936940`. Rebase target: `c71f316ec937efa3739b8ac2e8ecf6f1863dc313`. The command already applied the top; B neither fetched nor rebased.

Initial verify run `c082cc5e-f4bd-48ab-ae9b-0480635b353e` was red. Read `implementation/check-verify-1792446786246-785362.log` through `akrogon log`. Configured failing command and arguments:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Failing nested command: `bun .claude/workspaces/seo/satellite-network/scripts/verify-satellite-vocabulary-enums.ts` (`test:satellite-vocabulary-enums`). Output:

```text
ENUM_CHECK FAIL
  ENUM_UNMAPPED .claude/skills/test-audit-satellite-network/data/network-comparison.schema.json/properties/pairwise/items/properties/threshold_source values=["config","schema_default"]
```

Cause is in the leaf: its added schema enum had no owner-table registration. Mechanical repair `5ee9b523642b53cd4bad131d8dbefcc6f8273522` adds the new schema-owned literal list to the existing registration table. No existing expectation, runner semantics, locked decision or live operation changed. The changed script is outside the test-file path rule; no Test-Change trailer is required. Commit evidence: `check merge-B-enum-commit: 0 implementation/check-merge-B-enum-commit-1792446839611-1023706.log`, read back with `akrogon log`. Diff whitespace check: `check merge-B-register-enum: 0 implementation/check-merge-B-register-enum-1792446839454-1023629.log`.

Rerun started with `akrogon verify --attempt b8218508-8af6-4724-badc-df492960783b` on repaired head `5ee9b523642b53cd4bad131d8dbefcc6f8273522` (run `1c303427-39f1-4292-96a7-23bbb07f6685`). Completion owner's ISSUE.md and its sole leaf brief have been read.

Rerun result: `verify verify: 0 implementation/check-verify-1792447123928-1023816.log`; `verify merge 5ee9b523642b53cd4bad131d8dbefcc6f8273522: green`. The full configured merge check passed. Read its kept log with `akrogon log`; the enum check now passes. The original red is fixed by the registration, not classified as inconsistent or known-red. No advisory command is configured.
