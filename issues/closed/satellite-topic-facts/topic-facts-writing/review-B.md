# Slot B review — 2026-10-23

Verdict: fix

Base: `7c50c1216a50d5f5aecd2c326e5330d53f1c248d`
Reviewed head: `cf0dcce36bbdc9803118feaf94464ef69427751b`
Initial whole-diff review, blind. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read. No code was changed or committed.

## Fixes

### F1 — The shared Writing brief still excludes the new fact source

Location: `.claude/skills/write-satellite-content/kit/quickref.md:35-37`.

The real writer and satellite reviewer read this section. Line 35 says facts come only from supplied_facts, provider_context, subject entities and the proper-noun allowlist. Line 36 prohibits anything those records do not support. The added line 37 separately allows topic_facts without updating that exclusive rule. The seed's CDC excerpt comes from topic_facts, not any of the previously permitted fact records. A writer or reviewer following the exclusive rule can therefore omit or remove the exact fact this leaf is meant to introduce. The successful recording demonstrates one interpretation, not agreement of the instructions.

This violates criterion 5 and design Q2's single fact-source rule including supplied excerpts. Update the existing rule to include topic_facts and keep the credit/binding instructions consistent with it. This changes model-facing instructions, so follow the recorded-output rule for affected recordings under the existing grant bounds.

The doc tests currently pass despite this contradiction: they count the phrase “facts come only from” and check for field-name substrings, rather than judging whether that exclusive source list includes the excerpts. Do not treat that green result as proof of criterion 5.

Evidence: `check review-b-contract: 0 implementation/check-review-b-contract-1792776279964-2257155.log`; `check review-b-locations: 0 implementation/check-review-b-locations-1792776335940-2259862.log`. Both logs were read back with akrogon log.

### F2 — Unknown-fact diagnostics omit the bound passage

Location: `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:967`.

Criterion 2 explicitly requires rejection at assembly and verify naming the page, id and passage. The unknown-id branch throws only `TOPIC_BINDING_UNKNOWN_FACT: <id>`. Both consumers retain that detail, with their page context, but neither adds the passage. Consequently an unknown-id binding reaches repair without the offending passage in its finding. The missing-passage branch already includes the passage.

The criterion's named unknown-id scenario is the blocking source here. No production incident is required. Include the supplied binding's passage in the shared diagnostic and prove both consumers retain the required context. Existing tests assert only the code/id, so they cannot detect this criterion failure. Plan D2 and the associated test expectations underspecify the locked brief outcome. Any expectation correction belongs to A under the repair split.

Evidence: `check review-b-contract: 0 implementation/check-review-b-contract-1792776279964-2257155.log`; `check review-b-flow: 0 implementation/check-review-b-flow-1792776292220-2257699.log`; `check review-b-tests: 0 implementation/check-review-b-tests-1792776280096-2257212.log`. Logs read back with akrogon log.

## Verification and scope

- `akrogon verify` reused receipt `6688f2b1-8344-4376-af81-cd989c935b15`, tree `4de48be5f4cc95a7d3d4e08eb92d4484657b4e77`. The reviewed head has the same tree as reported head 5f7355ba3. Later commits add only trailers. No test, helper, fixture or runner changed after the cited green proofs.
- Required check: `check cheap: 0 implementation/check-cheap-1792776185661-2246408.log`, read with akrogon log. This is the configured flock/install/own-modules/cheap command, not a substitute runner.
- Criterion proofs: `check sweep-write-satellite3: 0 implementation/check-sweep-write-satellite3-1792776108662-2237881.log` (383 pass), `check spine-full: 0 implementation/check-spine-full-1792776124439-2239056.log` (185 pass), and `check u4-live-plan: 0 implementation/check-u4-live-plan-1792774590375-2116263.log` (2 pass, real facts stage and prep). Logs read with akrogon log. These execute the planned test files. The green diagnostic/doc assertions do not discharge F1/F2.
- Red-first artifacts read: `check red-contract: 1 implementation/check-red-contract-1792773596064-1447177.log` and `check red-assemble: 1 implementation/check-red-assemble-1792773598928-1448716.log`. The failures exercise absent fields/shared helper and the assembly boundary. No red current check required a retry or known-red disposition.
- Prep embeds full records from the network facts file. Assembly checks the brief supply, verify checks the frozen network supply, and repair briefs copy/reconstruct records and attach evidence bindings. Supplied publishers are unioned at all three construction sites. Outbound/link-plan/dilutor enforcement is unchanged. The recorded CDC fact has a binding, and the recorded review removes the overstated CDC plant while retaining the supported binding. These observations are limited to the committed cases, not general semantic accuracy of future model output.
- Changed behavior documentation opened: quickref Writing brief, writer SKILL, batch repair instructions, both repair subroutines, satellite review lane and unchanged review SKILL Steps 1–4. The reference index and skills AREA entry were followed. No AREA.md is changed or deleted in this diff. No lessons file changes are in this diff.
- Grant reference: readiness.yaml, approved 2026-10-23 by the operator, principal implementer/checker seats as ivan. This review made no paid model call, public GET or live mutation. The report records six review launches across revised plants/source commits. The grant bounds remain at most three attempts per recorder per final commit, with pinned models and cleanup. F1 must not be repaired by treating the six launches as permission for unbounded retries. No operator-only fix was established in this review.

