# Review B — site-build-spine-trim

Date: 2026-12-04
Phase: check.review, initial blind review
Base: `dcc8bc9d3f8118d3924095424c6a702f0eece432`
Reviewed head: `8164b77ccc020e64325865d5771d783451940832`
Verdict: **fix**

Read brief.md, design.md, plan.md with implementation notes, implementation/report.md, inventory, unit ledgers, affected code, capture input readers and kept evidence. No peer review was read. No branch code was edited or committed.

## Fixes

### F1 — Restore the kept CSP recording's existing stamp

Location: deleted `.claude/hooks/tests/fixtures/csp-spine/recordings/stage-1/meta.json`.

Actual source: the kept CSP stage-1 case still replays `session.json`, `transcript-child.jsonl`, `handoff.json` and `output/analytics-config.yaml` at csp-spine.test.ts:380. The base stamp identifies that recording's model, capture date and revision. The implementation deletes it because no test parses it (ledger-u4, fixture deletion table).

Consequence today: a recording retained as pipeline evidence loses its existing provenance stamp. The final T5 audit counts only surviving stamps and calls the former missing-capture-command gap resolved by deletion. This contradicts brief T5 and the design's recording rule: retain the existing stamp, report missing facts, never patch it. The inventory and plan implementation notes already identify this exact stamp as a real gap that should stay frozen. A green replay does not validate provenance retention.

Evidence: `check review-b-artifact-audit-complete: 0 implementation/check-review-b-artifact-audit-complete-1796406770927-3599033.log`, read through `akrogon log`, lists the surviving recording files and confirms `meta.json` is absent. `git show dcc8bc9d:.claude/hooks/tests/fixtures/csp-spine/recordings/stage-1/meta.json` shows `captured_at=2026-10-08T00:58:05.749Z`, `revision_hint=a66a1c36c63697abd9bbdd3c4632d59545a8a540` and `launch.model=claude-sonnet-5-5`.

Required repair: restore the original stamp byte-for-byte, retain its missing capture-command fact in the report, and correct the ledger/report's deletion rationale and resulting inventory totals. No re-recording, stamp patch or new permanent test is needed. Proof is the existing stamp audit and a byte comparison with base.

### F2 — The claimed redundant price-table cases guard a real regression the kept spine misses

Location: deleted stage-5 price-cell-evidence cases in `.claude/hooks/tests/composition-spine.test.ts`, immediately before the retained ordered-step case at line 686; ledger-u2 stage-5 R-DUP entries.

Actual source: the Korvat ecommerce walk produced 332 false `broken-relation *#table-row-N.price` findings on ordinary specification values such as `20,5 cm`, `1.4116` and `B5S`. This is recorded in `issues/closed/composition-finalize-findings/price-cell-evidence/brief.md` and linked there to Tamdoma/tamdoma-framework#557. Commits `5ffe1fc60a` and `5afe8c8063` added the regression cases and fixed the currency-evidence matcher.

Consequence today: the trim removes the tests that distinguish unpriced numeric rows from actual prices, including refusal of references to nonexistent price parts. The ledger says the unpriced-table case is redundant with the kept crossed-price positive and that generic unresolved-ref/n1-unresolved negatives replace the price-reference cases. Those replacements do not catch this failure. This is lost coverage for a real past regression, not a preference for extra cases.

Concrete proof: `check review-b-price-regression: 0 implementation/check-review-b-price-regression-1796406882878-3619006.log`, read through `akrogon log`. In a temporary detached checkout of the reviewed head, restore only the pre-fix matcher `const PRICE_CELL = /(?:\d|[$€£])/;`. With that product defect present:
- The current composition spine passes **63/63**.
- Replace only the test file with its base version, leaving the same mutated product and final fixture tree: **103 pass, 3 fail**.
- Failures: `unpriced spec-table rows produce no price parts or price findings`, `a price ref on an unpriced row fails unresolved-ref`, and `a price ref on an unpriced row fails n1-unresolved when the source is shared`.

The proof used the configured setup under its install lock, then `bun test --isolate` without filtering in both runs. The outer command's exit 0 means the paired observation succeeded, not that the intentionally broken baseline passed. The detached checkout was removed by an EXIT trap and its absence was checked in `git worktree list`.

