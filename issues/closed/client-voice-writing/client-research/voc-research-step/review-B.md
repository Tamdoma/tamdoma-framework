# Review B: voc-research-step

Date: 2026-10-09
Phase: check.review, initial blind review
Base: `d112fde3ade107402c0655d4e1670fa62ac36ae1`
Reviewed head: `297fe1c28acd1896bda291cbc64874d7aea59ba1`
Verdict: **fix**

Read brief, design, plan including IN1-IN5, implementation report, reference index, affected behavior docs, and the check-issue/ponytail instructions. Debate is disabled, so no positions-B or rebuttal-B artifacts are expected. No peer review was read. The implementation worktree remained clean at the reviewed head. No commits or live model/browser runs were made.

## Fixes

### F1: No test catches research running after its consumer

**Gap:** Done-criterion 1 requires `info-gathering-research` directly after `info-gathering` in LBW, NBW, ECOM and landing. The current implementation has the correct order, but no test catches this criterion failing. The phase tests now derive positions from the same blueprint they test. Checkpoint cadence checks the checkpoint sequence, which cannot detect moving landing research past the non-checkpoint copy-prep phase. Contract coverage checks named phases and coverage rows, not their relative order.

**Concrete scenario and consequence:** In a detached checkout of the reviewed head, move the research phase after `information-architecture` in each website blueprint and after `copy-prep` in landing, changing only the YAML phase order. This violates criterion 1 in all four real workflow inputs. Landing copy-prep now runs before research produces its required file, so it stops at required-input admission on a fresh business folder. The blocking suite and contracts verifier nevertheless pass. This is a missing-test Fix under the rule for a done-criterion whose failing outcome has no test, not a claim that the current blueprint order is wrong.

**Evidence:** `review-evidence-B/phase-order-probe.diff` is the exact four-file deliberate break. The configured setup ran under the installation lock in the scratch checkout. Results:

- `bun test --isolate ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts ./.claude/hooks/tests/phase-actor.test.ts`: exit 0, 36 pass, 0 fail. Log: `review-evidence-B/phase-order-targeted.log`.
- `bun run contracts:verify`: exit 0, `contracts: ok`. Log: `review-evidence-B/phase-order-contracts.log`.
- `bun run hooks:selftest`: exit 0, 3142 pass, 3 todo, 0 fail, 217 files, 126.41 seconds. Log: `review-evidence-B/phase-order-selftest.log`.

The detached checkout was removed after proof. No mutation was applied to the implementation worktree. No check failed, so no base-failure comparison was needed.

**Repair:** Add the smallest test at the blueprint parser boundary asserting that research immediately follows info-gathering in all four blueprints. Use phase names rather than numeric indices. Show it fails on this same order change and passes on the implementation. The same assertion can verify the research skill, default route, checkpoint policy and website extension anchor from criterion 1. No new live recording is needed for a test-only repair.

## Verification and accepted implementation

The implementation report's final-head logs establish parity (23 pass), contracts (`contracts: ok`), hooks typecheck (exit 0), test_changed (exit 0), selftest (3142 pass, 3 todo, 0 fail), the criteria run (178 pass, 3 todo, 0 fail), and the separate stage-2 replay (14 pass). Those checks were not rerun on an unchanged implementation without a concern. The phase-order concern was verified separately above.