## Test-Change assessment

The trailers below are the complete list in base..HEAD, grouped by commit. The path rule was read from `/home/ivan/Work/infra/akrogon/src/test-files.ts`. The initial test additions cite the planned criteria. Seed/capture/recording updates cite D8/D9 and their real CDC/model recordings. The link-anchor expectation changes cite the re-recorded writer output, whose actual anchors gained possessives. Copying seed facts into the recorded verify fixture restores that real recording's supply. Plant anchor changes follow the new recorded bodies. The brief_miss change cites recorded refusals and moves the same missing-required-section outcome to the about page without dropping the six plant kinds. These sources justify the changed expectations as a batch. Directory-level recording trailers are supplemented by the final per-file trailer commits. F2 identifies the separate brief-versus-test diagnostic gap.

```text
72c6f84b1 test(topic-facts-writing): red proofs for topic-facts briefs, bindings and docs ahead of implementation
Test-Change: .claude/hooks/tests/client-voice-spine.test.ts plan.synthesis slot A: stage-4 (d2) grant line, (g) seed-facts brief/evidence/page assertions and stage-5 (i) binding-resolution case for topic-facts-writing criteria 4/6/7
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review-plants.ts plan.synthesis slot A: satellite unsupported_claim now names the CDC publisher and overstates the supplied fact for criterion 7
Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts plan.synthesis slot A: topic-facts assembly describe covers bound-passage clean run, both binding codes, non-array draft, publisher union and fact-source outbound for criteria 2/3/4
Test-Change: .claude/skills/write-satellite-content/test/content-batch-schemas.test.ts plan.synthesis slot A: page-brief topic_facts/topic_bindings and page-evidence topic_bindings accept/reject cases for criteria 1/2
Test-Change: .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts plan.synthesis slot A: assertTopicBindings check cases and buildPageProperNounAllowlist extra-param cases for criteria 2/3
Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts plan.synthesis slot A: B2 embeds real execTopicFacts records and publishers; D6c recompute passes brief publishers for criteria 1/3
Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts plan.synthesis slot A: topic-facts prep describe covers verbatim records, publisher union and non-topic absence for criteria 1/3
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts plan.synthesis slot A: topic-facts verify describe covers both binding codes, topic_bindings_missing, publisher union and repair-brief fields for criteria 1/2/3/8
Test-Change: .claude/skills/write-satellite-content/test/topic-fact-docs.test.ts plan.synthesis slot A: new suite locks the fact rule once in the Writing brief and names bindings in repair/review instructions for criteria 5/8
34acc2581 feat(topic-facts-writing): add topic facts/bindings contract, schemas and assembly wiring
9ececaa7a docs(topic-facts-writing): once-only fact rule, topic_binding repairs, review lane and allowlist clauses
satellite review lane re-judges facts against excerpt records, and the
812426ea1 test(topic-facts-writing): seed topic facts through the producer composition (U3)
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-topic-facts.ts topic-facts-writing D8 seed facts: one-shot builder writing the seed citations pool, running the producer runCapture on the CDC dilutor and composing topic-facts.json via buildTopicFactsFile with a locally computed binding
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/seed/artifact/00-network/citations.json topic-facts-writing D8 seed facts: frozen citation pool for the two seed dilutor URLs, CDC entry carrying the publisher prep and the writer print
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/seed/artifact/00-network/captures/914394a0dc5571563001733bea188b1f56a9ead70903ae2e9beddffb078e8f17.json topic-facts-writing D8 seed facts: real anonymous CDC falls capture record under the leaf grant
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/seed/artifact/00-network/topic-facts-judgments.json topic-facts-writing D8 seed facts: one judged fact for site-1/walking-back-after-a-knee-injury, excerpt cut verbatim from the committed capture
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/seed/artifact/00-network/topic-facts.json topic-facts-writing D8 seed facts: built by buildTopicFactsFile over the committed config, sitemap, citations and capture with the HEAD revision and command stamped
63d7116ed chore(topic-facts-writing): name the leaf grant on the write-stage recorder (D9)
fb17b649d feat(topic-facts-writing): embed topic facts in briefs and recheck bindings in verify (U4)
da9009011 test(topic-facts-writing): re-record satellite write stage on the leaf grant; re-point review plants
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording topic-facts-writing D9 re-record under the 2026-10-23 grant on the topic-facts seed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review-plants.ts topic-facts-writing D9: satellite find strings re-pointed at the re-recorded body; unsupported_claim names the CDC publisher against the supplied excerpt
81e4e9888 test(topic-facts-writing): satellite review recording attempt 1 (5/6 plants, brief_miss unmet)
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite topic-facts-writing D9: re-recorded review attempt 1, 5 of 6 plant expectations met
867979e69 test(topic-facts-writing): strengthen satellite brief_miss plant; review recording attempt 3 (5/6)
article's ending. The plant is corrected so the excuse cannot exist —
paragraph so its find no longer sits inside the removed block. The
attempt-3 recording on disk keeps the earlier plant set as evidence.
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review-plants.ts topic-facts-writing D9: brief_miss removes Questions and conclusion together so a restored ## heading is unambiguous; sense re-pointed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite topic-facts-writing D9: review recording attempt 3 (5 of 6, brief_miss declined again)
9d93dccb2 test(topic-facts-writing): brief_miss removes a covered-less section, not a link-carrying one
remaining section covers route choice — restoring it as its own
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review-plants.ts topic-facts-writing D9: brief_miss find drops Pick routes; repeated_passage and sense re-pointed to surviving sections
90e7f8634 test(topic-facts-writing): move brief_miss to the about body; review recording attempt 5
recording kept: all six plants pass, the edits table lacks a row for
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review-plants.ts topic-facts-writing D9: brief_miss re-pointed at about.body.md How it researches
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite topic-facts-writing D9: recording attempt 5, 6 of 6 plants, 5 of 6 edit rows
a553ff985 test(topic-facts-writing): satellite review recording, 6/6 plants and edits
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite topic-facts-writing D9: final review recording on the topic-facts seed
5f7355ba3 test(topic-facts-writing): recorded verify loads the seed facts file; anchor constants refreshed
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts topic-facts-writing D5: recorded-body verify copies the seed topic-facts.json into the repo fixture
Test-Change: .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts topic-facts-writing D9: link-order constants match the re-recorded pages
799606bcc test(topic-facts-writing): per-file citations for the re-recorded write and review fixtures
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/captures/posttool-toolu_01PKYAhVGHtk9bnjxYku24SR.json topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/captures/pretool-toolu_01PKYAhVGHtk9bnjxYku24SR.json topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/captures/subagentstop-a997c4d1a396c245b.json topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/claude-result.json topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/handoff.json topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/return.txt topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/session.json topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/transcript-child.jsonl topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/_content-manifest.yaml topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/bodies/about.body.md topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/bodies/contact.body.md topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/bodies/home.body.md topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/briefs/walking-back-after-a-knee-injury.json topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/evidence/about.json topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/evidence/contact.json topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/evidence/home.json topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/evidence/walking-back-after-a-knee-injury.json topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/pages/about.md topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/pages/contact.md topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/pages/home.md topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/pages/walking-back-after-a-knee-injury.md topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/refusals.json topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/weave-manifest.json topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/_content-manifest.yaml topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/bodies/about.body.md topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/bodies/contact.body.md topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/bodies/home.body.md topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/briefs/walking-back-after-a-knee-injury.json topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/evidence/about.json topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/evidence/contact.json topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/evidence/home.json topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/evidence/walking-back-after-a-knee-injury.json topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/pages/about.md topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/pages/contact.md topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/pages/home.md topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/pages/walking-back-after-a-knee-injury.md topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/refusals.json topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/weave-manifest.json topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/diff.txt topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/log.md topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/meta.json topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/result.json topic-facts-writing D9: satellite review recording re-run under the leaf grant, 6 of 6 plants and edit rows
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/bodies/about.body.md topic-facts-writing D9: satellite write stage re-recorded under the 2026-10-23 grant on the topic-facts seed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/bodies/contact.body.md topic-facts-writing D9: satellite write stage re-recorded under the 2026-10-23 grant on the topic-facts seed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/bodies/home.body.md topic-facts-writing D9: satellite write stage re-recorded under the 2026-10-23 grant on the topic-facts seed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/bodies/walking-back-after-a-knee-injury.body.md topic-facts-writing D9: satellite write stage re-recorded under the 2026-10-23 grant on the topic-facts seed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/briefs/walking-back-after-a-knee-injury.json topic-facts-writing D9: satellite write stage re-recorded under the 2026-10-23 grant on the topic-facts seed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/dispatch-1/posttool-toolu_01FGDr8Lw7jirxcdXJgN4jpG.json topic-facts-writing D9: satellite write stage re-recorded under the 2026-10-23 grant on the topic-facts seed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/dispatch-1/pretool-toolu_01FGDr8Lw7jirxcdXJgN4jpG.json topic-facts-writing D9: satellite write stage re-recorded under the 2026-10-23 grant on the topic-facts seed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/dispatch-1/session.json topic-facts-writing D9: satellite write stage re-recorded under the 2026-10-23 grant on the topic-facts seed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/dispatch-1/subagentstop-ae407767b94401511.json topic-facts-writing D9: satellite write stage re-recorded under the 2026-10-23 grant on the topic-facts seed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/dispatch-1/transcript.jsonl topic-facts-writing D9: satellite write stage re-recorded under the 2026-10-23 grant on the topic-facts seed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/evidence/about.json topic-facts-writing D9: satellite write stage re-recorded under the 2026-10-23 grant on the topic-facts seed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/evidence/contact.json topic-facts-writing D9: satellite write stage re-recorded under the 2026-10-23 grant on the topic-facts seed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/evidence/home.json topic-facts-writing D9: satellite write stage re-recorded under the 2026-10-23 grant on the topic-facts seed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/evidence/walking-back-after-a-knee-injury.json topic-facts-writing D9: satellite write stage re-recorded under the 2026-10-23 grant on the topic-facts seed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/handoffs/round-1/content-summit-notes-2026-q4-r1-b1.json topic-facts-writing D9: satellite write stage re-recorded under the 2026-10-23 grant on the topic-facts seed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/manifest/_content-manifest.yaml topic-facts-writing D9: satellite write stage re-recorded under the 2026-10-23 grant on the topic-facts seed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/meta.json topic-facts-writing D9: satellite write stage re-recorded under the 2026-10-23 grant on the topic-facts seed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/pages/about.md topic-facts-writing D9: satellite write stage re-recorded under the 2026-10-23 grant on the topic-facts seed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/pages/contact.md topic-facts-writing D9: satellite write stage re-recorded under the 2026-10-23 grant on the topic-facts seed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/pages/home.md topic-facts-writing D9: satellite write stage re-recorded under the 2026-10-23 grant on the topic-facts seed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/pages/walking-back-after-a-knee-injury.md topic-facts-writing D9: satellite write stage re-recorded under the 2026-10-23 grant on the topic-facts seed
cf0dcce36 test(topic-facts-writing): citations for final recording artifacts added by the latest runs
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/captures/posttool-toolu_01Xj1xhrHoXpGk2ZeLT6iJSD.json topic-facts-writing D9: final review recording, topic-facts artifacts carried through the review
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/captures/pretool-toolu_01Xj1xhrHoXpGk2ZeLT6iJSD.json topic-facts-writing D9: final review recording, topic-facts artifacts carried through the review
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/captures/subagentstop-a069b4c25c0a986c5.json topic-facts-writing D9: final review recording, topic-facts artifacts carried through the review
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/00-network/captures/914394a0dc5571563001733bea188b1f56a9ead70903ae2e9beddffb078e8f17.json topic-facts-writing D9: final review recording, topic-facts artifacts carried through the review
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/00-network/citations.json topic-facts-writing D9: final review recording, topic-facts artifacts carried through the review
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/00-network/topic-facts-judgments.json topic-facts-writing D9: final review recording, topic-facts artifacts carried through the review
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/00-network/topic-facts.json topic-facts-writing D9: final review recording, topic-facts artifacts carried through the review
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/00-network/captures/914394a0dc5571563001733bea188b1f56a9ead70903ae2e9beddffb078e8f17.json topic-facts-writing D9: final review recording, topic-facts artifacts carried through the review
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/00-network/citations.json topic-facts-writing D9: final review recording, topic-facts artifacts carried through the review
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/00-network/topic-facts-judgments.json topic-facts-writing D9: final review recording, topic-facts artifacts carried through the review
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/00-network/topic-facts.json topic-facts-writing D9: final review recording, topic-facts artifacts carried through the review
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/dispatch-1/posttool-toolu_015LbKFnNRR3csJLuYjwB84P.json topic-facts-writing D9: write-stage re-recording dispatch capture under the 2026-10-23 grant
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/dispatch-1/pretool-toolu_015LbKFnNRR3csJLuYjwB84P.json topic-facts-writing D9: write-stage re-recording dispatch capture under the 2026-10-23 grant
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/dispatch-1/subagentstop-ad9ba85823d27c2e8.json topic-facts-writing D9: write-stage re-recording dispatch capture under the 2026-10-23 grant
```

