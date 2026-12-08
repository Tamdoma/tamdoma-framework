# Implementation report: walk-replay-fixture-trim

Base: `731cdf04a876a6430e3aa5c07cfd8aaea2fb4932`.
Head: `812509a281adf3a2a3739a1277259547ed6d7387`.
Implementation: slot A, inline. F1 repair: slot B, check.repair, 2026-12-05.

## Changes and reasons

The final diff deletes 396 unread fixture files under `.claude/hooks/tests/fixtures/unit-outcome/`, saving 521,266 bytes. No test source, script line or product code changes.

- `91a68471d1`: initial deletion run, 400 files deleted.
- `7d2f7978bb`: empty follow-up commit carrying the initial 400 Test-Change citations.
- `812509a281`: F1 repair, four manifests restored byte-for-byte from the base. Its four Test-Change trailers cite brief criterion 1 and design Exclusions.

The four restored manifests are `ordinary-batch/manifest.yaml`, photo-carry site-1 and site-2 `04-content/weave-manifest.json`, and photo-carry site-2 `06-images/image-manifest.json`. Their 11,089 bytes are excluded from the final savings.

## C1 — deletion run and protected-file audit

The initial scan found 4,177 tracked files and 1,145 candidates. The six whole-reader before runs were green. A deleted candidate was restored when a reader failed: the initial r1–r8 logs record the restoration of replay identity files, case validation inputs, build prerequisites, fingerprint/photo inputs, and case-label inputs. Those logs remain in `implementation/check-after-*-r*.log`. The current deletion is that run's result with F1's four protected manifests restored.

The initial exclusions audit was incomplete: `check-exclusions-audit2-1796501591362-521275.log` claimed zero deleted manifests while four existed in the actual deletion list. That claim is rejected. The corrected audit enumerates all base manifest filenames, including weave/image and ordinary-batch manifests, rather than only seed/capture manifests.

Corrected manifest-retention proof, executed on the reviewed head `7d2f7978bb` and the restored tree:

| Run | Exit | Result | Kept log |
|---|---:|---|---|
| repair-B-F1-before | 1 | 128 base manifests, four missing | check-repair-B-F1-before-1796502210845-1661448.log |
| repair-B-F1-after | 0 | All 128 present after restoration | check-repair-B-F1-after-1796502223602-1671090.log |
| repair-B-F1-deliberate-break | 1 | Moving ordinary-batch/manifest.yaml away reports one missing | check-repair-B-F1-deliberate-break-1796502230487-1673667.log |

The deliberate break restored the file through an EXIT trap. The final audit below then passed on the clean committed tree. The old audit's zero and the corrected audit's four on the same broken tree establish the command correction. The same reader files and cases still run.

Final audit command:

```sh
akrogon run-check --name repair-B-final-audit -- python3 /var/tmp/akr-1000/6855/6f0eafd8/walk-replay-repair.oCHdj9/final-audit.py
```

`check repair-B-final-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/walk-replay-fixture-trim/implementation/check-repair-B-final-audit-1796502370927-1734967.log`.

The audit records every surviving path with its class, proves every survivor's Git blob equals the base, parses all seed and capture manifests, and checks every protected path remains. Results on `812509a281adf3a2a3739a1277259547ed6d7387`:

- 128 base manifests retained.
- 2,094 recording mirror entries and 1,812 capture-manifest-named paths retained. Some classes overlap.
- Five transcripts retained.
- Disjoint survivor classes: 2,094 mirror entries, 906 further capture paths, 66 further manifests, five transcripts, 710 restored-read files.
- Zero unclassified candidates and zero protected deletions.
- 3,781 tracked files after, 396 deletions.

The restored-read ledger is recovered from the original scan's candidate paths intersected with surviving files, excluding the now complete protected classes. The original deletion-run red logs provide its read evidence.

Temporary inspection source is preserved in review-B.md and removed from the temporary directory after the pass. It adds no permanent test or runner.

## C2 — retained readers and per-case output

Before-side evidence remains the original pre-deletion runs at `731cdf04a8`. All six readers were rerun as whole files on committed repair head `812509a281adf3a2a3739a1277259547ed6d7387`:

```sh
akrogon run-check --name repair-B-unit-outcome-spine -- bun test --isolate --timeout=30000 --reporter=junit --reporter-outfile=/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/walk-replay-fixture-trim/implementation/repair-B-unit-outcome-spine.xml ./.claude/hooks/tests/unit-outcome-spine.test.ts
akrogon run-check --name repair-B-check-unit-outcome-proof -- bun test --isolate --timeout=30000 --reporter=junit --reporter-outfile=/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/walk-replay-fixture-trim/implementation/repair-B-check-unit-outcome-proof.xml ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts
akrogon run-check --name repair-B-satellite-review-spine -- bun test --isolate --timeout=30000 --reporter=junit --reporter-outfile=/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/walk-replay-fixture-trim/implementation/repair-B-satellite-review-spine.xml ./.claude/hooks/tests/satellite-review-spine.test.ts
akrogon run-check --name repair-B-photo-carry -- bun test --isolate --timeout=30000 --reporter=junit --reporter-outfile=/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/walk-replay-fixture-trim/implementation/repair-B-photo-carry.xml ./.claude/skills/test-audit-satellite-network/test/photo-carry.test.ts
akrogon run-check --name repair-B-rendered-review-case-labels -- bun test --isolate --timeout=30000 --reporter=junit --reporter-outfile=/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/walk-replay-fixture-trim/implementation/repair-B-rendered-review-case-labels.xml ./.claude/hooks/tests/rendered-review-case-labels.test.ts
akrogon run-check --name repair-B-removal-pins -- bun test --isolate --timeout=30000 --reporter=junit --reporter-outfile=/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/walk-replay-fixture-trim/implementation/repair-B-removal-pins.xml ./.claude/hooks/tests/removal-pins.test.ts
```