Hits: the check-issue rule retaining tests for real past regressions and allowing a duplicate deletion only when the named surviving test catches the same bug; the design's cut-rule requires a planted defect proving the redundancy catcher. This also meets the recorded-model-choice review bar: a specific fact in the R-DUP rationale is contradicted by a real-source regression replay.

Required repair: rejudge these affected R-DUP decisions against the historical source and paired run, preserving their regression outcomes in the existing spine. No new test file is needed. Update the ledger and rerun T1/T2 on the final test and fixture inputs. This includes a recorded choice correction for A, not permission to change product behavior.

## Verification and criterion judgment

- E1 — T1: read the kept green spine run and planted reds for composition writer bytes/pages/census/goldens, schema output files and validator, CSP forms compilation, media provenance, and thin-build markers. The final spine run is `check rebase-spine-green: 0 implementation/check-rebase-spine-green-1796405395707-3484608.log`: 145 pass, 0 fail across seven files. Existing negative arms remain. F2 independently disproves one deletion's catcher claim.
- E2 — T2: baseline/final JUnit XML has 106→63 composition, 24→15 family-membership, 3→3 extraction, 38→29 schema, 20→13 CSP, 20→18 media, 5→4 thin-build, with no skipped/failed/error rows. Names were compared with the ledgers and t2-reconciliation.txt. The detailed schema reconciliation is 14 gone/5 added, rather than the report summary's 11/4; its detailed decisions still account for the renamed/removed cases, so this clerical total is not an independent blocker.
- E3 — T3: read complete kept reader output via `akrogon log`: `check t3-final-readers-hooks: 0 implementation/check-t3-final-readers-hooks-1796405993497-3518809.log` has 1457 pass across 27 files, including the 323-case wait-bucket reader; `check t3-final-readers-skills: 0 implementation/check-t3-final-readers-skills-1796406062912-3543521.log` has 40 pass across five files. Unit ledgers cover the other readers, duplicates, playback spec and the explicitly permitted unwired bundle-spec limitation. The size audit reproduces the three reported >512KB videos and no additional oversize file. T3 cannot override the T5 stamp requirement in F1.
- E4 — T4: the independent artifact audit verifies all 74 baseline manifest hashes. Capture scripts and the remaining capture input closures were inspected against changed paths; scripts are unchanged and deletions outside the output/transcript trims are ledgered as non-inputs. No frozen-input change was found.
- E5 — T5: validator invocations now start composition/family-membership/schema, and kept tamper logs show beforeAll refusing inconsistent census/pages and invalid schema sources. The report names existing validator gaps rather than adding validators. F1 blocks provenance retention.

Required checks: implementation records `akrogon verify` green at `29e1f6b71f75ed3ce2ab5e145ac39817964f2264` (setup and cheap). Its cheap log was read through `akrogon log`. The reviewed head adds only an empty trailer commit: `git diff --exit-code 29e1f6b71f75ed3ce2ab5e145ac39817964f2264 HEAD` is empty, so this evidence exercises the same files. No planned runner/configuration was changed, skipped or disabled beyond the explicitly ledgered test removals. No required whole-suite rerun was substituted. No fresh full check was needed for this review.

Proof adjustments: the thin-build plant removes two of three FAQ entries because the existing threshold is count ≤1; this keeps the planned classification outcome. The composition member plant now fails in the hoisted validator rather than a later stage, which preserves the intended missing-member refusal. The generic `test:typecheck` name was corrected to existing hooks/skills typecheck commands. None changes test acceptance or widens live scope.

Reviewer audit attempts: the initial stdin-based audit produced no output and is discarded. Two subsequent attempts misparsed the labelled hash manifest and stopped in reviewer code, not product code. The complete audit parses its known labels and summary rows and succeeds. Only `review-b-artifact-audit-complete` is cited as audit proof.

Paid launches: none. Readiness has no inputs or grants, all reviewed proofs are local. No covered operation was launched.

## Docs and scope