## check.repair — 2026-10-23

F1 source rule changed to admit supplied_facts, provider_context and topic_facts excerpts, separating name permission from factual support. Before: the exclusive list omitted excerpts. After: excerpts are one of the three factual sources. Initial doc invocation did not discover tests because the path lacked ./ (`check repair-b-f1-doc: 1 implementation/check-repair-b-f1-doc-1792776478864-2265199.log`), so it is not proof. Rerunning the same planned file with an explicit relative path. F1 instruction commit: `2fa2ef683`.

Grant preflight for writer attempt 1 on the newly committed F1 instructions: readiness.yaml operator grant 2026-10-23, principal ivan checker seat, local Claude Code login, exact operation `bun .claude/workflow/scripts/record-satellite-write-stage.ts`, target meta-batch-slot-6 claude-sonnet-5-5/high, no outside write. At most three attempts on these revised instructions. Recorder owns scratch consumer and trust-key cleanup, with absence read-back required.

### F1 work and current evidence

Instruction repair commit `2fa2ef683`; real writer recording commit `601d2b39c`. Before/after instruction text is preserved in `check repair-b-f1-doc: 1 implementation/check-repair-b-f1-doc-1792776478864-2265199.log`. `check repair-b-f1-doc2: 0 implementation/check-repair-b-f1-doc2-1792776489048-2266088.log` runs the same planned doc file with ./ so Bun resolves it as a path, four cases pass. The first invocation executed no tests and counts as no proof.

