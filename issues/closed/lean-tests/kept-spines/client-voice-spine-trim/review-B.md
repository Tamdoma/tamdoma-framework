# Review B — 2026-12-04

Phase: `check.review`. Verdict: `fix`.

Base: `2aa27fdba9ea400d3b237ce8c120acc5cb668f0d`.
Reviewed head: `04196439738c2d12b383c22565c30bf9fe646105`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/client-voice-spine-trim`.

Read the brief, design, complete plan including implementation notes, implementation report, affected fixture documentation, testing guide and reference index. Reviewed the whole 95-file diff, its four commits and the live consumers. Initial review was independent. No peer review was read. No code was changed or committed.

## Fixes

### F1 — The prep validators execute after the replay stages

Location: `.claude/hooks/tests/client-voice-spine.test.ts:3313–3342`.

The new validators are ordinary tests in the last describe block. They are not a suite-start prerequisite. The kept full run `check-impl-refresh-spine-1796412271772-535555.log` confirms stage 1 through stage 6, the ecommerce and landing chains, satellite preparation and the wireframe cases all execute before these three tests. In particular, the existing satellite `(a) real prepare-briefs on the seed reproduces the recorded briefs` runs before the new seed validator.

Realistic source: the normal full spine invocation over committed fixture inputs, including a tampered copy of those inputs, which T5 explicitly requires handling. Consequence today: replay stages consume inputs before the promised prep validation, and an invalid input can first fail inside its downstream consumer. The new block's claim that it runs “before any stage runs” is false. This violates brief T5 and plan D6/T5's start prerequisite even though the suite eventually exits red on the recorded tamper cases.

Make the existing validation a prerequisite of stage execution, without adding another parallel set of validation tests. Keep the existing validator inputs and tamper proofs. Record a current full run and a tampered-input run establishing that validation stops stage execution before consumers run.

### F2 — The planned stage-1 gate break has no recorded proof

Location: `plan.md:164,177,236`; `implementation/report.md` T1 matrix.

Plan D9 explicitly requires temporarily removing the gate call in `pretool-skill.ts`, showing the existing stage-1 cases go red, then restoring it. The implementation report's ten once-off red runs cover research, byte identity, tier, allocation, satellite, review, adaptations, transform, ecommerce sync and landing. None covers stage 1. The implementation directory contains no stage-1 red log, and the report gives neither that mutation nor its revert evidence.

This is a missing planned T1 proof, not a claim that the current gate is broken. The existing refused-dispatch and sibling-write cases run green on the intact gate. They do not establish the additional deliberate-break result D9 requires. Consequence today: the report declares T1 complete without the planned evidence for one kept outcome group.

Run the existing stage-1 cases under the planned temporary gate break through `akrogon run-check`, restore the source, prove the restored cases green and tree clean, and add the mutation plus kept red/green evidence to the report. No new test or lasting product change is needed.

## Verification and accepted decisions

- T2: read the baseline, compacted, final and refreshed spine logs. Baseline and compaction are 205 pass / 0 fail / 1890 expects. Final and refreshed are 193 pass / 0 fail / 1842 expects. Exact passing-case comparison finds precisely the 12 ledgered removals, no added or changed passing-case titles and no skips. All four adaptations cases remain.
- T3: the implementation reader wrapper logs contain only `done`; the actual per-file records were still present in `/tmp/akr-baseline-before` and `/tmp/akr-readers-after2`. Preserved both full sets, including exit-code manifests, through `check review-b-reader-evidence: 0 implementation/check-review-b-reader-evidence-1796412530292-599530.log`, and read that kept log back. Every one of the 32 other readers has identical passing-case sets and pass/fail/expect counts before and after deletion. All exits are zero. The spine-pair logs supply the remaining two readers.
- Refreshed reader comparison: the 32 `/tmp/akr-readers-refresh` manifests have zero exits. Only composition-spine differs from the original baseline: 106/472 becomes 66/386. This is main's separate composition trim, confirmed by `git diff dcc8bc9d3f..2aa27fdba9 -- .claude/hooks/tests/composition-spine.test.ts`; that file has no leaf diff. The other 31 passing-case sets and counts match. The current literal reader list has 33 files because composition-spine no longer names this fixture folder; retaining it in the 34-file planned run widens rather than filters the proof.
- T3/T4: `check review-b-audit: 0 implementation/check-review-b-audit-1796412618047-608161.log` records no fixture file over 512 KiB, no changes to capture scripts or protected seed/input paths, trailer coverage and the exact case-set comparison. The leaf changes only the spine, transcripts and the two ledgered output trees. Deletions do not touch the byte-protected inputs. Read back this kept log.
- D2: independently compared all 68 surviving changed transcripts against base. After the agreed entry, bookkeeping and thinking removals, every remaining difference is a prefix truncation with its size suffix. No other JSON value, model identity, tool name, ordering or argument changed. Evidence: `check review-b-compaction-audit-corrected: 0 implementation/check-review-b-compaction-audit-corrected-1796412667827-612481.log`, read back. The first audit over-stripped nested bookkeeping keys and assumed one truncation suffix; its diagnostic differences are audit errors superseded by this corrected comparison.
- T1: read the ten successful deliberate-break logs named in the report, including the corrected alloc2, satellite3, ecomsync2 and landing2 attempts. Each has the intended failing case. The unchanged final diff and full green run establish restored committed inputs. F2 identifies the omitted group.
- T5: the three validator tamper records and final green exist, but their timing fails F1. The execution-missing model gap is legitimate because it launches no session. The CDC service capture retains URL/date; its composed `topic-facts.json` carries the capture command/date/revision. No stamp was patched. No new recording or paid call was made.
- D1: accepted the recorded kept-set choice against the actual assertions. The four removed scans judge transcript wording, the three helper cases disappear with their last scan consumer, and the five provenance cases duplicate stamp facts. Keeping ecommerce's combined metadata/tier case follows D1's explicit escape clause and preserves an objective tier verdict. No kept assertion was loosened.
- D2's numbered-Read and candidates-JSON exemptions preserve `website-rewrite.test.ts`'s actual reconstruction/parser inputs. Their retained values and reader outputs support that refinement. Keeping `local/rebuild/` preserves the documented producer chain for protected wireframe inputs, rather than an unread replay output.
- Required checks: the report records final `akrogon verify` green on reviewed head. Read final setup/cheap artifacts, including `implementation/check-cheap-1796412362379-549595.log`; no planned runner or configuration was changed, skipped or disabled. No full check rerun was needed for this read-only review. These configured checks do not replace the missing T1 outcome proof.

The initial reader-evidence capture's appended summary used an over-escaped regex and printed empty lists. Its full original records are preserved intact. The corrected `review-b-audit` comparison, not those empty lists, supplies the count/case judgment.

## Documentation and boundaries

Read the unchanged local and satellite fixture READMEs and `.claude/guides/testing.md` through `docs/reference-index.md`. No documented product behavior changed. No `AREA.md` or index file changed. No lesson was removed. No reusable Nit is held. No operator action is required. No covered/live operation was launched. `akrogon status` showed no missing declared input. No environment file was opened or written.

## Test-Change trailer judgment

Checked the changed-file rule in akrogon's `src/test-files.ts`. Every changed path is covered by its commit's trailer: 26/26 for deletion, 1/1 for case trimming, 69/69 for compaction and 1/1 for the plan-time validator addition. Listed verbatim below.

The deletion trailers cite plan D8 and are supported by the recovered reader comparison and unread-output consumers. Compaction trailers cite fixtures fork 1a and are supported by the semantic comparison and unchanged spine outputs. The trim trailer cites D1 and matches exactly the reviewed ledger. The validator trailer cites brief T5, a valid reason to add the checks, but its claimed “at start” implementation is incomplete under F1. No source-free expectation change was found.

```text
0419643973
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/01-research/captures/posttool-toolu_014xHv1LNWedvS5g4WFXkrU7.json client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/01-research/captures/pretool-toolu_014xHv1LNWedvS5g4WFXkrU7.json client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/01-research/captures/subagentstop-a38b1291ef61af635.json client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/01-research/claude-result.json client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/01-research/draft-report.json client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/01-research/handoff.json client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/01-research/operator-values.json client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/01-research/research-after.md client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/01-research/return.txt client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/01-research/session.json client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/01-research/transcript-child.jsonl client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/artifacts/workspaces/landing-pages/logs/writing/write-research-voc/2026-10-17-month-end-close-review-research-research.md client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/artifacts/workspaces/landing-pages/orchestrator/handoffs/landing-research-info-gathering-research-001.json client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/artifacts/workspaces/landing-pages/user/research/month-end-close-review/voc-research-draft.md client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/meta.json client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/build/artifacts/workspaces/website/logs/writing/write-research-voc/2026-10-09-hollow-brook-build.md client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/build/artifacts/workspaces/website/orchestrator/handoffs/research-build-001.json client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/build/artifacts/workspaces/website/user/research/hollow-brook/voc-research-draft.md client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/empty/artifacts/workspaces/website/logs/writing/write-research-voc/2026-10-09-quillmere-empty.md client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/empty/artifacts/workspaces/website/orchestrator/handoffs/research-empty-001.json client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/empty/artifacts/workspaces/website/user/research/quillmere/voc-research-draft.md client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/refresh/artifacts/workspaces/website/logs/writing/write-research-voc/2026-10-09-hollow-brook-refresh.md client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/refresh/artifacts/workspaces/website/orchestrator/handoffs/research-refresh-001.json client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/refresh/artifacts/workspaces/website/user/research/hollow-brook/voc-research-draft.md client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/reuse/artifacts/workspaces/website/logs/writing/write-research-voc/2026-10-09-hollow-brook-reuse.md client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/reuse/artifacts/workspaces/website/orchestrator/handoffs/research-reuse-001.json client-voice-spine-trim plan D8: unread capture-output tree deleted, proven by the reader-suite deletion run