Opened docs/reference-index.md, .claude/hooks/AREA.md, .claude/guides/testing.md and both media fixture READMEs. The two changed READMEs accurately describe the retained recording inventory. No documented public behavior changed. No AREA.md changed or was deleted. No lesson line was removed. The diff stays inside the owned spine files and fixture folders. No reusable Nit or operator action is held.

## Test-Change trailer judgment

The installed `src/test-files.ts` classifies paths under tests/fixtures as test files. All 156 changed paths have a matching trailer. There are 157 distinct cited paths because extract-template-family-spine.test.ts also has a trailer despite being unchanged.

Judgment by cited source:
- J1 — Test trimming cites plan D1/§4 and D9/D10. The source authorizes the trim, merges and Chromium-case drop. The composition R-DUP subset fails source/equivalence review under F2; other reviewed case decisions match their recorded outcomes.
- J2 — Fixture deletions cite D5 and deletion-run evidence. Those sources justify the reviewed unread outputs/caches/payloads, except the CSP stamp deletion under F1.
- J3 — Transcript changes cite D6. Consumers and final reader runs support the retained tier envelopes, schema tool-read fields and finalize IA-read pair. No recording was re-recorded or stamp patched.

Exact trailers from `dcc8bc9d3f8118d3924095424c6a702f0eece432..HEAD` follow, grouped by commit.



### 412fd90c0fb2de98f986b39d012d0a90ed51a812

```text
Test-Change: .claude/hooks/tests/csp-spine.test.ts leaf plan D1/D10 trim
```

### 43f5f77667c9f7f481545954eca0f932027803fd

```text
Test-Change: .claude/hooks/tests/media-intake-spine.test.ts leaf plan D1/§4.4 trim
```

### 88a6ac8e9ac71af8e2e1df827834ac98f890efd8

```text
Test-Change: .claude/hooks/tests/composition-spine.test.ts — source: leaf plan D1/D8 trim — reason: keep objective pipeline outcomes, drop R-DUP/R-DETAIL/R-REC/R-FORM pins, collapse recording and matrix families, hoist family-membership validator to start position
Test-Change: .claude/hooks/tests/family-membership-spine.test.ts — source: leaf plan D1/D8 trim — reason: drop R-STANDIN fixture-presence cases, collapse writer/composer tier to one case, hoist resolver invocation to start position
Test-Change: .claude/hooks/tests/extract-template-family-spine.test.ts — source: leaf plan D1 trim — reason: unchanged, all three cases already important outcomes
```

### 5ef734f4d63676d459d568aec119d7151fed33ff

```text
Test-Change: .claude/skills/dev-build-astro/test/thin-build.test.ts leaf plan D9 chromium-case drop
```

### 29e1f6b71f75ed3ce2ab5e145ac39817964f2264

```text
Test-Change: .claude/hooks/tests/schema-spine.test.ts leaf plan D1/§4.2 trim
```

### 8164b77ccc020e64325865d5771d783451940832