Writer grant operation completed: `check repair-b-f1-writer1: 0 implementation/check-repair-b-f1-writer1-1792776634507-2265355.log`. Source revision `2fa2ef6839def2672b96fa10f0f598b683fcb149`, session `97da9538-89be-4326-b194-32236e2b20cf`, sonnet-5-5/high, cost $0.5177221, one attempt. Real assembly/finalize/verify passed in the recorder. The article credits Centers for Disease Control and Prevention and retains a topic binding. The recorder verified scratch `/var/tmp/akr-1000/6855/ffe64723/run-tdoHgM/satellite-write-stage-xJvwxQ` absent and associated ~/.claude.json project-key count 0. No retained fixtures or cleanup leftovers. No new CDC capture was needed because its input did not change.

`check repair-b-f1-spine: 1 implementation/check-repair-b-f1-spine-1792776653948-2283075.log`: 183 pass, 2 fail. Real stage-4 prep/assembly/verify and fact/credit assertions pass. Both failures arise from the existing satellite review plant's old `sense` find string, which occurs zero times in the fresh writer body. `check repair-b-f1-sweep: 1 implementation/check-repair-b-f1-sweep-1792776678030-2285792.log`: 382 pass, 1 fail, the old recorded-link anchor expectations disagree with the fresh real writer output. These are causally explained by this repair's new recording, so unrelated-red retry/known-red does not apply. Logs read back with akrogon log. No existing expectation was edited by B.