e4677c5ffc
Test-Change: .claude/hooks/tests/client-voice-spine.test.ts client-voice-spine-trim plan D1 ledger: scan-only cases and meta-shape cases dropped with reasons recorded, no existing expectation changed in kept cases

23ef9e2052
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/ecommerce/contradict-fact/01-prep/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/ecommerce/contradict-fact/02-write-1/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/ecommerce/contradict-fact/03-review/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/ecommerce/equivalent-fact/01-prep/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/ecommerce/equivalent-fact/02-write-1/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/ecommerce/equivalent-fact/03-review/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/ecommerce/good/01-prep/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/ecommerce/good/02-write-1/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/ecommerce/good/03-review/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/ecommerce/missing-fact/01-prep/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/ecommerce/missing-record/01-prep/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/ecommerce/omit-fact/01-prep/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/ecommerce/omit-fact/02-write-1/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/ecommerce/omit-fact/03-review/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/01-research/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/02-copy-prep/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/03-copy-execution/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/04-copy-verify/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/neutral/01-copy-prep/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/no-voc-approved/01-copy-prep/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/no-voc/01-copy-prep/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/01-research/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/stop/01-copy-prep/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/verify/01-copy-verify/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/wireframe/01-wireframe/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/01-s1-research-build/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/02-s2-research-reuse/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/03-s3-research-gap/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/04-s4-prep/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/05-s5-write-1/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/06-s6-review/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/07-s7-prep-rewrite/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/sab-recording/01-s1-research-build/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/sab-recording/02-s2-prep/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/recordings/stage-4-pitch/accept/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/recordings/stage-4-pitch/missing-prospect-noun/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/build/01-research/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/empty/01-research/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/refresh/01-research/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/reuse/01-research/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/landing/01-review/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/landing/02-verify/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/pitch/01-review/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/website/01-review/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/website/02-verify/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/dispatch-1/transcript.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/verify/website/01-verify/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/01-prep/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/02-write-1/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/03-verify/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/neutral/01-prep/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/no-voc-approved/01-prep/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/no-voc/01-prep/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/refine/01-refine/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/refine/02-refine-sync/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/repair/01-repair-1/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/01-prep/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/02-write-1/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/03-rewrite-prep/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/04-rewrite-1/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/05-review/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/spec-sections/01-prep/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/spec-sections/02-write-1/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/spec-sections/03-verify/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/stop/01-prep/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/unique-pages/01-prep/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/unique-pages/02-write-1/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/unique-pages/03-verify/transcript-child.jsonl client-voice-spine-trim fixtures fork 1a: transcript compacted to compact tool-event file (fixtures 1a correction), no case or expectation changed