```text
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/design-compose-batch/dispatch-1/transcript.jsonl leaf plan D6 transcript strip to consumer contract
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/finalize/transcript-child.jsonl leaf plan D6 transcript strip to consumer contract
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/compose/output/unit-outcomes.json leaf plan D5 deletion-run proven unread output
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/compose/output/unit-outcomes.json.lock leaf plan D5 deletion-run proven unread output
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/compose/transcript-child.jsonl leaf plan D6 transcript strip to consumer contract
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/finalize/output/unit-outcomes.json leaf plan D5 deletion-run proven unread output
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/finalize/output/unit-outcomes.json.lock leaf plan D5 deletion-run proven unread output
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/finalize/transcript-child.jsonl leaf plan D6 transcript strip to consumer contract
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/prep/transcript-child.jsonl leaf plan D6 transcript strip to consumer contract
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/page-planner/transcript.jsonl leaf plan D6 transcript strip to consumer contract
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/transcript-child.jsonl leaf plan D6 transcript strip to consumer contract
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/transcript-child.jsonl leaf plan D6 transcript strip to consumer contract
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/content/unit-outcomes.json leaf plan D5 deletion-run proven unread output
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/artifacts/content/unit-outcomes.json.lock leaf plan D5 deletion-run proven unread output
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/dispatch-1/transcript.jsonl leaf plan D6 transcript strip to consumer contract
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/write-content/transcript.jsonl leaf plan D6 transcript strip to consumer contract
Test-Change: .claude/hooks/tests/fixtures/csp-spine/inputs/formspark.yaml leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/csp-spine/recordings/README.md leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/csp-spine/recordings/stage-1/captures/posttool-toolu_016qDEFEAEaTr2njFDnevJWA.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/csp-spine/recordings/stage-1/captures/pretool-toolu_016qDEFEAEaTr2njFDnevJWA.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/csp-spine/recordings/stage-1/captures/subagentstop-a6d52134bd086681f.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/csp-spine/recordings/stage-1/log.md leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/csp-spine/recordings/stage-1/meta.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/csp-spine/recordings/stage-1/transcript-child.jsonl leaf plan D6 transcript strip to consumer contract
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/README.md leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/evidence/mockup-bundle/e2e/.claude-workflow-scripts-e-22cab--variant-02-harbor-dispatch/trace.zip leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/evidence/mockup-bundle/e2e/.claude-workflow-scripts-e-48630-er-variant-01-harbor-ledger/trace.zip leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/evidence/mockup-bundle/e2e/.last-run.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/evidence/mockup-bundle/playwright.log leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-b1/artifacts/handoff.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-b1/hook-capture/posttool-toolu_01HkFYYLkPd92gETk74H5hgf.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-b1/hook-capture/pretool-toolu_01HkFYYLkPd92gETk74H5hgf.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-b1/hook-capture/subagentstop-ac5b51a28f046cf34.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-b1/transcript.jsonl leaf plan D6 transcript strip to consumer contract
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-b2/artifacts/handoff.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-b2/hook-capture/posttool-toolu_01QCwvtQ5qNiaCyQeg7KE67P.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-b2/hook-capture/pretool-toolu_01QCwvtQ5qNiaCyQeg7KE67P.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-b2/hook-capture/subagentstop-ae068b0c3ec42330c.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-b2/transcript.jsonl leaf plan D6 transcript strip to consumer contract
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-finalize/artifacts/_batch-assignments.yaml leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-finalize/artifacts/_mockup-notes.md leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-finalize/artifacts/_photo-treatments.yaml leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-finalize/artifacts/_variant-notes.md leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-finalize/artifacts/handoff.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-finalize/artifacts/manifest.yaml leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-finalize/artifacts/variant-01-harbor-ledger.provenance.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-finalize/artifacts/variant-02-harbor-dispatch.provenance.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-finalize/hook-capture/posttool-toolu_015mzHFvmHSGSWf7nBBNFJes.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-finalize/hook-capture/pretool-toolu_015mzHFvmHSGSWf7nBBNFJes.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-finalize/hook-capture/subagentstop-a06aa333fa858f202.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-finalize/transcript.jsonl leaf plan D6 transcript strip to consumer contract
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-prep/artifacts/_batch-assignments.yaml leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-prep/artifacts/handoff.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-prep/artifacts/manifest.yaml leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-prep/artifacts/provenance.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-prep/artifacts/unit-specs/_variant-assignments.yaml leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-prep/artifacts/unit-specs/variant-01-brief.md leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-prep/artifacts/unit-specs/variant-02-brief.md leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-prep/hook-capture/posttool-toolu_01FC3cbXpXzf14ue6G21hrga.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-prep/hook-capture/pretool-toolu_01FC3cbXpXzf14ue6G21hrga.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-prep/hook-capture/subagentstop-a7839978080218611.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-prep/transcript.jsonl leaf plan D6 transcript strip to consumer contract
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups/artifacts/create.txt leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups/artifacts/fit.txt leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups/handoffs/mockup-bundle-mockups-r1-b1.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups/handoffs/mockup-bundle-mockups-r1-b2.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/README.md leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-b1/artifacts/handoff.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-b1/hook-capture/posttool-toolu_01FHVb2bY94qZTsxe5aKGuvf.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-b1/hook-capture/pretool-toolu_01FHVb2bY94qZTsxe5aKGuvf.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-b1/hook-capture/subagentstop-aa22b7f2f2bfa11de.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-b1/transcript.jsonl leaf plan D6 transcript strip to consumer contract
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-b2/artifacts/handoff.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-b2/hook-capture/posttool-toolu_01PkzpDJpL5qxZQ9HRBm1AYx.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-b2/hook-capture/pretool-toolu_01PkzpDJpL5qxZQ9HRBm1AYx.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-b2/hook-capture/subagentstop-a41ececb012e28463.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-b2/transcript.jsonl leaf plan D6 transcript strip to consumer contract
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-finalize/artifacts/_batch-assignments.yaml leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-finalize/artifacts/_mockup-notes.md leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-finalize/artifacts/_photo-treatments.yaml leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-finalize/artifacts/_variant-notes.md leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-finalize/artifacts/handoff.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-finalize/artifacts/manifest.yaml leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-finalize/artifacts/variant-01-dock-ledger.provenance.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-finalize/artifacts/variant-02-harbor-signal.provenance.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-finalize/hook-capture/posttool-toolu_01RzFacviUF42nCan5syaxi9.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-finalize/hook-capture/pretool-toolu_01RzFacviUF42nCan5syaxi9.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-finalize/hook-capture/subagentstop-a2732260887f91e12.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-finalize/transcript.jsonl leaf plan D6 transcript strip to consumer contract
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-prep/artifacts/_batch-assignments.yaml leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-prep/artifacts/handoff.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-prep/artifacts/manifest.yaml leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-prep/artifacts/provenance.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-prep/artifacts/unit-specs/_variant-assignments.yaml leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-prep/artifacts/unit-specs/variant-01-brief.md leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-prep/artifacts/unit-specs/variant-02-brief.md leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-prep/artifacts/video-map.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-prep/artifacts/video-uses.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-prep/hook-capture/posttool-toolu_015MD3HgokbWPWK82BEZRrT8.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-prep/hook-capture/pretool-toolu_015MD3HgokbWPWK82BEZRrT8.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-prep/hook-capture/subagentstop-aaa4e8d94c6460c82.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups-prep/transcript.jsonl leaf plan D6 transcript strip to consumer contract
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups/artifacts/create.txt leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups/artifacts/fit.txt leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups/handoffs/mockup-video-mockups-r1-b1.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/mockup-video/recordings/mockups/handoffs/mockup-video-mockups-r1-b2.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/ia/local.md leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/ia/national.md leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/captures/posttool-toolu_01XGizz8VHKq3AjwGoA47rBK.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/captures/pretool-toolu_01XGizz8VHKq3AjwGoA47rBK.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/captures/subagentstop-a23ae471ccf70e564.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/transcript-child.jsonl leaf plan D6 transcript strip to consumer contract
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/captures/posttool-toolu_01Q7oZNnGv6H53MykgvUmmsU.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/captures/pretool-toolu_01Q7oZNnGv6H53MykgvUmmsU.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/captures/subagentstop-aa0f015053fed138e.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/output/facts.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/transcript-child.jsonl leaf plan D6 transcript strip to consumer contract
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/captures/posttool-toolu_01NFttahE8vvgnSk2m5aYRjD.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/captures/pretool-toolu_01NFttahE8vvgnSk2m5aYRjD.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/captures/subagentstop-a84bd78cb6283d47d.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/transcript-child.jsonl leaf plan D6 transcript strip to consumer contract
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/posttool-toolu_01SLxnH9p1yNcTVi6ewRCcb7.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/pretool-toolu_01SLxnH9p1yNcTVi6ewRCcb7.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/subagentstop-a6908f09ba8d980c8.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/compositions/contact.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/compositions/home.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/compositions/thank-you.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/facts.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/schema-recommendations.md leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/specs/contact.yaml leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/specs/home.yaml leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/specs/thank-you.yaml leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/.astro/content.d.ts leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/.astro/types.d.ts leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/.build-published.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/_component-map.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/astro.config.mjs leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/build-origin.cjs leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/components/ContentBlock.astro leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/data/pages/contact.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/data/pages/home.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/data/pages/thank-you.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/data/services/drain-cleaning.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/data/services/pipe-repair.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/data/shared/business.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/data/shared/schema-facts.json leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/layouts/BaseLayout.astro leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/pages/.gitkeep leaf plan D5 deletion-run proven unread fixture file
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/transcript-child.jsonl leaf plan D6 transcript strip to consumer contract
Test-Change: .claude/hooks/tests/fixtures/schema-spine/stages.json leaf plan D5 deletion-run proven unread fixture file
```