The fresh writer changes the review's model-facing body inputs as well as its rule. The old review recording is consequently stale and is not accepted as current criterion 7 proof. No review model launch was made against already-known invalid plants. A must correct the plant inputs first under the test-expectation exception, then run the exact planned satellite review recorder under the grant, clean up with its recorded identity, and replay the affected proofs. This is existing machinery, not a missing-machinery stop.

### Handed to A

- F1 remaining proof: update `.claude/hooks/tests/fixtures/client-voice-spine/review-plants.ts` anchors and `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` link expectations to the real writer output in `601d2b39c`, preserving all plant outcomes. This is a correction of existing test expectations, reserved for A. Then use the existing `capture-review.ts --case record --lanes satellite` and cleanup to replace stale criterion 7 evidence, and rerun spine plus the satellite test sweep. F1 instruction repair is done, acceptance remains incomplete until these proofs pass.
- F2: correct plan D2's underspecified diagnostic proof and the existing contract/assembly/verify test expectations against brief criterion 2, then include the passage in the shared unknown-fact diagnostic. Correction of test expectations and the criterion proof is reserved for A. The existing runner can execute these cases, no machinery change is required.

No Fixes were raised in review-A.md. Its Nits require no repair in this pass. No operator-only action is open. No code beyond the F1 instructions and their real writer recording was changed.

Final committed head `601d2b39ccff732521efa0bac5ac0d8eb63bddb8`: `akrogon verify` green, `verify cheap: 0 implementation/check-cheap-1792776768720-2294663.log` (read back with akrogon log). `check repair-b-final-status: 0 implementation/check-repair-b-final-status-1792776758483-2297300.log` confirms a clean worktree and no whitespace errors. This check receipt does not replace the red acceptance proofs above. Handing to A through check.fix.

## check.review re-check — 2026-10-23

Verdict: ready. No open Fixes, reusable Nits or operator actions held by B.

Prior reviewed base/head: `7c50c1216a50d5f5aecd2c326e5330d53f1c248d` / `cf0dcce36bbdc9803118feaf94464ef69427751b`. Handed-off base: `ebd5e74a7`. Reviewed head: `40f7a033aac202c17caa13e3f17de9dbefc11ae7` (same tree as report head `5847d6ee0`).

I computed `git range-diff 7c50c1216..cf0dcce36 ebd5e74a7..5847d6ee0` and the same comparison through actual HEAD. All 15 previously reviewed commits are equal after rebase. Only the seven added repair/trailer commits were reviewed as repair, with main's changes excluded. `check recheck-b-context: 0 implementation/check-recheck-b-context-1792777183339-2324128.log`; `check recheck-b-repair: 0 implementation/check-recheck-b-repair-1792777192523-2324510.log`. Logs read back with akrogon log. No new repair conflicts appear in the range-diff.

F1 closed: the Writing brief now permits supplied_facts, provider_context and topic_facts excerpts in its single exclusive rule. Name permission is distinct from fact support. B's fresh writer recording is preserved (rebased `ff93b60f6`). A re-anchored the same six review defects to that real output and captured a fresh review at opus-5-5/medium. The recorded reviewer removes the CDC walking-prevents-all-falls claim against excerpt f18da18711d0fe8f, retains the supported quoted passage and topic binding, and restores the missing research section. These are representative model observations, not proof of general future model correctness.

