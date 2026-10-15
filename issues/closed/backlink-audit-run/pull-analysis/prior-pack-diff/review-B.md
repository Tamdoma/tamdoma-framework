# Review B: prior-pack-diff

Verdict: fix

Base: `9c83efac607b3305778d6657099d1a63129c4376`
Reviewed head: `3bd6c47ffb75b773830e6a85474e63129d1ed17f`
Initial blind review. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read. Worktree clean before and after review. No code edits or commits.

## Fixes

### F1: Required prior findings collections silently default to empty

Location: `.claude/skills/test-audit-backlink-portfolio/scripts/lib/run-diff.ts:352-353`.

Criterion: brief done-criterion 2 requires an invalid prior file to refuse and name its file or field. The real writer's `BacklinkAuditFindings` interface in `subroutines/analysis/findings-consolidate.md` requires both `patent_findings` and `coverage_findings` arrays. The reader substitutes `[]` for absent or null values rather than validating those required fields.

Boundary reproduction: materialize the committed analysis-second writer outputs and promoted pack, remove only those two fields from prior findings.json, then invoke the production diff CLI. It exits 0 and writes a comparison. It reports zero resolved surges instead of refusing the invalid prior file, and fabricates unavailable coverage for the absent collection. This is an explicit invalid-prior criterion scenario, not an allegation that a valid writer normally omits these fields. Require these collections at the boundary and add refusal coverage for missing/null required collections.

### F2: A supported no-surge trace aborts the diff

Location: `.claude/skills/test-audit-backlink-portfolio/scripts/lib/run-diff.ts:239-254`.

Realistic source: a real analysis of a site with existing backlinks but none first seen in the detector's selected 14-day window. `subroutines/analysis/patent-surge-detection.md` procedure 7-10 explicitly emits one `severity: info`, `pattern_name: no surge detected` trace when the surge threshold is unmet, using the observed temporal metrics. Procedure 15 writes that trace verbatim to analysis/surge-findings.json. `libraries/patent-finding-contract.md` defines its valid trace ID from window_start/window_end. That file flows through readCurrentInputs -> surgeFindings -> surgeSignature without excluding traces, and zero is rejected before even choosing the baseline branch. The same problem affects a valid trace retained in a promoted prior findings.patent_findings.

Consequence: an ordinary clean audit cannot complete the diff/consolidation/report sequence, including a first audit. This breaks the live producer/consumer contract and the design requirement that the reader follow the real findings writer schema. The new RunDiff hard-fail text about nonpositive counts must distinguish valid trace records from actual surge records rather than rejecting valid upstream output.

Boundary reproduction: use the real recorded tree, replace its target surge entry with the contract's clean trace (empty evidence arrays, 14 zero daily counts, first_seen_row_count=0, window_link_count=0, severity info, valid trace SHA-1). Production CLI exits 1 with `INVALID_INPUT: .../analysis/surge-findings.json: invalid window_link_count 0`. The reproduction constructs a valid stage output to exercise the source traced above. It does not claim this was another live Claude capture. Handle clean traces before positive-count surge identity computation and cover that contract at the CLI boundary.

## Verification