## check.repair — 2026-12-04

Starting head: `8164b77ccc020e64325865d5771d783451940832`. Read both initial reviews: A has no Fixes; B has F1 and F2. Routing recorded before edits.

- F1 stays with B as a provenance/fixture restoration required by brief T5. The unchanged acceptance sources are A's baseline stamp audit and the original base blob. Restore that blob exactly, correct the affected ledger/report facts, and retain the missing-capture-command limitation. No test expectation, recorded choice, or product behavior changes.
- F2 is handed to A because its repair requires redoing the recorded keep/drop choice under plan D1. The paired historical-regression run already supplies the new evidence.

### Handed to A

- F2 — recorded-model-choice exception: redo the affected price-cell-evidence R-DUP decisions using the real Korvat source and `check-review-b-price-regression-1796406882878-3619006.log`; preserve the regression outcomes in the existing spine, update the ledger, and record current T1/T2 proof. B will review A's repair.

### Completed by B

F1 repaired in `afc336681c16ad61e6fcc3260d42e77cc74cdf47`. The only branch change is restoring the original 477-byte, 13-line CSP stage-1 meta.json. The file is byte-identical to base, with its model/date/revision retained and its absent capture_command still reported. Corrected implementation/ledger-u4.md and implementation/report.md: 12 original stamps remain, nine complete and three missing capture_command; the CSP folder has 25 files / 147653 bytes. The report now marks F2 and its eventual T1/T2 reruns outstanding.