F2 closed: the shared unknown-fact throw includes id and verbatim passage. Assembly's existing forwarding preserves that detail, and verify's existing addCheck forwarding also preserves it in the page bucket. The contract and real assembly expectations now require the passage. D2 and both repair instructions agree with the locked criterion. No binding policy or outbound behavior changed.

### Evidence

- E1: `check fix-review-record: 0 implementation/check-fix-review-record-1792777011487-2306590.log`. Real review, session `a3f2d03a-9892-49a0-aada-6d49180b5cce`, cost $0.6769181, one attempt on revised inputs, six plants and six edit rows pass, acceptable copy preserved. Covered by readiness.yaml's 2026-10-23 grant for local Claude login as ivan and the pinned satellite recorder. Case consumer directory absent and trust-key count zero. The evidence root is the kept log holder, not a remaining consumer. This re-check made no paid/live call.
- E2: `check fix-spine: 0 implementation/check-fix-spine-1792777025160-2311654.log`, all 185 pass, including fresh review before-tree equivalence, supported-binding retention and real writer consumers. No spine input changed after this run.
- E3: `check fix-sweep2: 0 implementation/check-fix-sweep2-1792777048667-2314466.log`, all 383 satellite writer/batch/review tests pass after the latest test correction. `check fix-sweep: 1 implementation/check-fix-sweep-1792777029820-2313250.log` is superseded: its only failure was an expectation requiring a period absent from its own binding passage. The final assertion matches that passage verbatim and still requires the id plus full passage. This is a correction of a false expectation, not a weakened diagnostic contract.
- E4: `verify cheap: 0 implementation/check-cheap-1792777085248-2315559.log`. `akrogon verify` in this re-check reused receipt `c3fae8eb-630b-4b75-abf5-9b2d8cbd55f1`, tree `b9e1854ce4b63a072b0e0eb61c2451433bdaf74f`. The final citation-only commit changes no files.
- E5: `check recheck-b-final: 0 implementation/check-recheck-b-final-1792777238698-2326066.log` confirms the corrected rule/diagnostic/consumer forwarding, clean worktree and whitespace check. No AREA.md or lesson files changed in the repair. Affected behavior docs were opened, including quickref and both repair instructions.

Cited logs were read back with akrogon log. Prior green proofs remain valid for unchanged inputs. No new cases are disabled, filtered out, or replaced with stand-ins. No further test rerun is needed for unchanged green evidence.

### Repair Test-Change assessment

All repair trailers are listed below. Writer/review fixture changes cite real replacement recordings on F1's corrected instructions. Plant find strings and link anchors match that real writer output while retaining the same defect outcomes. F2 expectations cite criterion 2's required diagnostic content. The final regex correction removes only an erroneous trailing-period requirement contradicted by the actual test input. The capture citation commit changes no files. These are supported sources for the changes.