- `akrogon verify` on reviewed HEAD exited 0: `reuse receipt 8e4c74f2-1b16-4cb1-a50d-86802258c0c9 tree=5bed729b8a545fc51732b9fd114b90ffc9691ff1`. No full-suite rerun was needed after this current-tree receipt.
- Inspected implementation/check-cheap-1792019297130-3117390.log: planned framework:verify:cheap includes the spine suite, 34 pass / 0 fail. Planned runner remains enabled, with only the explicitly retired fixture verifier removed. The latest commit only adds Test-Change trailers.
- Dependency setup before the focused boundary probe: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`, exit 0, no dependency changes.
- Reproduction command from this worktree: `python /home/ivan/Work/infra/tamdoma/framework/issues/open/backlink-audit-run/pull-analysis/prior-pack-diff/review-B-probe.py`. Results are saved in review-B-probe.log. Every temporary run/pack is automatically removed by TemporaryDirectory, including on failure.
- Recorded analysis-second prior findings equal analysis-happy output findings as parsed JSON. The nine-artifact pack, second-run cluster changes, competitor values, toxic-host changes, script-produced diff and embedded findings are present.
- Reviewed changed docs against current stage/writer contracts and the reference index. Existing coverage missing-entry -> unavailable behavior predates this leaf and is explicitly excluded from its binding decisions, so it is not raised as a new Fix. No AREA.md or LESSONS.md is changed. No live mutation or external call was needed.
- Existing red evidence demonstrates the missing implementation boundary before implementation. Neither current spine tests nor refusal tests catch F1 or F2. Both need regression coverage as part of repair.

## Test-Change trailer judgment

The 238 trailers below were inspected against `src/test-files.ts` in the registered akrogon repository. Fixture deletions are authorized by brief criterion 5. Re-captures and changed pull slices are authorized by plan D5-D7 and the two-audit proof requirement. The deleted single-cohort CSV pair pointed into the explicitly retired fixture tree, so removing that pair and adjusting its aggregation assertion is supported by that source. The surviving manifest-pair and analysis checks remain. The new spine cases have a brief/plan source and do not change old expectations. The recording README and capture driver changes describe/support the same capture work. No unsupported existing expectation change found.

Exact trailers in base..HEAD:

```text
3bd6c47ff
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/pretool-toolu_01H8JeWsgRr3aY4YZKAyQUW5.json superseded by re-capture under plan D6; capture files name the session's tool-use ID
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/captures/pretool-toolu_01Ghobigoh3DADQPh4Kh3MKF.json superseded by re-capture under plan D6; capture files name the session's tool-use ID
745630973
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/README.md gains the analysis-second and review-promote recording entries and capture ordering
641e99035
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/captures/posttool-toolu_01Ghobigoh3DADQPh4Kh3MKF.json re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/captures/posttool-toolu_01JoPEZpYFXNm2DsC48MsZLq.json re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/captures/pretool-toolu_01JoPEZpYFXNm2DsC48MsZLq.json re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/captures/subagentstop-a2e7ae583f00c6e20.json re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/captures/subagentstop-abc3fe0568be35109.json re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/competitor-benchmark.json re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/diff.json re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/link-grades.json re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/source-citation-client.json re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/source-citation-team.json re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/surge-findings.json re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/validation-pass-1-client.json re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/validation-pass-1-team.json re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/competitor-benchmark.csv re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/disavow-cumulative.txt re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/disavow.txt re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/findings.json re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/manifest.json re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/pass-2-note-client.md re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/pass-2-note-team.md re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/raw/backlinks.csv re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/raw/referring-domains.csv re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/raw/toxic-links.csv re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/raw/toxic-links-summary.json re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/report-client.md re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/report-team.md re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/meta.json re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/competitor-benchmark.csv re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/diff.json re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/findings.json re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/link-grades.json re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/report-client.md re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/report-team.md re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/toxic-links-summary.json re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/return.txt re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/review-log.md re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/session.json re-recorded by capture-review.ts over the new run-1 recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/transcript-child.jsonl re-recorded by capture-review.ts over the new run-1 recording
45b86c511
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/captures/posttool-toolu_016tjXoin7JNkJA3aUftdbRi.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/captures/pretool-toolu_016tjXoin7JNkJA3aUftdbRi.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/captures/subagentstop-a78e7b6db2a675450.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/handoff.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/input/manifest.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/input/raw/anchors.csv recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/input/raw/backlinks.csv recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/input/raw/competitors/fixture-rival-test/anchors.csv recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/input/raw/competitors/fixture-rival-test/backlinks.csv recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/input/raw/competitors/fixture-rival-test/manifest.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/input/raw/competitors/fixture-rival-test/referring-domains.csv recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/input/raw/referring-domains.csv recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/meta.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/analysis/clustered-anchors.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/analysis/competitor-benchmark.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/analysis/coverage-findings.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/analysis/diff.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/analysis/link-grades.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/analysis/shares.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/analysis/source-citation-client.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/analysis/source-citation-team.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/analysis/source-topicality-findings.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/analysis/surge-findings.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/analysis/validation-pass-1-client.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/analysis/validation-pass-1-team.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/classification.csv recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/cluster.csv recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/competitor-benchmark.csv recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/disavow-cumulative.txt recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/disavow-tld-aggressive.txt recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/disavow.txt recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/findings.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/manifest.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/pass-2-note-client.md recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/pass-2-note-team.md recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/raw/toxic-links.csv recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/raw/toxic-links-summary.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/report-client.md recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/report-team.md recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/unit-outcomes.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/output/unit-outcomes.json.lock recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/prior-pack/classification.csv recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/prior-pack/cluster.csv recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/prior-pack/competitor-benchmark.csv recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/prior-pack/diff.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/prior-pack/findings.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/prior-pack/link-grades.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/prior-pack/report-client.md recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/prior-pack/report-team.md recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/prior-pack/toxic-links-summary.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/return.txt recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/session.json recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second/transcript-child.jsonl recorded by capture-audit.ts --case analysis-second (real run-2 session over the promoted run-1 pack)
cecf0143e
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/posttool-toolu_01CmfQhFmGZXvjF34bBNqdAq.json re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/posttool-toolu_01H8JeWsgRr3aY4YZKAyQUW5.json re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/pretool-toolu_01CmfQhFmGZXvjF34bBNqdAq.json re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/subagentstop-a683b1fe3c1d03c56.json re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/subagentstop-a693685aca6c7d5bb.json re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/input/raw/backlinks.csv re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/input/raw/referring-domains.csv re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/meta.json re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/competitor-benchmark.json re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/diff.json re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/link-grades.json re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/source-citation-client.json re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/source-citation-team.json re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/surge-findings.json re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/validation-pass-1-client.json re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/validation-pass-1-team.json re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/competitor-benchmark.csv re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/disavow-cumulative.txt re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/disavow.txt re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/findings.json re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/manifest.json re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/pass-2-note-client.md re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/pass-2-note-team.md re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/raw/toxic-links.csv re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/raw/toxic-links-summary.json re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/report-client.md re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/report-team.md re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/return.txt re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/session.json re-recorded by capture-audit.ts (diff-stage session re-capture)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/transcript-child.jsonl re-recorded by capture-audit.ts (diff-stage session re-capture)
d06173299
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts gains --case analysis-second, run-1 materialize/promote/pack-snapshot, and diff-stage output checks
51d7b0bc4
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice/make-slice.py gains a toxic_host_rows helper, a spam-src-100.test baseline append, and a --run second drop of that host
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice/raw/referring-domains.csv gains the spam-src-100.test row
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice/raw/backlinks.csv gains the spam-src-100.test in-window backlink
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice/PROVENANCE.md documents the run-1 toxic host and the run-2 drop
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice-second/PROVENANCE.md documents the dropped flagged host
cf2327f7b
Test-Change: .claude/skills/test-audit-backlink-portfolio/scripts/test/fixture-runner-aggregation.test.ts brief criterion 5 deletes verify-diff-fixture.py and kit/fixtures/diff-vs-prior-run/; its aggregation case and the cohort CSV pair it fed are corrected to the surviving inputs
0f0d1ccfc
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice/make-slice.py gains --run second writing pull-slice-second/ with a post-scrub mutation table; default output unchanged
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice/PROVENANCE.md documents the --run second mutations
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice-second/PROVENANCE.md added: provenance pointer back to the shared writer
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice-second/manifest.json added: run_id/pulled_at 2026-10-14, tokens identical to run 1
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice-second/raw/anchors.csv added: one anchor dropped, one de-branded, one appended
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice-second/raw/referring-domains.csv added: spam-src-101.test row appended
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice-second/raw/backlinks.csv added: in-window spam backlink row appended
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice-second/raw/competitors/fixture-rival-test/anchors.csv added: src-074.test counts bumped
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice-second/raw/competitors/fixture-rival-test/referring-domains.csv added: identical to run 1
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice-second/raw/competitors/fixture-rival-test/backlinks.csv added: identical to run 1
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice-second/raw/competitors/fixture-rival-test/manifest.json added: identical to run 1
e93cfcdd3
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/01-baseline-no-prior-pack/current-run/classification.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/01-baseline-no-prior-pack/current-run/cluster.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/01-baseline-no-prior-pack/current-run/competitor-benchmark.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/01-baseline-no-prior-pack/current-run/findings.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/01-baseline-no-prior-pack/expected-diff.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/02-populated-second-run/current-run/classification.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/02-populated-second-run/current-run/cluster.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/02-populated-second-run/current-run/competitor-benchmark.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/02-populated-second-run/current-run/findings.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/02-populated-second-run/expected-diff.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/02-populated-second-run/prior-pack/classification.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/02-populated-second-run/prior-pack/cluster.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/02-populated-second-run/prior-pack/competitor-benchmark.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/02-populated-second-run/prior-pack/diff.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/02-populated-second-run/prior-pack/findings.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/03-partial-prior-pack-missing-cluster-csv/current-run/classification.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/03-partial-prior-pack-missing-cluster-csv/current-run/cluster.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/03-partial-prior-pack-missing-cluster-csv/current-run/competitor-benchmark.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/03-partial-prior-pack-missing-cluster-csv/current-run/findings.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/03-partial-prior-pack-missing-cluster-csv/expected-error.txt deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/03-partial-prior-pack-missing-cluster-csv/prior-pack/classification.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/03-partial-prior-pack-missing-cluster-csv/prior-pack/competitor-benchmark.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/03-partial-prior-pack-missing-cluster-csv/prior-pack/diff.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/03-partial-prior-pack-missing-cluster-csv/prior-pack/findings.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/04-schema-version-mismatch/current-run/classification.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/04-schema-version-mismatch/current-run/cluster.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/04-schema-version-mismatch/current-run/competitor-benchmark.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/04-schema-version-mismatch/current-run/findings.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/04-schema-version-mismatch/expected-error.txt deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/04-schema-version-mismatch/prior-pack/classification.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/04-schema-version-mismatch/prior-pack/cluster.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/04-schema-version-mismatch/prior-pack/competitor-benchmark.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/04-schema-version-mismatch/prior-pack/diff.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/04-schema-version-mismatch/prior-pack/findings.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/05-persisting-surge/current-run/classification.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/05-persisting-surge/current-run/cluster.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/05-persisting-surge/current-run/competitor-benchmark.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/05-persisting-surge/current-run/findings.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/05-persisting-surge/expected-diff.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/05-persisting-surge/prior-pack/classification.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/05-persisting-surge/prior-pack/cluster.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/05-persisting-surge/prior-pack/competitor-benchmark.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/05-persisting-surge/prior-pack/diff.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/05-persisting-surge/prior-pack/findings.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/06-new-and-resolved-surge/current-run/classification.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/06-new-and-resolved-surge/current-run/cluster.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/06-new-and-resolved-surge/current-run/competitor-benchmark.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/06-new-and-resolved-surge/current-run/findings.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/06-new-and-resolved-surge/expected-diff.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/06-new-and-resolved-surge/prior-pack/classification.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/06-new-and-resolved-surge/prior-pack/cluster.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/06-new-and-resolved-surge/prior-pack/competitor-benchmark.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/06-new-and-resolved-surge/prior-pack/diff.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/06-new-and-resolved-surge/prior-pack/findings.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/07-toxic-tail-changes/current-run/classification.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/07-toxic-tail-changes/current-run/cluster.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/07-toxic-tail-changes/current-run/competitor-benchmark.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/07-toxic-tail-changes/current-run/findings.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/07-toxic-tail-changes/expected-diff.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/07-toxic-tail-changes/prior-pack/classification.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/07-toxic-tail-changes/prior-pack/cluster.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/07-toxic-tail-changes/prior-pack/competitor-benchmark.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/07-toxic-tail-changes/prior-pack/diff.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/07-toxic-tail-changes/prior-pack/findings.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/08-missing-current-run-id/current-run/classification.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/08-missing-current-run-id/current-run/cluster.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/08-missing-current-run-id/current-run/competitor-benchmark.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/08-missing-current-run-id/current-run/findings.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/08-missing-current-run-id/expected-error.txt deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/08-missing-current-run-id/prior-pack/classification.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/08-missing-current-run-id/prior-pack/cluster.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/08-missing-current-run-id/prior-pack/competitor-benchmark.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/08-missing-current-run-id/prior-pack/diff.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/08-missing-current-run-id/prior-pack/findings.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/09-segmented-benchmark-migration/current-run/classification.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/09-segmented-benchmark-migration/current-run/cluster.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/09-segmented-benchmark-migration/current-run/competitor-benchmark.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/09-segmented-benchmark-migration/current-run/findings.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/09-segmented-benchmark-migration/expected-diff.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/09-segmented-benchmark-migration/prior-pack/classification.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/09-segmented-benchmark-migration/prior-pack/cluster.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/09-segmented-benchmark-migration/prior-pack/competitor-benchmark.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/09-segmented-benchmark-migration/prior-pack/diff.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/09-segmented-benchmark-migration/prior-pack/findings.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/10-unavailable-coverage/current-run/classification.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/10-unavailable-coverage/current-run/cluster.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/10-unavailable-coverage/current-run/competitor-benchmark.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/10-unavailable-coverage/current-run/findings.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/10-unavailable-coverage/expected-diff.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/10-unavailable-coverage/prior-pack/classification.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/10-unavailable-coverage/prior-pack/cluster.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/10-unavailable-coverage/prior-pack/competitor-benchmark.csv deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/10-unavailable-coverage/prior-pack/diff.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/10-unavailable-coverage/prior-pack/findings.json deleted; fixture oracle superseded by script-driven spine diff tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/INDEX.md deleted; fixture oracle superseded by script-driven spine diff tests
94f3bba30
0c86fe9e6
Test-Change: .claude/hooks/tests/backlink-audit-spine.test.ts adds second-audit, refusal, semantic and deletion cases for the planned diff script; no existing expectation changed
```

## check.repair — 2026-10-15

Starting head: `3bd6c47ffb75b773830e6a85474e63129d1ed17f`.
Repaired head: `02025944e`.

Read both initial reviews. A has no Fixes. B F1 and F2 are repaired, with one reproduction test commit followed by one fix commit per finding. No existing assertion, fixture, or recording was changed. No locked design decision, agent instructions/output shape, or live action changed, so no new capture was required. No operator actions or handoffs to A remain. No reusable Nit is held by B.

### F1 repaired

- Reproduction commit: `7a06ac2d2`.
- Fix commit: `3e77a6023`.
- Removed both required-field `?? []` defaults in readPriorPack, passing file and field into the existing array validators. Missing/null fields now refuse instead of being reinterpreted as empty valid data. This also handles the same failure for either collection without new parsing helpers.
- Command before fix: `akrogon run-check --name repair-f1-red -- bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts --test-name-pattern 'missing or null prior findings collections'`, exit 1. Expected CLI status 1, received 0. Log: `implementation/check-repair-f1-red-1792019649764-3293316.log`.
- Same test after fix: `akrogon run-check --name repair-f1-green -- bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts --test-name-pattern 'missing or null prior findings collections'`, exit 0, 1 pass / 0 fail. Covers absent and null for each collection and names findings.json plus the affected field. Log: `implementation/check-repair-f1-green-1792019655520-3296025.log`.

### F2 repaired

- Reproduction commit: `2cf92d253`.
- Fix commit: `02025944e`.
- The shared surge reader excludes the producer's fixed `no surge detected` trace discriminator before calculating a surge signature, on both current and prior inputs. Actual surge records still require positive link counts. Contract text now states this distinction. Before: every detector record entered positive-count surge identity computation. After: clean traces never enter the surge comparison.
- Command before fix: `akrogon run-check --name repair-f2-red -- bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts --test-name-pattern 'zero-link clean traces'`, exit 1. Expected CLI success, received `INVALID_INPUT: .../analysis/surge-findings.json: invalid window_link_count 0`. Log: `implementation/check-repair-f2-red-1792019675416-3304973.log`.
- Same test after fix: `akrogon run-check --name repair-f2-green -- bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts --test-name-pattern 'zero-link clean traces'`, exit 0, 1 pass / 0 fail. Current clean trace correctly resolves prior actual surges, then clean traces on both sides yield no surge changes. Log: `implementation/check-repair-f2-green-1792019687452-3310389.log`.

### Repair Test-Change trailers

```text
7a06ac2d2
Test-Change: .claude/hooks/tests/backlink-audit-spine.test.ts review-B F1 and brief criterion 2 require invalid prior findings to refuse instead of defaulting required writer collections
2cf92d253
Test-Change: .claude/hooks/tests/backlink-audit-spine.test.ts review-B F2 traces the supported zero-link clean-window output of patent-surge-detection through the diff CLI on both sides
```

### Committed-head verification

`akrogon verify` on committed head `02025944eacfe95ec80e6d8e19541348e3c9eb4c` exited 0: `verify leaf 02025944eacfe95ec80e6d8e19541348e3c9eb4c: green`. Planned `framework:verify:cheap` passed, including all 36 spine tests (310 expectations), comprising the original 34 planned proofs plus the two reproductions. All criteria 1-5 were rerun because run-diff.ts and the spine test changed. The planned proofs written before this repair passed on the repaired head, including byte-for-byte recorded diff equality and downstream findings embedding. Log: `implementation/check-cheap-1792019715949-3311871.log`. No merge_checks were run. Final worktree is clean.

## merge — 2026-10-15, attempt b00ef851-163f-4cc5-9d61-6b2ba661e6e7

Rebase target / AKROGON_BASE: `9c83efac607b3305778d6657099d1a63129c4376`.
Prompted stack top and tested head: `02025944eacfe95ec80e6d8e19541348e3c9eb4c`.
The command already prepared the branch. HEAD matched the prompted top, no additional rebase/fetch/commit was performed, and the worktree is clean.

`akrogon verify --attempt b00ef851-163f-4cc5-9d61-6b2ba661e6e7` exited 1, `verify merge 02025944eacfe95ec80e6d8e19541348e3c9eb4c: red`.

Configured failing merge command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Log: `implementation/check-verify-1792019801778-3350263.log`.
Setup passed: `implementation/check-setup-1792019755956-3350263.log`.
The cheap check and spine tests passed. Full hooks:selftest had 3679 pass / 3 fail, preventing the remaining verify stages from running.

### Merge failures handed to A

- M1: `.claude/hooks/tests/validate-handoff-schema.test.ts:2450`: `Stale KNOWN_OBJECT_INPUT_DEFECTS entries (remove them): test-audit-backlink-portfolio/analysis/diff-vs-prior-run:current_run_artifacts`. Source: this leaf replaced the old object input with manifest_path. The test's debt inventory still expects the removed object input. Correcting this test expectation belongs to A.
- M2: `.claude/hooks/tests/validate-handoff-schema.test.ts:2484`: `New subroutine-required keys the owning skill marks optional: test-audit-backlink-portfolio/analysis/diff-vs-prior-run:manifest_path`. Source: this leaf added manifest_path as a required subroutine input while the owning skill exposes it as optional. A must reconcile the actual route contract, preserving the requirements of other routes, rather than suppressing a real conflict.
- M3: `.claude/hooks/tests/verify-aliases.test.ts:286`: `fast steps, base verify test files and base verify script names missing from framework:verify`, `missingNames: ["test:backlink-diff-fixture"]`, `missingFast: []`, `orphaned: []`. Source: brief criterion 5 explicitly deletes the fixture-only Python verifier and its command, but the closure guard still requires that script name. A must reconcile the guard with the authorized deletion without weakening retention of real tests. A test expectation correction is outside B's merge scope.

All three causes are directly in the leaf diff, so the unrelated-failure retry rule does not apply. No test expectations were changed at merge. No push or merged --check was attempted, and no completion or broadcast occurred. The completion owner's epic leaf briefs were gathered before the attempted landing.

Required handoff proof: A records the command above red on rejected head/base, repairs it, and reruns the same command and arguments through the merge-ending check.fix exception, recording the rerun head/base and green result in implementation/report.md. The subsequent B review confirms that evidence and the repair diff.

## check.review re-check — 2026-10-15

Verdict: fix (verification gap F3).
Prior reviewed/rejected base: `9c83efac607b3305778d6657099d1a63129c4376`.
Prior reviewed/rejected head: `02025944eacfe95ec80e6d8e19541348e3c9eb4c`.
Handed-off base: `9c83efac607b3305778d6657099d1a63129c4376`.
Reviewed repair head: `6c9309f0e1427d52a163ff5e5eb2aaf841ac05b9`.

Computed `git range-diff 9c83efac607b3305778d6657099d1a63129c4376..02025944eacfe95ec80e6d8e19541348e3c9eb4c 9c83efac607b3305778d6657099d1a63129c4376..6c9309f0e1427d52a163ff5e5eb2aaf841ac05b9`: the 16 previous commits are unchanged, and only c626bfdaa, 4c8e93b52, and 6c9309f0e are added. Reviewed only those repairs. Worktree remains clean. No code edits or commits during re-check.

### Prior findings

- F1/F2 remain repaired, untouched by this repair. Latest cheap log proves all 36 spine tests still pass.
- M1: resolved by removing the stale debt entry for the input retired by plan D4.
- M2: the new manifest_path requirement is catalogued with the same route-specific optional-at-parent contract as sibling stages. The owning skill supports setup before a manifest exists, while the analysis stage requires the existing run manifest. This does not change agent instructions or the actual required subroutine input.
- M3: resolved for the real retired verifier command, `python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-diff-fixture.py`. The guard now recognizes Python runner paths and retains its checks for live files and mixed live/deleted Bun commands. Added Python expectations cover retired, retained, and flagged invocation forms. Brief criterion 5 supplies the source for the expectation correction.

### F3: The red merge command has not been rerun on the repaired head

Location: `implementation/report.md`, check.fix section, final paragraph.

The prior merge's configured full verification command failed. The report records that failure only with an abbreviated command, then records a narrower two-file reproduction and the cheap check as green. It explicitly says: `No merge_checks run by A beyond the recorded reproducer rerun inside cheap/verify; the merge attempt reruns the full chain itself.` The cheap command does not run hooks:selftest or the core verification stage. The narrow two-file proof is useful but is not a green result for the rejected full command.

This is a material repair-verification gap required to block by check-issue's re-check-after-red-merge rule. The failed merge stopped before the core stage, so the full integration result on this repair remains unproved. The merge-ending exception explicitly authorizes A to rerun the rejected merge command during check.fix. No missing credential or evidence machinery prevents it. This is not a new product defect or a request for additional coverage.

Required correction: rerun the exact configured command recorded in the preceding merge entry on the repaired committed head, preserve its exit status, and record the full command and arguments, rejected base/head, rerun base/head, log, and green result in implementation/report.md. The existing cheap result and narrower reproduction remain useful supporting evidence. B did not substitute another cheap rerun for the missing full verification.

### Inspected proof

- `implementation/check-checkfix-red-1792019925348-3462069.log`: rejected-head reproduction, 336 pass / 3 fail across the two named files.
- `implementation/check-m3-green-1792019950952-3473637.log`: repaired two-file run, 339 pass / 0 fail, including the added Python checks.
- `implementation/check-cheap-1792020008465-3493338.log`: current cheap suite, spine 36 pass / 0 fail. Report records akrogon verify leaf green on 6c9309f0e.
- No repair changes to AREA.md, lessons, recorded outputs, planned commands, or test selection. No documented audit behavior changed in this repair. No reusable Nit held by B.

### Repair Test-Change trailers and judgment

All three trailers cite the actual rejected-head failure and plan D4 or brief criterion 5. These sources support the retired object-input expectation, route-specific manifest contract inventory, and Python verifier retirement detection. No unsupported existing expectation correction found.

```text
6c9309f0e
test(hooks): let runsOnlyDeletedFiles retire python3 script targets