- Criterion 1: Current phase order, default routes, checkpoint policy, extension anchors, PCC-002/002A rows and R0 reuse instructions match the plan. F1 covers the unguarded order outcome.
- Criterion 2: Recorded build/reuse/refresh files and transcripts show scoped research, verbatim sourced entries, unchanged reuse bytes, a reuse decision log, and one refresh Write after checking the draft. Comparing the recorded tool-result text to the saved quotes found all build/refresh quotes, allowing HTML line-break removal for build entry 19. No invented client reviews are recorded.
- Criterion 3: Empty research has reasoned sources. Website missing-research prep stops and its approved case carries null research paths with approval. Landing empty-research prep stops and its approved case logs approval. IN5 is consistent with the design's empty-result outcome: missing landing paths stop earlier at handoff validation.
- Criterion 4: Website prep, manifest, actual batch-lane create/read validation and recorded worker reads carry voice then research whole. Landing has a required research path, canonical discovery row and exact shared-business producer. business_data_path retains its null producer.
- Criterion 5: Canonical testimonials paths and removal of landing inference/owner-written VOC inputs match the changed skills and blueprint trees.
- Criterion 6: Four Phase 1 descriptions and user-phase-gate text allow operator-supplied or operator-requested agent-filled inputs.
- Criterion 7: voc-mining remains the format/method definition and retains the no-inferred-quote rule. Skill sourcing names source types and uses the existing browser access contract.
- Criterion 8: Oracle pins research to Opus 5.5/medium on the stated operator basis. Test helpers remove phase-position/count maintenance, pin counts are removed, and the report's dummy-phase proof passed 559 tests.
- Criterion 9: Stage 2 and stage 3 replay real committed research and writer outputs. Child tier checks use the recorded transcripts. Remaining spine todos belong to other leaves.

The report identifies representativeness and explicit refresh:true as unproven, matching the plan's declared limitations. No additional blocker is claimed for these accepted limitations.

## Documentation and AREA pointers

Changed behavior is described in the research skill/library, website prep and unit contracts, landing skill, four blueprints, business-data discovery, domain routing and extension docs. The docs were checked with the current implementation and recorded outputs.

A shell listing from the repository root checked every concrete checkout path in the changed `.claude/skills/AREA.md`: template, principles-dev, shared subroutine README, repo-paths index, secret-env directory, injector, batch-lane, skill-shape contract, arch-discover-providers, new write-research-voc directory and its check script, formspark fixture directory, creating-skills guide, hooks AREA and workflow AREA. All exist. Relative skill paths were resolved under `.claude/skills/` or the named skill. Runtime `00-network/` and its pools, and the generic test/run-fixtures.ts pattern, are examples rather than promised checkout files. No new dead AREA pointer was found.

## Test-Change trailer judgment