Before/after proof uses the unchanged Git blob comparison, an existing command rather than a new or altered test:

```text
akrogon run-check --name repair-b-f1-before -- git diff --exit-code dcc8bc9d3f8118d3924095424c6a702f0eece432 -- .claude/hooks/tests/fixtures/csp-spine/recordings/stage-1/meta.json
check repair-b-f1-before: 1 implementation/check-repair-b-f1-before-1796407105699-3641635.log

akrogon run-check --name repair-b-f1-after -- git diff --exit-code dcc8bc9d3f8118d3924095424c6a702f0eece432 -- .claude/hooks/tests/fixtures/csp-spine/recordings/stage-1/meta.json
check repair-b-f1-after: 0 implementation/check-repair-b-f1-after-1796407120355-3642031.log
```

Read both logs through akrogon log. Before shows the original stamp deleted; after has no difference from the original blob. This restores provenance documentation, not executable behavior or a test expectation, so no reproduction test was added. A's baseline stamp audit already identifies this original stamp and its missing command.

Current-head evidence, read through akrogon log:

- E6 — `check repair-b-f1-stamp-audit: 0 implementation/check-repair-b-f1-stamp-audit-1796407194342-3647790.log`: every one of the 12 original meta.json paths exists and matches its base blob, the three capture-command gaps remain unpatched, all 74 T4 manifest hashes match, and CSP inventory is 25 files / 147653 bytes.
- E7 — `check repair-b-csp-readers: 0 implementation/check-repair-b-csp-readers-1796407151086-3645653.log`: configured setup under the install lock, then `bun test --isolate --reporter=junit --reporter-outfile=<leaf>/implementation/repair-b-csp-readers.xml` over csp-spine.test.ts, prereq-fails.test.ts and recording-driver-cleanup.test.ts. All 33 cases pass with no filters or skips.

The F1 commit's trailer cites the unchanged T5 outcome:

```text
Test-Change: .claude/hooks/tests/fixtures/csp-spine/recordings/stage-1/meta.json source: leaf brief T5 and review-B F1; preserve the existing recording stamp without patching provenance
```