3e2884cdb0
Test-Change: .claude/hooks/tests/client-voice-spine.test.ts client-voice-spine-trim brief T5: the spine runs the owning skill's existing prep validator over each committed capture input at start and fails loud on a tampered copy

```

## check.repair — 2026-12-04

Starting head: `04196439738c2d12b383c22565c30bf9fe646105`, clean tree. Read both initial reviews: A has no Fixes, B has F1 and F2. Routing recorded before edits.

### Handed to A

- F1: validator ordering requires changing the spine execution and proof that validates inputs before stage consumers execute. The existing three validator cases pass on the broken ordering, so no unchanged proof accepts this behavior repair. The check.repair code-plus-proof split assigns both to A; B will review the repair. Preserve validator coverage and avoid an added duplicate validation suite.

### B-owned repair

- F2: brief T1 / plan D9 stage-1 row. Add only the missing deliberate-break record using the unchanged existing stage-1 cases and `akrogon run-check`. No lasting product or test changes. Existing helper/runner machinery suffices. The missing record is the old state; the captured red run, restored green run and clean-tree confirmation will be the new state. No live or paid call, fixture recapture, new authorization or operator action is involved.

### F2 repaired — missing stage-1 record

Source: brief T1 and plan D9's stage-1 row. Existing tool: `bun test` over the unchanged `client-voice-spine.test.ts` stage-1 describe, through `akrogon run-check`. No test case, assertion, helper, fixture or command scope changed between red and green.

Temporary mutation: insert `return { decision: 'allow' };` immediately before `const result: EnforcementResult = await runEnforcement(invocation, { phase: 'pre', sessionId });` inside `runAdmission` in `.claude/hooks/pretool/pretool-skill.ts`. This bypasses the gate call and declared-output authority creation. Original bytes were saved in memory and restored in a `finally` block even if the run failed. No source mutation remains.

Both runs used exactly:

```sh
bun test --timeout=30000 --isolate ./.claude/hooks/tests/client-voice-spine.test.ts -t 'stage 1: research write gate'
```

- Setup: `check repair-b-setup: 0 implementation/check-repair-b-setup-1796413233555-790225.log`, the configured frozen install under the git-path install lock.
- Broken gate: `check repair-b-stage1-red: 1 implementation/check-repair-b-stage1-red-1796413254226-805396.log`. Both existing cases fail for the intended behavior: the declared write receives exit 2 instead of 0 because authority was never opened; the undeclared dispatch receives exit 0 instead of 2 because admission was bypassed. 0 pass / 2 fail / 3 expects.
- Restored gate: `check repair-b-stage1-green: 0 implementation/check-repair-b-stage1-green-1796413263410-819410.log`. Same two cases pass, 0 fail / 6 expects. Both runs select the same two cases and filter the same 187 unrelated cases, as allowed by the planned focused red-proof command.
- Restoration: `check repair-b-restored: 0 implementation/check-repair-b-restored-1796413286184-834013.log`. `git diff --exit-code`, cached diff and empty porcelain status establish full restoration on unchanged head `04196439738c2d12b383c22565c30bf9fe646105`.

All four kept logs were read back with `akrogon log`. Added the missing record to `implementation/report.md`. This is a capture-only criterion repair with no branch-file change, so there is no repair commit or Test-Change trailer. No full verify runs on the `check.fix` handoff, per the skill. Previous unaffected green evidence is retained. F1 remains under Handed to A. No operator actions remain.

## Re-check after check.fix — 2026-12-04

Verdict: `ready`. F1 and F2 are resolved. No new Fix or Nit.

Prior reviewed base/head: `2aa27fdba9ea400d3b237ce8c120acc5cb668f0d` / `04196439738c2d12b383c22565c30bf9fe646105`. Handed-off base/head: `21d21e649f817af99a59ab7af6ef3b69d71aea46` / `4f0680e9a516184029cde6abfc306dee01f141bf`. Working tree clean. Re-read the phase skill/references, brief, design, plan including the new implementation note, and report. Review scope is the repair, not main's intervening commits.

### Rebase and repair scope

Independently ran:

```sh
git range-diff 2aa27fdba9ea400d3b237ce8c120acc5cb668f0d..04196439738c2d12b383c22565c30bf9fe646105 21d21e649f817af99a59ab7af6ef3b69d71aea46..4f0680e9a516184029cde6abfc306dee01f141bf
```

Evidence: `check review-b-f1-range-diff: 0 implementation/check-review-b-f1-range-diff-1796414846291-1608300.log`, read back with `akrogon log`. All four reviewed patches are unchanged: `3e2884cdb0` maps to `3d19d875b2`, `23ef9e2052` to `4a33c467e0`, `e4677c5ffc` to `2aae55c82f`, and `0419643973` to `c1f7b5d05f`. The sole added patch is `4f0680e9a5`, changing only `client-voice-spine.test.ts`. Read that patch in full. No conflict resolution, capture/input change, runner/configuration change, lesson edit or AREA.md change is present. Original trailer judgments and the verbatim list above remain applicable to the unchanged patches.

### F1 — resolved

The IIFE runs the same existing VOC checker over all four research outputs, the same facts checker with its required `usable` result, and real satellite preparation with a nonempty brief set. Failure now throws during module evaluation. The helper dependencies and input constants are initialized first, while all consuming stage test bodies execute later. The editorial identity seed read also moved after validation. The satellite validation root is removed in `finally`. The three existing cases inspect the established results without rerunning validation. No duplicate validator suite or new file was added.

Read the kept evidence with `akrogon log`:

- `implementation/check-fix-f1-tamper-voc-1796414553596-1556517.log`: malformed VOC yields NO_FRONTMATTER at load, zero passing stage cases.
- `implementation/check-fix-f1-tamper-facts-1796414603045-1565234.log`: missing facts excerpt yields ENTRY_FIELD_MISSING at load, zero passing stage cases.
- `implementation/check-fix-f1-tamper-seed-1796414608874-1565672.log`: removed persona yields PERSONA_MISSING from real prep at load, zero passing stage cases.
- `implementation/check-fix-f1-rebased-tamper-voc-1796414696547-1574366.log`: same early VOC rejection on the handed-off head. These are validator errors, not downstream stage assertion failures.
- `implementation/check-fix-f1-final-spine-1796414673247-1569407.log`: current-head full spine pair, 193 pass / 0 fail / 1837 expects. All three existing validation cases and the four adaptations cases pass.

The main-base delta touches IA/keyword fixtures and the IA spine, with no change to these validators, their fixture inputs, the relevant harness or the satellite prep surface. Its source/input delta for those paths is empty. The facts/seed records therefore remain current under the rerun rule; VOC was additionally replayed after rebase. No fresh model call is needed or made.

The five-expect decrease is accounted for by moving the eight former test-body validation assertions into load-time refusal and retaining three assertions over the established result. The validator outcomes and inputs remain identical. T2 retains the same 193 cases and no skips. T3/T4 evidence is unaffected because no fixture, capture or input changed.

### F2 — remains resolved

B's preceding repair entry records the unchanged stage-1 cases red under the admission bypass, green after restoration, with clean-tree evidence. The new patch does not change those cases or their gate. Current-head full-spine evidence includes them passing. No additional gate-break run is justified.

### Checks and trailer

The report records `akrogon verify` green on `4f0680e9a5`. Read current receipt artifacts `implementation/check-setup-1796414718939-1576064.log` and `implementation/check-cheap-1796414757893-1576064.log`; the latter identifies base `21d21e649f817af99a59ab7af6ef3b69d71aea46` and head `4f0680e9a516184029cde6abfc306dee01f141bf` and completes without failing tests. No planned check was disabled or narrowed. Current green proof postdates the sole repair patch. Review reruns were unnecessary because the recorded proof is complete.

Added repair trailer, verbatim:

```text
Test-Change: .claude/hooks/tests/client-voice-spine.test.ts client-voice-spine-trim review-B F1 repair: validator execution moved to module load as a stage-execution prerequisite, existing validator inputs and tamper classes unchanged, no assertion weakened — the load-time throw is strictly stronger than the test-body assertions it replaces
```

Accepted: its source is brief T5 and F1's observed late execution. The old assertions' outcomes are enforced by the same real validators before tests instead, and the kept tamper records prove early refusal. No model wording or subjective choice gate is introduced.

Read the unchanged testing guide for the moved proof. No documented product behavior changed. No reusable Nit or operator action is held. No code change, covered operation, paid session or environment-file access occurred during this re-check. `akrogon status` reports no missing declared input.