The verify-closure guard excused a dropped base script only when every
'bun <file>' target was deleted, so retiring 'test:backlink-diff-fixture'
(python3 runner) read as an accidental closure drop (merge verify M3).
The guard now treats python3 the same as bun, with a flag token skipped.

Test-Change: .claude/hooks/tests/verify-aliases.test.ts merge check red M3 on 02025944e; brief criterion 5 retires the python3 fixture verifier the guard could not see

4c8e93b52
test(hooks): catalogue diff-vs-prior-run manifest_path debt with siblings

The leaf made the stage's manifest_path a required input while the
owning skill manifest still declares it optional. Every sibling stage
carries the same catalogued conflict; promoting it into skill variants
would stale 24 entries, so the known-debt set keeps the real conflict
visible in one line (merge verify M2).

Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts merge check red M2 on 02025944e; plan D4 required manifest_path under the same optional-at-skill contract as its 24 siblings

c626bfdaa
test(hooks): drop stale diff-vs-prior-run object-input debt entry

The leaf retired the `current_run_artifacts` object input for
`manifest_path`, leaving the KNOWN_OBJECT_INPUT_DEFECTS line stale on
merge verify M1.

Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts merge check red M1 on 02025944e; the leaf's plan D4 removed the object input the entry inventories


```

## check.repair — 2026-10-15, F3 verification handoff

Head remains `6c9309f0e1427d52a163ff5e5eb2aaf841ac05b9`, base `9c83efac607b3305778d6657099d1a63129c4376`. Re-read the latest review and implementation report. F3 is the only remaining Fix, and the report still carries only the narrowed reproducer and cheap result, without the rejected full command's green rerun. No code fix, test correction, or new proof machinery is needed. Existing machinery is available, so this is not a missing-machinery failed ending. No operator action is open.

### Handed to A

- F3: rerun the rejected configured merge verification command and record its full command/arguments, rejected base/head, rerun base/head, log, and green result in implementation/report.md. Exception: check-issue explicitly says `B runs no merge_checks` and names A's check.fix after a red merge ending as the only runner outside merge. B therefore cannot produce this particular missing result during check.repair. The exact command is preserved in the preceding merge entry. This is the completion of verification for A's test-expectation corrections M1-M3, with no additional implementation requested.

No repair commits or test runs in this pass because the head is unchanged, the existing cheap proof is current, and the only required operation belongs to A under the explicit phase restriction. No reusable Nit held. Requesting check.fix with this handoff.

## check.review re-check — 2026-10-15, F3 resolved

Verdict: ready.
Prior reviewed head and current reviewed head: `6c9309f0e1427d52a163ff5e5eb2aaf841ac05b9`.
Base remains `9c83efac607b3305778d6657099d1a63129c4376`.

No code, fixture, test, command, or dependency changes since the preceding re-check: `git diff 6c9309f0e1427d52a163ff5e5eb2aaf841ac05b9..HEAD --stat` is empty and the worktree is clean. No added commits or Test-Change trailers. Prior range-diff and trailer judgments remain current. No documented behavior changed.

F3 is resolved. The implementation report now records the exact configured full merge command and arguments, rejected base/head, rerun base/head, run ID, log, and exit 0. The rerun is on the same committed head reviewed above. Inspected `implementation/check-verify-1792020477183-3595364.log`: the full fast and core stages completed, spine 36 pass, hooks:selftest 3682 pass / 0 fail, no `(fail)` or failed script exits, and core rest-b reached its normal completion at 229.07 seconds. Run ID: `dbdb17fc-826f-4206-bd6b-d1e3c1d34d5f`.

The report retains both the original rejected run and the narrow red/green reproducer evidence, and adds the missing full-chain green result. F1/F2 and M1-M3 remain resolved. No remaining Fix, operator action, or reusable Nit held by B. No redundant rerun on the unchanged tree and no code edits or commits during review. Requesting merge with verdict ready.

## merge — 2026-10-15, attempt 52c70e58-a2bc-4a56-9338-a9e0f5e3b67a

Prepared top and tested head: `6c9309f0e1427d52a163ff5e5eb2aaf841ac05b9`.
Base: `9c83efac607b3305778d6657099d1a63129c4376`.
Worktree clean, HEAD matches the prompted top, no fetch/rebase/commits required.

`akrogon verify --attempt 52c70e58-a2bc-4a56-9338-a9e0f5e3b67a` exited 0, `verify merge 6c9309f0e1427d52a163ff5e5eb2aaf841ac05b9: green`. This ran the full configured merge verification chain under the attempt, including fast and core checks. Log: `implementation/check-verify-1792020836136-3915036.log`. No advisory commands configured. Verification run: `6a7b605a-9ab5-45a3-8183-e0b1a967f1c9`, nested configured verify run: `2c45083a-3f17-4000-a084-f4f45f74b2aa`.

Re-read all completion-owner epic leaf briefs. F1-F3 and M1-M3 remain resolved. No new mutation or capture grants needed. Proceeding to tested-top/trailer validation and command-owned fast-forward landing.