Proof reuse: T3/T4/T5 affected by the restoration have current evidence above. T1/T2 for unchanged test bodies and their replay inputs retain the prior runs; the restored metadata is not consumed by those case bodies. F2 will change composition outcomes and requires A's current T1/T2 proof. The final leaf verify is deferred because this pass hands off to check.fix, for which the skill requires no full check run. No merge-check command ran. No branch refresh, new test, product-code edit, live action, paid launch, or operator action occurred. A's review contained no Fixes. No additional reusable Nit is held.

Handed-off base: `dcc8bc9d3f8118d3924095424c6a702f0eece432`. Handed-off head: `afc336681c16ad61e6fcc3260d42e77cc74cdf47`. Destination: check.fix for A's F2 correction.

## check.review re-check — 2026-12-04

Verdict: **ready**. F1 and F2 are resolved. No new blocking defect, operator action, or reusable Nit is held.

Prior reviewed head: `8164b77ccc020e64325865d5771d783451940832`. B's repair handoff: `afc336681c16ad61e6fcc3260d42e77cc74cdf47`. Reviewed head: `2aa27fdba9ea400d3b237ce8c120acc5cb668f0d`. Base remains `dcc8bc9d3f8118d3924095424c6a702f0eece432`. No check.fix refresh was recorded or observed, so no range-diff is required. Reviewed only the two repair commits since the prior review: the F1 stamp restoration already verified above and A's 52-line restoration of three composition cases. No product implementation, runner, helper, capture input, or other fixture changed in A's repair.

F1: confirmed the retained CSP meta.json still matches the original base blob exactly. Its missing capture-command fact remains reported under the no-patching rule. Earlier current-file audit and reader evidence stand because A changed no inputs to those proofs.

F2: accepted A's redone choice in plan.md's check.fix correction and ledger-u2.md's reversal entry. The three restored cases exercise unpriced numeric rows and nonexistent price-part references in both source-sharing states, using the real Korvat regression named in the historical brief. The repair preserves their original assertions and introduces no prose/style gate, test skip, or widened assertion. The earlier claimed substitute cases are no longer asserted to cover these three regression outcomes.

Evidence read through akrogon log:

- E8 — `check checkfix-red-price-matcher: 1 implementation/check-checkfix-red-price-matcher-1796407614839-3795561.log`: deliberate pre-fix matcher break makes exactly the three restored cases fail; the other 63 pass. All 66 cases run without filters. The product matcher was restored and remains unchanged in the committed diff.
- E9 — `check checkfix-green-restored: 0 implementation/check-checkfix-green-restored-1796407629015-3803165.log`: the final restored cases pass, 66/66, with 386 assertions. The current final-junit/composition-spine.xml has 66 cases, zero failures and zero skips. Against the 106-case baseline it has 46 removed names and six added names, matching the repair addendum and ledger reversal. The earlier t2-reconciliation.txt remains the original 63-case snapshot; the current XML and explicit check.fix accounting establish the final result. No material proof is missing.
- E10 — A records `verify leaf 2aa27fdba9ea400d3b237ce8c120acc5cb668f0d: green`. Read its setup log `implementation/check-setup-1796407711060-3854378.log` and the complete 1918-line cheap log `implementation/check-cheap-1796407750449-3854378.log`. The cheap run identifies this exact head, contains no failed test row, and completes its checks. No change followed the recorded green run. Current proof is sufficient, so no duplicate test or verify run was launched in re-check.

The new repair trailer is supported by F2's source and paired deliberate-break evidence:

```text
Test-Change: .claude/hooks/tests/composition-spine.test.ts source: review-B F2 paired regression run over price-cell-evidence brief AC1-AC4 (issues/closed/composition-finalize-findings/price-cell-evidence); added the three restored regression cases, no existing expectation changed
```

The F1 trailer is listed in the preceding repair entry. Both changed repair paths have source-backed trailers. No AREA.md or public behavior documentation changed; the testing guide and historical price-cell-evidence brief remain consistent with the repair. No lesson line was removed. No branch code was edited or committed during this re-check. Remaining initial-review scope and evidence stand.