| Reader | Before log | Current after log | Cases each side | Assertions each side |
|---|---|---|---:|---:|
| unit-outcome-spine | check-before-unit-outcome-spine-1796500501157-3422692.log | check-repair-B-unit-outcome-spine-1796502279125-1681817.log | 39 | 113 |
| check-unit-outcome-proof | check-before-check-unit-outcome-proof-1796500523746-3427183.log | check-repair-B-check-unit-outcome-proof-1796502279784-1681818.log | 42 | 310 |
| satellite-review-spine | check-before-satellite-review-spine-1796500530573-3455658.log | check-repair-B-satellite-review-spine-1796502280829-1681820.log | 3 | 30 |
| photo-carry | check-before-photo-carry-1796500534084-3489946.log | check-repair-B-photo-carry-1796502279127-1681819.log | 31 | 176 |
| rendered-review-case-labels | check-before-case-labels-1796500538489-3490196.log | check-repair-B-rendered-review-case-labels-1796502278780-1681816.log | 1 | 15 |
| removal-pins | check-before-removal-pins-1796500538634-3490282.log | check-repair-B-removal-pins-1796502278789-1681815.log | 31 | 84 |

All current reader exits are zero. The final audit reads both sides through `akrogon log`, removes timing suffixes, and compares pass/fail case rows with duplicate multiplicity preserved. All 147 passing case occurrences and all assertion counts are identical. The retained current `repair-B-<reader>.xml` JUnit artifacts agree with those counts, with no failure or skipped node. This directly compares the accepted before records with current output and preserves the per-case semantics of plan D2. The initial report's 146 unique normalized rows had collapsed a duplicate, not a missing test.

The satellite-review spine still executes the same three cases. No case filter, runner configuration, test, helper or recording changed. No test source changed in the branch.

## C3 — folder size

The final audit sums Git base blob sizes and current tracked file sizes, and runs both `du -sb` and `du -sb --apparent-size`.

| Measure | Before | After |
|---|---:|---:|
| Tracked byte sum | 67,784,346 | 67,263,080 |
| du -sb | 67,784,346 | 67,263,080 |
| du -sb --apparent-size | 67,784,346 | 67,263,080 |
| Tracked file count | 4,177 | 3,781 |

Savings: **521,266 bytes across 396 files**. No savings target applies.

Before-size evidence: `check-size-before-1796500486340-3421725.log`. Current after evidence: `check-repair-B-final-audit-1796502370927-1734967.log`. The previous 67,251,991-byte after value belonged to the rejected tree and is superseded.

Plan D3 correction remains valid: GNU `stat --printf=%s` concatenates file sizes without newlines and produced `+inf`; `stat --format='%s'` supplies one size per line. The final audit independently reproduces that intended byte-sum from Git blob sizes and checks unchanged survivor bytes. No measure or scope changed.

## Verification

Dependency setup before reader proofs:

```sh
akrogon run-check --name repair-B-setup -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'''
```

`check repair-B-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/walk-replay-fixture-trim/implementation/check-repair-B-setup-1796502259077-1681085.log`.

`akrogon verify` ran on committed head `812509a281adf3a2a3739a1277259547ed6d7387`:

```text
verify setup: 0 implementation/check-setup-1796502298000-1691187.log
verify cheap: 0 implementation/check-cheap-1796502337136-1691187.log
verify leaf 812509a281adf3a2a3739a1277259547ed6d7387: green
```

The verify terminal exited zero. Setup, reader, audit, reproduction and cheap logs were read back with `akrogon log`. No merge_checks command ran.

Wall times: setup <1 second, manifest checks <1 second each, six readers approximately 0.41/1.07/2.11/0.41/0.07/0.08 seconds, final audit 0.72 seconds, verify about 40 seconds. No stopped, killed or incomplete run counts as proof.

## Scope, grants and limitations

`grants: []`. No paid model launch or outside mutation occurred. All proofs use committed recordings and local tools. No environment file was opened. No new test file, permanent test case, script line or documentation change was added to the branch.

No documented behavior changed. The no-reader result is measured against the six design readers. Future lean-walk-control consumption remains outside this leaf. All three done-criteria are proven on the repair head.

The original implement pass fetched origin without moving its base, and repair made no rebase. Reviewed head `7d2f7978bb` plus restoration commit `812509a281` is the complete repair diff.