```text
dd73d55fd fix(topic-facts-writing): include excerpts in the shared fact-source rule

ff93b60f6 test(topic-facts-writing): re-record writer after F1 source-rule repair
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/bodies/about.body.md review-B F1 and criterion 6: real writer recording from corrected excerpt-source instructions
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/bodies/contact.body.md review-B F1 and criterion 6: real writer recording from corrected excerpt-source instructions
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/bodies/home.body.md review-B F1 and criterion 6: real writer recording from corrected excerpt-source instructions
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/bodies/walking-back-after-a-knee-injury.body.md review-B F1 and criterion 6: real writer recording from corrected excerpt-source instructions
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/dispatch-1/posttool-toolu_012uJUmvcVu3CgT95WY339yq.json review-B F1 and criterion 6: real writer recording from corrected excerpt-source instructions
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/dispatch-1/posttool-toolu_015LbKFnNRR3csJLuYjwB84P.json review-B F1 and criterion 6: real writer recording from corrected excerpt-source instructions
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/dispatch-1/pretool-toolu_012uJUmvcVu3CgT95WY339yq.json review-B F1 and criterion 6: real writer recording from corrected excerpt-source instructions
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/dispatch-1/pretool-toolu_015LbKFnNRR3csJLuYjwB84P.json review-B F1 and criterion 6: real writer recording from corrected excerpt-source instructions
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/dispatch-1/session.json review-B F1 and criterion 6: real writer recording from corrected excerpt-source instructions
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/dispatch-1/subagentstop-ab34ac40d02017ffe.json review-B F1 and criterion 6: real writer recording from corrected excerpt-source instructions
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/dispatch-1/subagentstop-ad9ba85823d27c2e8.json review-B F1 and criterion 6: real writer recording from corrected excerpt-source instructions
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/dispatch-1/transcript.jsonl review-B F1 and criterion 6: real writer recording from corrected excerpt-source instructions
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/evidence/about.json review-B F1 and criterion 6: real writer recording from corrected excerpt-source instructions
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/evidence/contact.json review-B F1 and criterion 6: real writer recording from corrected excerpt-source instructions
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/evidence/home.json review-B F1 and criterion 6: real writer recording from corrected excerpt-source instructions
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/evidence/walking-back-after-a-knee-injury.json review-B F1 and criterion 6: real writer recording from corrected excerpt-source instructions
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/manifest/_content-manifest.yaml review-B F1 and criterion 6: real writer recording from corrected excerpt-source instructions
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/meta.json review-B F1 and criterion 6: real writer recording from corrected excerpt-source instructions
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/pages/about.md review-B F1 and criterion 6: real writer recording from corrected excerpt-source instructions
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/pages/contact.md review-B F1 and criterion 6: real writer recording from corrected excerpt-source instructions
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/pages/home.md review-B F1 and criterion 6: real writer recording from corrected excerpt-source instructions
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/pages/walking-back-after-a-knee-injury.md review-B F1 and criterion 6: real writer recording from corrected excerpt-source instructions
b3f26cf2c test(topic-facts-writing): re-anchor plants and constants on the F1 writer recording; F2 expectation corrections
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review-plants.ts check.fix F1: satellite find strings re-pointed at the F1-repaired writer recording (601d2b39c); brief_miss follows the about body's new How it researches text
Test-Change: .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts check.fix F1: link-order constants match 601d2b39c; F2: unknown-fact throw names id and passage per brief criterion 2
Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts check.fix F2: assembly unknown-fact output names id and passage per brief criterion 2
88768888f fix(topic-facts-writing): name the bound passage in the unknown-fact diagnostic (F2)

f6a0f98d2 test(topic-facts-writing): review re-record after F1 instruction repair, 6/6 plants and edits
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite check.fix F1: review recording replaced on the F1-repaired writer output and re-anchored plants
5847d6ee0 test(topic-facts-writing): unknown-fact regex matches the verbatim passage
Test-Change: .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts check.fix F2: expectation matches the binding's verbatim passage
40f7a033a test(topic-facts-writing): per-file citations for the check.fix review recording captures
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/captures/posttool-toolu_01V813pD66fia7FpKKmtD4PM.json check.fix F1: review recording dispatch capture on the F1-repaired inputs
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/captures/pretool-toolu_01V813pD66fia7FpKKmtD4PM.json check.fix F1: review recording dispatch capture on the F1-repaired inputs
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/captures/subagentstop-a05778e8a458689b3.json check.fix F1: review recording dispatch capture on the F1-repaired inputs
```

## Merge red handoff — 2026-10-23

Attempt `4a9fdf69-33e7-40ce-878d-e3fe51f238b3`, rejected verify run `686301be-cf17-4bae-a42f-c1eb09955e94`. Rebase target/base `ebd5e74a781fbcd527742c82c00906c37f192e26`; tested head `40f7a033aac202c17caa13e3f17de9dbefc11ae7`; tree `b9e1854ce4b63a072b0e0eb61c2451433bdaf74f`. The applied top is unchanged and the worktree is clean. Nothing was pushed or edited in the worktree by B.

The command-owned land run invoked `akrogon verify --attempt 4a9fdf69-33e7-40ce-878d-e3fe51f238b3`. Its receipt records the failing configured command exactly as `bun run framework:verify` (exit 1), under the configured setup/own-modules wrapper. Full log: `implementation/check-verify-1792777656586-2328152.log`, read with akrogon log. The cheap stage passed, but hooks:selftest and test:satellite-network exposed four failures beyond the earlier scoped proofs. This supersedes merge readiness from the review receipt.

### Failures requiring A

- M1: `.claude/hooks/tests/review-copy-edit.test.ts:140` and `:149`, satellite “unchanged copy and a prose-only edit are clean” and “a structural break yields a finding”. Both stop at applyEdit's `text.includes(edit.from)` assertion, expected true, received false. The case copies this leaf's re-recorded writer fixture, but its prose and sentinel edit anchors still quote the old home body. The current home body uses third-person wording and a new sentence around the same sentinel. Update the edit inputs from the real recording while retaining the prose-only success and sentinel-removal refusal outcomes.
- M2: `.claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts:326`, “edited body blocks assemble, refreshed evidence converges, finalize and verify pass”. The same obsolete first-person sentence is absent from the re-recorded review-before home body, so the precondition fails before exercising the edit/rebind flow. Update the input anchor from the real recording and keep all convergence/verify assertions.
- M3: `.claude/workspaces/seo/satellite-network/test/body-binding.test.ts:408`, “assembled pages and evidence drafts are byte-identical to the pre-extraction assembler”. The diff is the new schema-permitted `topic_bindings: []` in evidence from this leaf's assembly change. The test compares against assembler commit c13538d8c, predating this feature, so its exact historical-evidence expectation is outdated for the intentionally added field. A must reconcile that expectation against the brief's topic-binding evidence outcome while retaining the body/link binding parity regression proof.

These failures are caused by the leaf: its writer/review fixture replacements and finalEvidence's new topic_bindings field. They are not unrelated known-red failures. No unchanged-head retry or base comparison is warranted under the cause gate. B makes no test expectation correction at merge. All three items go to A under the explicit merge-skill exception, rather than changing fixtures or weakening assertions here. No new machinery, live action or operator authorization is needed.