All 151 `Test-Change:` trailers in base..HEAD are listed below. Each was judged against its cited source and the relevant diff. The changed-file rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts` includes test-directory helpers, capture drivers, recordings and context-loading coverage.

| Commit | Trailers | Judgment |
|---|---:|---|
| f39289551 | 1 | Pin/effort count removal is supported by brief criterion 8. Per-skill validation remains. |
| e4075f990 | 11 | Phase-position/count changes are supported by brief criterion 8. No regression scenario is removed. F1 is a separate missing outcome assertion. |
| 2122d5470 | 1 | Adds landing input/inference/path cases, without deleting an existing expectation. |
| 6c07b5eee | 1 | Landing checkpoint set change is explicitly supported by design Q8-8a. |
| feca2826a | 1 | Adds website research cases, without changing an existing expectation. |
| 83fd08ac8 | 2 | Capture changes implement the new research chain and criterion 8 phase-position requirement. |
| a55c6709e | 1 | Empty-file seed follows the actual required-path admission contract and plan IN5. |
| 08b34eb08 | 2 | Draft lane changes are supported by the captured structured-path refusal and the existing user lane. |
| 13a59dd2c | 126 | Each old recording replacement/deletion cites brief outcomes 3-4. These are coherent live re-recording batches, with capture metadata and child transcripts, not selectively patched assertions. |
| 6031b8049 | 4 | Spine todo replacement, research read expectations, session renames and hero-field parser change follow D12/brief 6b and actual recorded output. The parser now accepts both the subroutine's bold label and the kit's H3 field. Coverage is generated. |
| 297fe1c28 | 1 | Generated context-loading coverage follows the two declared empty-library subroutine targets. |

## Nits and operator actions

No additional Nits or operator actions. No reusable Nit remains to record in learnings.

## Test-Change trailers (complete list)

`f39289551` Test-Change: .claude/hooks/tests/skill-effort-pins.test.ts brief done-criterion 8: adding or removing a pinned skill needs no hand-edited skill or effort count
`e4075f990` Test-Change: .claude/hooks/tests/business-write-process.test.ts brief done-criterion 8: inserting a phase needs no hand-edited phase index; positions now read from the blueprint, no expectation changed
`e4075f990` Test-Change: .claude/hooks/tests/client-voice-spine.test.ts brief done-criterion 8: inserting a phase needs no hand-edited phase index; positions now read from the blueprint, no expectation changed
`e4075f990` Test-Change: .claude/hooks/tests/hook-state.test.ts brief done-criterion 8: inserting a phase needs no hand-edited phase index; positions now read from the blueprint, and expected counts, indices and next-phase names that only restated blueprint positions now come from the blueprint
`e4075f990` Test-Change: .claude/hooks/tests/parallel-with-phase-flow.test.ts brief done-criterion 8: inserting a phase needs no hand-edited phase index; positions now read from the blueprint, no expectation changed
`e4075f990` Test-Change: .claude/hooks/tests/phase-actor.test.ts brief done-criterion 8: inserting a phase needs no hand-edited phase index; positions now read from the blueprint, and expected counts, indices and next-phase names that only restated blueprint positions now come from the blueprint
`e4075f990` Test-Change: .claude/hooks/tests/refine-writer-sync-gate.test.ts brief done-criterion 8: inserting a phase needs no hand-edited phase index; positions now read from the blueprint, no expectation changed
`e4075f990` Test-Change: .claude/hooks/tests/user-phase-gate.test.ts brief done-criterion 8: inserting a phase needs no hand-edited phase index; positions now read from the blueprint, no expectation changed
`e4075f990` Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts brief done-criterion 8: inserting a phase needs no hand-edited phase index; positions now read from the blueprint, no expectation changed
`e4075f990` Test-Change: .claude/hooks/tests/validate-parallel-execution.test.ts brief done-criterion 8: inserting a phase needs no hand-edited phase index; positions now read from the blueprint, no expectation changed
`e4075f990` Test-Change: .claude/hooks/tests/validate-photo-intake.test.ts brief done-criterion 8: inserting a phase needs no hand-edited phase index; positions now read from the blueprint, and expected counts, indices and next-phase names that only restated blueprint positions now come from the blueprint
`e4075f990` Test-Change: .claude/hooks/tests/harness/state-fixtures.ts added blueprintPhaseIndex, blueprintPhaseAfter and blueprintPhaseCount helpers; no existing expectation changed
`2122d5470` Test-Change: .claude/hooks/tests/landing-writer-context.test.ts added research input, no-inference and testimonials-path cases; no existing expectation changed
`6c07b5eee` Test-Change: .claude/hooks/tests/blueprint-checkpoint-cadence.test.ts design voice-voc Q8-8a: landing's info-gathering-research phase is checkpoint true, so the landing checkpoint set gains it
`feca2826a` Test-Change: .claude/hooks/tests/website-writer-context.test.ts added customer-words stop and research source_paths cases; no existing expectation changed
`83fd08ac8` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts added no-voc cases, research seeding, evidence root flag and per-case reseed; no recorded expectation changed
`83fd08ac8` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts phase index read from the blueprint because brief done-criterion 8 forbids hand-edited phase indices; added research session, chaining and no-voc cases
`a55c6709e` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts no-voc cases seed the recorded empty research file because validate-handoff.ts refuses a required voc_research_path that does not exist (worker scratch run); no recorded expectation changed
`08b34eb08` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-research.ts deliverable_dir moved to user/research because the live C1 build run was refused by the structured-path hook under context/research; no recorded expectation changed
`08b34eb08` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts same deliverable_dir move for the landing research session, for the same live refusal; no recorded expectation changed
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/01-copy-prep/captures/posttool-toolu_01CnWLhWWKaTmwcj931r8h7g.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/01-copy-prep/captures/pretool-toolu_01CnWLhWWKaTmwcj931r8h7g.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/01-copy-prep/captures/subagentstop-a675fca240ef17efb.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/01-copy-prep/claude-result.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/01-copy-prep/transcript-child.jsonl re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/02-copy-execution/captures/posttool-toolu_01GLSs1QMBHp82ku6KU8pmoy.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/02-copy-execution/captures/pretool-toolu_01GLSs1QMBHp82ku6KU8pmoy.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/02-copy-execution/captures/subagentstop-a6a8eb21a394df8dc.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/02-copy-execution/claude-result.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/02-copy-execution/transcript-child.jsonl re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/03-copy-verify/captures/posttool-toolu_01BJrt9FCq7bb3QuzuSgU6fH.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/03-copy-verify/captures/pretool-toolu_01BJrt9FCq7bb3QuzuSgU6fH.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/03-copy-verify/captures/subagentstop-ac16186525e067e05.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/03-copy-verify/claude-result.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/03-copy-verify/return.txt re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/03-copy-verify/transcript-child.jsonl re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/disclaimer.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/field-mapping.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/landing-page.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/awareness-and-offer-mode.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/section-sequence.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/trust-signal-plan.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/voc-synthesis.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/privacy-policy.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/logs/testing/test-verify/2026-10-08-month-end-close-review-copy-verify.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/logs/writing/write-draft-landing-copy/2026-10-08-month-end-close-review-execution.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/logs/writing/write-draft-landing-copy/2026-10-08-month-end-close-review-prep.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/orchestrator/handoffs/landing-happy-copy-execution-001.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/orchestrator/handoffs/landing-happy-copy-prep-001.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/orchestrator/handoffs/landing-happy-copy-verify-001.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/meta.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/neutral/01-copy-prep/captures/posttool-toolu_01QxKZdqBRm4fVMxYjHJPQhw.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/neutral/01-copy-prep/captures/pretool-toolu_01QxKZdqBRm4fVMxYjHJPQhw.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/neutral/01-copy-prep/captures/subagentstop-a748bb63605a0dab6.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/neutral/01-copy-prep/claude-result.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/neutral/01-copy-prep/handoff.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/neutral/01-copy-prep/return.txt re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/neutral/01-copy-prep/session.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/neutral/01-copy-prep/transcript-child.jsonl re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/neutral/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/awareness-and-offer-mode.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/neutral/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/section-sequence.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/neutral/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/trust-signal-plan.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/neutral/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/voc-synthesis.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/neutral/artifacts/workspaces/landing-pages/logs/writing/write-draft-landing-copy/2026-10-08-month-end-close-review-prep.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/neutral/artifacts/workspaces/landing-pages/orchestrator/handoffs/landing-neutral-copy-prep-001.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/neutral/meta.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/stop/01-copy-prep/captures/posttool-toolu_01VjwTrh3Dyc6amcbqX8LQTD.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/stop/01-copy-prep/captures/pretool-toolu_01VjwTrh3Dyc6amcbqX8LQTD.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/stop/01-copy-prep/captures/subagentstop-a75943c2b74f4cb6f.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/stop/01-copy-prep/claude-result.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/stop/01-copy-prep/handoff.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/stop/01-copy-prep/return.txt re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/stop/01-copy-prep/session.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/stop/01-copy-prep/transcript-child.jsonl re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/stop/artifacts/workspaces/landing-pages/orchestrator/handoffs/landing-stop-copy-prep-001.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/stop/meta.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/01-prep/captures/posttool-toolu_016XsXQzJNvwnMGFhz9iuPyx.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/01-prep/captures/pretool-toolu_016XsXQzJNvwnMGFhz9iuPyx.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/01-prep/captures/subagentstop-a1b8ea928cc2a7641.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/01-prep/claude-result.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/01-prep/return.txt re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/01-prep/session.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/01-prep/transcript-child.jsonl re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/02-write-1/captures/pretool-toolu_013f5T28Jtf2oRpZeP3JY66d.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/02-write-1/captures/subagentstop-ad43824a7c05cac87.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/02-write-1/claude-result.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/02-write-1/handoff.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/02-write-1/session.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/02-write-1/transcript-child.jsonl re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/03-verify/captures/posttool-toolu_01D4R3EFLcvHtvWHwT7VgEFn.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/03-verify/captures/pretool-toolu_01D4R3EFLcvHtvWHwT7VgEFn.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/03-verify/captures/subagentstop-a6bfb4f2d5a979332.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/03-verify/claude-result.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/03-verify/return.txt re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/03-verify/session.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/03-verify/transcript-child.jsonl re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/contact.yaml re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/homepage.yaml re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/internal-links.yaml re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/sports-injury.yaml re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/summit.yaml re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/contact.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/location-pages/summit.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/sports-injury.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/unit-outcomes.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/artifacts/workspaces/website/logs/testing/test-verify/2026-10-09-hollow-brook-content-writing-verify.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/artifacts/workspaces/website/logs/writing/write-batch/2026-10-09-website-writing-r1-b1.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/artifacts/workspaces/website/logs/writing/write-content/2026-10-09-hollow-brook-happy-prep.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/artifacts/workspaces/website/orchestrator/handoffs/website-writing-r1-b1.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/meta.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/neutral/01-prep/captures/posttool-toolu_01VpFSEtk7F7JWyPdkDYqkPM.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/neutral/01-prep/captures/pretool-toolu_01VpFSEtk7F7JWyPdkDYqkPM.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/neutral/01-prep/captures/subagentstop-a224cd2f4aeed1c87.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/neutral/01-prep/claude-result.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/neutral/01-prep/return.txt re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/neutral/01-prep/session.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/neutral/01-prep/transcript-child.jsonl re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/neutral/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/_batch-assignments.yaml re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/neutral/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/contact.yaml re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/neutral/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/homepage.yaml re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/neutral/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/internal-links.yaml re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/neutral/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/sports-injury.yaml re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/neutral/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/summit.yaml re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/neutral/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/neutral/artifacts/workspaces/website/logs/writing/write-content/2026-10-09-hollow-brook-neutral-prep.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/neutral/meta.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/stop/01-prep/captures/posttool-toolu_013ubh6PqPwVzDonEkRCHgyv.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/stop/01-prep/captures/pretool-toolu_013ubh6PqPwVzDonEkRCHgyv.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/stop/01-prep/captures/subagentstop-a23e84a878eb5b196.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/stop/01-prep/claude-result.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/stop/01-prep/return.txt re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/stop/01-prep/session.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/stop/01-prep/transcript-child.jsonl re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/stop/artifacts/workspaces/website/logs/writing/write-content/2026-10-09-hollow-brook-stop-prep.md re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/stop/meta.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/01-copy-prep/handoff.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/01-copy-prep/return.txt re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/01-copy-prep/session.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/02-copy-execution/handoff.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/02-copy-execution/return.txt re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/02-copy-execution/session.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/03-copy-verify/handoff.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/happy/03-copy-verify/session.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`13a59dd2c` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/02-write-1/captures/posttool-toolu_013f5T28Jtf2oRpZeP3JY66d.json re-recorded live because brief outcomes 3-4 make prep and the landing writer read voc/research.md; the old recording predates it
`6031b8049` Test-Change: .claude/hooks/tests/client-voice-spine.test.ts plan D12 and brief 6b criterion 1 replace the stage-2 todo and drop voc-research-step from the stage-3 todo; the website/happy recording declares and reads voc/research.md in source_paths; the landing/happy recording renamed its session dirs to 01-research..04-copy-verify, dated its copy-verify log 2026-10-09 and writes hero fields as kit-template level-3 headings
`6031b8049` Test-Change: .claude/hooks/tests/website-writer-voice.test.ts the website/neutral recording seeds voc/research.md, so source_paths is [voc/research.md] per plan D5 init-manifest
`6031b8049` Test-Change: .claude/hooks/tests/landing-writer-voice.test.ts brief 6b criterion 3 adds the landing no-voc and no-voc-approved recordings
`6031b8049` Test-Change: .claude/hooks/tests/context-loading-coverage.md regenerated by hooks:verify-libraries for the new write-research-voc skill
`297fe1c28` Test-Change: .claude/hooks/tests/context-loading-coverage.md regenerated by hooks:verify-libraries after write-research-voc declared its two subroutine targets

## Phase result

`akrogon phase voc-research-step check.repair --slot B --verdict fix` returned `moved check.repair`.

## check.repair — 2026-10-09

Reviewed both initial review files. A records no Fix or operator action. B's F1 is the only Fix. No plan/design change or handoff to A is needed.

**F1 repaired:** Commit `701bd6988d19774eba924e6f8350c3685b72919c` adds four blueprint-parser assertions in `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts`. Each finds info-gathering by name and requires research as its immediate successor. Existing assertions are unchanged. This missing-test Fix needs one test-only commit, with no product behavior change or separate code fix. Its final trailer cites brief done-criterion 1.

**Fail/pass proof:** A detached checkout at the reviewed head received the new test and the exact previously recorded four-blueprint order break (`phase-order-probe.diff`). The test command was `bun test --isolate ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts`.

- Broken order: exit 1, 2 pass, 4 fail. All four new cases fail. Websites receive `information-architecture` and landing receives `copy-prep` where `info-gathering-research` is required. Log: `review-evidence-B/repair-F1-fail.log`.
- Restore only the four blueprints to the correct implementation order, keep the new assertions: exit 0, 6 pass, 0 fail. Log: `review-evidence-B/repair-F1-pass.log`.
- At the repair commit, insert a non-checkpoint dummy phase after project-init in each of the four blueprints: exit 0, 6 pass, 0 fail. This verifies the new test preserves criterion 8's independence from numeric phase positions. Log: `review-evidence-B/repair-F1-dummy-phase.log`.

Each scratch checkout used the configured frozen dependency install under its installation lock. Both scratch worktrees were removed. These expected deliberate-break failures are the recorded F1 proof, not unexplained check failures. No base-defect comparison is needed.

### Final validation at 701bd6988

| Configured check | Result | Log under review-evidence-B/ |
|---|---|---|
| parity | exit 0, 23 pass | repair-parity.log |
| contracts | exit 0, contracts: ok | repair-contracts.log |
| test | exit 0, parity and contracts pass | repair-test.log |
| test_changed | exit 0, AKROGON_BASE present, parity and contracts pass | repair-test-changed.log |
| selftest | exit 0, 3146 pass, 3 todo, 0 fail, 217 files, 131.44 s | repair-selftest.log |
| plan's hooks:typecheck | exit 0 | repair-typecheck.log |

All configured checks ran their printed command, including the frozen dependency setup under the installation lock. `merge_checks` were not run.

Proof for every plan done-criterion:

| Criterion | Evidence after repair |
|---|---|
| 1 phase order, checkpoint, anchor, R0 reuse | New parser assertions now catch the wrong order. Cadence/phase tests pass in selftest; contracts pass. Blueprint routes, extension anchors, PCC rows and R0 instructions are unchanged from the reviewed implementation. |
| 2 build/reuse/refresh | Stage 2 replay and real CLI checks pass within selftest. Recorded decision logs, bytes and one checked refresh Write remain unchanged. |
| 3 empty/stop/approval | CLI validator, website no-voc/approved replay and landing empty/approved replay pass within selftest. |
| 4 research reaches writers | Stage 3/4 source_paths, real batch/read checks, writer-context tests and producer contracts pass. |
| 5 canonical testimonials, no inference | Landing-writer-context tests pass. Skill and blueprint cleanup remains unchanged. |
| 6 operator/agent input language | Read the current four Phase 1 descriptions and gate header/message. Expected operator-supplied or operator-requested agent-filled wording remains. The plan's stale-wording search has no matches. |
| 7 one method file, no retrieval-tool coupling | research-voc-context tests pass in selftest; format and no-inferred-quote rule are unchanged. |
| 8 no maintained counts/indices | Pin and phase tests pass, contracts pass, and the new assertions pass the extra-phase proof above. Existing broader dummy-phase/pin proof remains applicable to unchanged code. |
| 9 real spine recordings and tier proof | Whole selftest replays stages 2/3/4, including child transcript tier checks. Recordings and prompts are unchanged, so no fresh live run is required. |

`git diff 297fe1c28..HEAD --check` passes. The implementation worktree is clean. Only the requested 17-line test addition was committed. No temporary helper files or scratch worktrees remain from this pass. No new live-run cost or external mutation occurred.

No open Fix, operator action or Handed to A item remains. B retains no reusable Nit requiring a learnings entry. Ready for merge.

Phase result: `akrogon phase voc-research-step merge --slot B` returned `moved merge`.

## merge — 2026-10-09, solo attempt d9ea72ae-c8e6-4bcb-b03e-838f2fdea1df

Old base: d112fde3ade107402c0655d4e1670fa62ac36ae1.
Prior reviewed/repaired head: 701bd6988d19774eba924e6f8350c3685b72919c.
Fetched origin and rebased onto origin/main: 46cf9c161dfd6ea3b73eb40173fcc383c7fa2ae6.
Resolved head: 9b49ea69e2141ac0ac2501b5a880fa1866bb854e.
Post-rebase akrogon config refreshed AKROGON_BASE to 46cf9c161dfd6ea3b73eb40173fcc383c7fa2ae6.

Conflicts retained both true sides:
- write-content/SKILL.md keeps rewrite_unit_ids and no_customer_words_approval.
- write-batch/SKILL.md keeps sibling-hero rewrite rules and voice-then-research reads.
- capture-website.ts keeps rewrite cases, isolated rewrite root and IA paths alongside no-voc cases, research seeding and evidence-root selection. Replay exclusion lists are combined.
- client-voice-spine.test.ts keeps rewrite replay tests alongside research and no-voc replay tests. The stage-3 todo now names only local-area-facts, since selected-page-rewrite is already on the new base.

Integration commit 9b49ea69e seeds the merged rewrite capture with recorded research, because it begins with create prep and would otherwise halt under criterion 3. This is one existing-helper call and changes no recorded expectation. Its Test-Change trailer cites that outcome.

Range comparison: review-evidence-B/merge-range-diff.log records `git range-diff d112fde3..701bd6988 46cf9c161..9b49ea69e`. No existing assertion or recording was removed during resolution. git diff --check passes. All configured checks will run on the resolved head.

Merge checks on 9b49ea69e2141ac0ac2501b5a880fa1866bb854e all exited 0:

| Check | Result | Log under review-evidence-B |
|---|---|---|
| parity | 23 pass | merge-parity.log |
| contracts | contracts: ok, existing backlink-audit warnings | merge-contracts.log |
| test | parity and contracts pass | merge-test.log |
| test_changed | refreshed AKROGON_BASE, parity and contracts pass | merge-test-changed.log |
| selftest | 3210 pass, 3 todo, 0 fail, 221 files, 135.12 s | merge-selftest.log |
| merge verify | framework:verify exit 0, fast and core suites pass | merge-verify.log |

Every configured check included frozen dependency setup under the installation lock. No merge_covers or advisory commands were configured. Inner FAIL messages in the variant and tracking negative fixtures are expected and their parent tests pass. The worktree is clean and git diff --check passes.

Read all ten leaf briefs under the client-voice-writing epic to prepare for any completion owner: business-output-authority, local-area-facts, voc-research-step, copy-gates-cleanup, copy-review-step, selected-page-rewrite, landing-writing-brief, pitch-writing-brief, satellite-writing-brief and website-writing-brief.

The initial merged --check refused only an untracked Python bytecode cache generated by framework:verify. Removed that generated file and empty __pycache__ directory. No code changed. The worktree is clean. Retried `akrogon phase voc-research-step merged --slot B --check --attempt d9ea72ae-c8e6-4bcb-b03e-838f2fdea1df`: exit 0, `ok`.

Landing result: `akrogon phase voc-research-step merged --slot B --attempt d9ea72ae-c8e6-4bcb-b03e-838f2fdea1df` exited 0 and printed `moved merged`. The command pushed the tested head and moved the leaf to merged. No issue complete or epic complete line was printed, so no completion broadcast applies.