Evidence: `check merge-b-red-receipt: 0 implementation/check-merge-b-red-receipt-1792777707017-2565035.log` locates the exact rejected receipt; `check merge-b-failure-source: 0 implementation/check-merge-b-failure-source-1792777722739-2565570.log` traces the affected producers in the leaf diff; `check merge-b-failing-inputs: 0 implementation/check-merge-b-failing-inputs-1792777737308-2566426.log` records the old edit anchors, current real fixture prose and parity comparison. Full failing command output is preserved in the rejected log above.

After correction, A must record the red-before/green-after proof as applicable, then rerun the rejected `bun run framework:verify` command through the required check.fix path, recording command/arguments, base, head and result in implementation/report.md. B's subsequent review must check that evidence before another merge attempt.

## check.review re-check after merge red — 2026-10-23

Verdict: ready. M1, M2 and M3 are closed. Earlier F1/F2 remain closed. No new Fix, reusable Nit or operator action is held by B.

Scope: prior reviewed/rejected head `40f7a033aac202c17caa13e3f17de9dbefc11ae7` to reviewed head `c4e57a6d649fb21aa3631d7deea74a79eec37952`. Base remains `ebd5e74a781fbcd527742c82c00906c37f192e26`. No rebase occurred in this pass, so only the one repair commit was reviewed. Worktree clean, diff whitespace check passes. Evidence: `check recheck2-b-diff: 0 implementation/check-recheck2-b-diff-1792778283381-2809609.log`.

- M1 closed: review-copy-edit uses prose and sentinel edit anchors present in the real replacement home recording. It still proves unchanged/prose-edited copy passes and removing the sentinel produces link_sentinel_changed.
- M2 closed: rework-content-review edits the current third-person sentence. Its precondition and subsequent stale-body, rebind, finalization and verification assertions remain in place.
- M3 closed: page output remains byte-identical to the pre-extraction assembler. Current evidence explicitly requires topic_bindings to be an empty array on these no-facts pages, then compares every remaining parsed field against the historical baseline. This preserves the original semantic evidence/binding regression proof while accounting for the deliberate new field. No other evidence value is excluded.

The source for all changed expectations is the real writer/review recording plus the brief's separate topic-binding evidence collection. The three Test-Change trailers below correctly cite those sources. No product scripts, runner configuration, recordings, model-facing inputs, docs, AREA.md or lessons changed. No documented product behavior changed in this repair. No test is skipped or disabled. Earlier model recordings remain valid, so no fresh paid/live action was made.

### Verification

E1: Rejected merge run `686301be-cf17-4bae-a42f-c1eb09955e94`, base `ebd5e74a7`, head `40f7a033a`, command `bun run framework:verify`, exit 1. Its complete failing output is preserved in `implementation/check-verify-1792777656586-2328152.log`, with the four failing outcomes named in the merge handoff and implementation report.

E2: `check fix2-red: 1 implementation/check-fix2-red-1792777807328-2568461.log` reproduces those four failures on rejected head `40f7a033a`, 15 pass and 4 fail. `check fix2-green: 0 implementation/check-fix2-green-1792777837971-2569553.log` runs the same three affected test files after the correction, 19 pass and 0 fail. Both logs read with akrogon log. This is an expectation correction from recorded real output, not a product-code repair or a runner/proof-command replacement.

E3: `check fix2-verify: 0 implementation/check-fix2-verify-1792778220418-2570310.log` reruns exactly `bun run framework:verify`, with identical arguments and base `ebd5e74a7`, on repaired head `c4e57a6d6`. Both configured internal stages report exit_code=0. hooks:selftest reports 4577 pass/0 fail, and test:satellite-network reports 120 pass/0 fail. The full log was read with akrogon log and its runner/stage results checked in `check recheck2-b-proof-results: 0 implementation/check-recheck2-b-proof-results-1792778297458-2810340.log`. This run follows the latest change to every repaired test and its inputs. The implementation report records rejected and rerun command, base, head and result as required after a red merge ending.

E4: Configured leaf verification is green at `c4e57a6d6`, `verify cheap: 0 implementation/check-cheap-1792778262593-2801385.log` (read back with akrogon log). This re-check's `akrogon verify` reused receipt `54918df7-a848-4f26-b593-234327332c06`, tree `ef11aeefe730917343d78a09595a6526ce4d666a`. No evidence gap or unresolved red remains, and no redundant test run was needed.

### Repair Test-Change trailers

```text
Test-Change: .claude/hooks/tests/review-copy-edit.test.ts check.fix M1: satellite anchors match the re-recorded home body (f6a0f98d2 lineage)
Test-Change: .claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts check.fix M2: needle matches the re-recorded home body
Test-Change: .claude/workspaces/seo/satellite-network/test/body-binding.test.ts check.fix M3: evidence parity accounts for the topic_bindings field added by this leaf
```
