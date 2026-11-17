# Review B: seo-planning-narrow

Date: 2026-11-17. Phase: check.review. Verdict: **fix**.

Base: `5de547004ae11e9d9c14f08fffc2536994e33b2a`.
Reviewed head: `651f59213c6e096d02006c5d80c69b89c7746fa4`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/seo-planning-narrow`.

Initial blind review of the full diff. No peer review was read and no peer was contacted. No product files were edited or commits made.

## Fixes

### F1. The normal planning routes bypass the new planning-check instruction

- Location: `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-planning.md:90` and `SKILL.md:310-325,390-395`.
- Real source: all three website blueprints dispatch SEO planning through `planning-local`, `planning-national` or `planning-ecommerce`. The committed stage-7 handoffs use those routes. Their route arrays select only the two planning leaves. SKILL.md requires those selected targets in order and explicitly forbids falling back to the whole-skill procedure.
- Trace: the actual `buildContext` function, given each committed handoff and its recorded route as the supported route override, injects the two leaves and no planning-check command. The check-and-repair instruction exists only at P5 of the whole-skill procedure. Neither the selected leaves nor Final Verification requires it.
- Consequence today: a normal blueprint dispatch can finish after writing the files without checking missing H1s or invalid schema sources. The successful recordings do not close this wiring gap. The capture driver separately runs the check, and several recorded agents read or run extra material voluntarily.
- Contract hit: plan D7 requires the skill to run the check and repair until it exits 0. Brief criteria 2 and 5 require refusal of missing references and H1s. This is a missing production step, not a claim that the checker itself fails those CLI cases.
- Repair: put the check-and-repair requirement on the planning execution path reached by all three scoped routes, while keeping route ordering and avoiding duplicate procedures. Verify the real context/dispatch boundary. Do not add a test that pins prose wording.
- Evidence: `check review-b-recorded-route-context: 0 implementation/check-review-b-recorded-route-context-1794931175906-781237.log` (read back with `akrogon log`). Each case prints its real two subroutines and `planning check command present=false`.

### F2. Buffalo's recorded business type cannot satisfy the existing schema consumer

- Location: `.claude/hooks/tests/fixtures/ia-spine/seo-planning/buffalo/output/schema-recommendations.md`, machine plan `templates.HOME.graph[0].@type` and `routes./.tokens.business-schema-type`.
- Real source: the new committed Buffalo planning recording. Its HOME graph declares `@type: "[Business_Schema_Type]"`, while its route already supplies the known value `business-schema-type: HomeAndConstructionBusiness`.
- Trace: the shared plan reader derives `required_entities` literally from graph `@type` (`schema-plan/index.js:95-100`). The real injector substitutes the route's token, so the builder's verbatim graph contains `HomeAndConstructionBusiness`. `verify-schema-conformance.js:178-182` compares the resulting type with the literal required entity `[Business_Schema_Type]`.
- Consequence today: faithfully emitting the planned, injected homepage graph fails the existing post-build schema gate with `SCHEMA_MISSING_ENTITY:/:[Business_Schema_Type]`. Leaving the token unresolved would instead fail residual-token validation. The recording therefore has no conforming implementation for this type.
- Contract hit: the design's S6 downstream-reader requirement and the existing schema-plan/injector/conformance contract. This is a function failure of the recorded output, not a different preference about schema choice. The handoff supplies the specific business type, and the same leaf's producer-local recording already emits literal `Plumber` for this consumer.
- Repair routing: this is a recorded model-output correction, so hand it to A under the recorded-choice exception. Correct the producer instructions and re-record the affected output under the existing grant, then prove the resolved type satisfies the existing consumer. Do not write a test for the model's choice of type.
- Evidence: `check review-b-buffalo-schema-run: 0 implementation/check-review-b-buffalo-schema-run-1794931132107-780708.log` (read back). The diagnostic uses the committed recording unchanged, invokes the real injector with an empty facts entry per recorded route, writes each returned graph verbatim into temporary HTML, and invokes the real conformance CLI with temporary matching build records. It adds no schema fault. The injector exits 0, HOME resolves to `HomeAndConstructionBusiness`, and the gate exits 1 with the missing-entity line above. Other unresolved business tokens remain as recorded, so this proof claims only the type mismatch, not a complete Buffalo build. Temporary files were removed in `finally`.

## Verification and scope

The reviewed tree is `3c93c12ef5e856b9580736c8cc9f8c15bffcce5b`, identical to proof head `28831087106e79a91939cc8ad68da2fa2af1b20f`. The final two commits only add trailers. The worktree was clean at review start and end.

Read the brief, full design, plan and implementation notes, implementation report, skill references, reference index, affected area entry points, changed behavior docs, parser, checker, consumer code, capture drivers and test changes. Read the six producer outputs for MC1/MC2, including their machine graphs and sources. No additional model-choice finding is held. No AREA.md or lesson file changes occur in this diff, so no changed-area path inventory or lesson-retirement check applies.

The existing recorded proofs remain valid for the current tree. No planned test was skipped, disabled or filtered out by the implementation. The full IA suite is a superset of the planned `-t seo-c` proof, and criterion 6 explicitly requires the full suite. No planned proof-command correction was recorded or needed. Final runs follow the last changes to their tests, inputs, helpers and recordings.

| Outcome | Kept evidence read back | Result |
|---|---|---|
| Criteria 1, 2, 4, 5, 6, CLI behavior | `check final-ia-spine-full: 0 implementation/check-final-ia-spine-full-1794930713547-752811.log` | 118 pass, including all stage-7 cases |
| Criterion 3a, schema-spine consumers | `check final-schema-spine-final: 0 implementation/check-final-schema-spine-final-1794930715163-758578.log` | 33 pass |
| Criterion 3, parser | `check final-meta-coverage: 0 implementation/check-final-meta-coverage-1794930715475-759021.log` | 9 pass |
| Criterion 3, H1 correspondence | `check final-meta-cases: 0 implementation/check-final-meta-cases-1794930715984-759144.log` | spec cases pass |
| Discovery consumer | `check final-meta-runner: 0 implementation/check-final-meta-runner-1794930716142-759275.log` | 1 pass |
| Keyword consumers | `check final-keyword: 0 implementation/check-final-keyword-1794930716388-759352.log` | 24 pass |
| Handoff contracts | `check final-handoff: 0 implementation/check-final-handoff-1794930718221-759512.log` | 298 pass |
| Configured check, verify receipt head | `check cheap: 0 implementation/check-cheap-1794930753222-760168.log` | completed green |

The green tests exercise the checker and schema-spine's four-page local consumer. They do not catch F1's production-route omission or F2's Buffalo type mismatch.

Read the red parser and H1-correspondence proof logs named by plan R3/R4 and the deliberate-break T1-T6 logs in the implementation report. Each break makes the corresponding refusal case fail, and `check break-control: 0 implementation/check-break-control-1794929636744-716310.log` passes all three cases. The two later stage-7 fixture corrections preserve the foreign-stem assertion and permit both faults on the single-route e-commerce case. They do not weaken a named outcome.

Review diagnostics: the first Buffalo probe used stdin, which run-check does not forward, and produced an empty completed log. It is not evidence. The first context probe failed because blueprint consumer state is absent in this worktree (`effective phases unavailable: non-blueprint-mode`). The successful replacement passes the handoff's actual recorded route explicitly, using the supported override. These diagnostic problems do not replace or invalidate any planned proof. No covered operation or paid session ran during review.

## Grant and count audit

Read readiness grants[0] and the report's pre-launch count lines. The seven capture launches in timings match seven completed capture logs and seven committed sessions: Buffalo, national, e-commerce, schema producer-local, producer-national, producer-ecommerce and worker. All target named fixtures, have completed exit-0 records, and stay within the 14-case bound. No unexplained extra launch or overrun was found. Reported IA capture spend is $6.11. The schema driver does not record cost, which the report discloses rather than assigning a value.

Evidence: `check review-b-count-audit: 0 implementation/check-review-b-count-audit-1794931259924-786518.log`. Before that audit completed, all 63 completed check log files matched all 63 completed timing entries, with no earlier unfinished check.

## Operator actions

None.

## Nits

None held.

## Test-Change trailer judgments

The appendix below lists every `Test-Change:` trailer in `5de547004ae11e9d9c14f08fffc2536994e33b2a..651f59213c6e096d02006c5d80c69b89c7746fa4`. The changed-path rule was read from the installed akrogon repository's `src/test-files.ts`.

All 130 changed paths matched by that rule have exact-path trailer citations, including deletions and paths hidden by rename presentation. Evidence read back: `check review-b-trailer-paths: 0 implementation/check-review-b-trailer-paths-1794931420836-790161.log`. The appendix contains 135 trailers across 14 commits.

Each listed trailer is accepted against its named source as follows:

- TC1: `7f5a06dab0` adds criterion tests and stage 7. The manifest changes follow brief inputs and criterion 4. The removed keyword-copy cases contradict the new reader contract, and the description assertion also violates L1. The four synthetic parser cases retain their original behavior assertions using stable hand input instead of recorded model prose. Criteria 3/3a and the new recorded text justify this source change.
- TC2: `ceb8393152` follows D5's read-query ownership. Its fixed key assertion checks the advertised input source. It does not test freely written model prose.
- TC3: `a6f26e9fa1` adds the D11/D12 inputs and drivers, D13 documentation and regenerated IN4 coverage. Its folder-level citation is completed by exact paths in `2883108710`.
- TC4: `e9407e9926`, `6f1db41a56`, `d60fa60fef`, `a7a0150fe7`, `7c36561c36`, `2105d6267c` and `966e3a22ee` replace/add recordings under D11/D12 and criterion 3a. Each trailer's capture source matches its session/log and input family. F2 is a defect in one accepted-source recording, not an unsupported expectation change.
- TC5: `a0e697e7fa` is supported by the real national stem lists, where home contains every solution section. `5d20c3b71e` is supported by the actual one-route e-commerce page plan. Both preserve the same faults rather than accepting bad product behavior.
- TC6: `2883108710` lists exact added-input and replaced-capture paths for TC3/TC4. `651f59213c` cites D10 for the cases-script H1 comparison. Both are trailer-only and change no tested tree.


### 7f5a06dab0 (TC1, accepted)

```text
Test-Change: .claude/hooks/tests/ia-spine.test.ts added stage 7 SEO planning cases [seo-c1] [seo-c2] [seo-c4] [seo-c6]; no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/ia-spine/stages.json added stage 7 SEO planning entry; no existing entry changed
Test-Change: .claude/hooks/tests/schema-spine.test.ts added the stages 1-3 case that producer recordings carry page_plan_path, wireframes_path and business_data_path and pass check-seo-plan.ts; no existing expectation changed
Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts planning entries require page_plan_path, wireframes_path, business_data_path instead of ia_path and the content-cluster-mapping row is removed; source brief What ("planning reads the page plan and ... the wireframes") and done-criterion 4 ("no live file names it")
Test-Change: .claude/hooks/tests/keyword-intent.test.ts removed the two skipped producer-ecommerce cases (Target Keyword equals the IA keyword; descriptions name their own keyword); source brief What (planning no longer reads the IA) and design L1 (no test matches model-written text); the fixture-only criterion 2 case stays
Test-Change: .claude/skills/test-verify/test/meta-content-coverage.test.ts added the H1 parse and missing-column refusal case and the H1 column in the metaMapping helper; the four synthetic parser cases now build hand input instead of patching producer-local recorded text, because criterion 3a re-records it (same parser behavior asserted, keyword expectations follow the helper)
```

### ceb8393152 (TC2, accepted)

```text
Test-Change: .claude/hooks/tests/keyword-intent.test.ts brief What and plan D5: Target Keyword comes from page_brief.evidence.read.query, not the IA; the ia_keyword and IA targeted-route assertions are replaced by one read-query assertion, the old-format assertions are unchanged
```

### a6f26e9fa1 (TC3, accepted)

```text
Test-Change: .claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts plan D11: new stage 7 driver records one seo-planning run per case and runs check-seo-plan.ts as a recorded step
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/ plan D12 IN5 IN6: committed page plans, wireframes and business folders for the local, national and ecommerce producers
Test-Change: .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts plan D12: producers read the page plan and wireframes instead of the IA
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/README.md plan D13: producers are built over the family plan inputs, which join the re-record trigger
Test-Change: .claude/hooks/tests/fixtures/ia-spine/README.md plan D13: new stage 7 SEO planning section
Test-Change: .claude/hooks/tests/context-loading-coverage.md plan IN4: regenerated, the planning/content-cluster-mapping entry is gone
```

### e9407e9926 (TC4, accepted)

```text
Test-Change: .claude/hooks/tests/fixtures/ia-spine/seo-planning/buffalo/handoff.json plan D11: real capture run c342a7cf, check seo-rec-buffalo exit 0, SEO_PLAN_OK pages=42
Test-Change: .claude/hooks/tests/fixtures/ia-spine/seo-planning/buffalo/meta.json plan D11: real capture run c342a7cf, check seo-rec-buffalo exit 0, SEO_PLAN_OK pages=42
Test-Change: .claude/hooks/tests/fixtures/ia-spine/seo-planning/buffalo/output/log.md plan D11: real capture run c342a7cf, check seo-rec-buffalo exit 0, SEO_PLAN_OK pages=42
Test-Change: .claude/hooks/tests/fixtures/ia-spine/seo-planning/buffalo/output/meta-mapping.md plan D11: real capture run c342a7cf, check seo-rec-buffalo exit 0, SEO_PLAN_OK pages=42
Test-Change: .claude/hooks/tests/fixtures/ia-spine/seo-planning/buffalo/output/schema-recommendations.md plan D11: real capture run c342a7cf, check seo-rec-buffalo exit 0, SEO_PLAN_OK pages=42
Test-Change: .claude/hooks/tests/fixtures/ia-spine/seo-planning/buffalo/session.json plan D11: real capture run c342a7cf, check seo-rec-buffalo exit 0, SEO_PLAN_OK pages=42
Test-Change: .claude/hooks/tests/fixtures/ia-spine/seo-planning/buffalo/transcript-child.jsonl plan D11: real capture run c342a7cf, check seo-rec-buffalo exit 0, SEO_PLAN_OK pages=42
```

### a0e697e7fa (TC5, accepted)

```text
Test-Change: .claude/hooks/tests/ia-spine.test.ts real output: national wireframes (home stem holds all solution sections) refute the first-route assumption in [seo-c2]; seoForeignSection now returns the first plan route with a foreign section, and the combined case uses another route; no other expectation changed
```

### 6f1db41a56 (TC4, accepted)

```text
Test-Change: .claude/hooks/tests/fixtures/ia-spine/seo-planning/national/handoff.json plan D11: real capture run, check seo-rec-national exit 0, SEO_PLAN_OK pages=2
Test-Change: .claude/hooks/tests/fixtures/ia-spine/seo-planning/national/meta.json plan D11: real capture run, check seo-rec-national exit 0, SEO_PLAN_OK pages=2
Test-Change: .claude/hooks/tests/fixtures/ia-spine/seo-planning/national/output/log.md plan D11: real capture run, check seo-rec-national exit 0, SEO_PLAN_OK pages=2
Test-Change: .claude/hooks/tests/fixtures/ia-spine/seo-planning/national/output/meta-mapping.md plan D11: real capture run, check seo-rec-national exit 0, SEO_PLAN_OK pages=2
Test-Change: .claude/hooks/tests/fixtures/ia-spine/seo-planning/national/output/schema-recommendations.md plan D11: real capture run, check seo-rec-national exit 0, SEO_PLAN_OK pages=2
Test-Change: .claude/hooks/tests/fixtures/ia-spine/seo-planning/national/session.json plan D11: real capture run, check seo-rec-national exit 0, SEO_PLAN_OK pages=2
Test-Change: .claude/hooks/tests/fixtures/ia-spine/seo-planning/national/transcript-child.jsonl plan D11: real capture run, check seo-rec-national exit 0, SEO_PLAN_OK pages=2
```

### 5d20c3b71e (TC5, accepted)

```text
Test-Change: .claude/hooks/tests/ia-spine.test.ts real output: the e-commerce recording has one plan route, so the combined [seo-c2] case falls back to the last route as before a0e697e7fa; no other expectation changed
```

### d60fa60fef (TC4, accepted)

```text
Test-Change: .claude/hooks/tests/fixtures/ia-spine/seo-planning/ecommerce/handoff.json plan D11: real capture run, check seo-rec-ecommerce exit 0, SEO_PLAN_OK pages=1
Test-Change: .claude/hooks/tests/fixtures/ia-spine/seo-planning/ecommerce/meta.json plan D11: real capture run, check seo-rec-ecommerce exit 0, SEO_PLAN_OK pages=1
Test-Change: .claude/hooks/tests/fixtures/ia-spine/seo-planning/ecommerce/output/log.md plan D11: real capture run, check seo-rec-ecommerce exit 0, SEO_PLAN_OK pages=1
Test-Change: .claude/hooks/tests/fixtures/ia-spine/seo-planning/ecommerce/output/meta-mapping.md plan D11: real capture run, check seo-rec-ecommerce exit 0, SEO_PLAN_OK pages=1
Test-Change: .claude/hooks/tests/fixtures/ia-spine/seo-planning/ecommerce/output/schema-recommendations.md plan D11: real capture run, check seo-rec-ecommerce exit 0, SEO_PLAN_OK pages=1
Test-Change: .claude/hooks/tests/fixtures/ia-spine/seo-planning/ecommerce/session.json plan D11: real capture run, check seo-rec-ecommerce exit 0, SEO_PLAN_OK pages=1
Test-Change: .claude/hooks/tests/fixtures/ia-spine/seo-planning/ecommerce/transcript-child.jsonl plan D11: real capture run, check seo-rec-ecommerce exit 0, SEO_PLAN_OK pages=1
```

### a7a0150fe7 (TC4, accepted)

```text
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/captures/posttool-toolu_016R9Q4oqD6VyuntTUkp7D9T.json plan D12 and criterion 3a: real capture session 666db83f, check schema-rec-producer-local exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/captures/posttool-toolu_01G6pM5isDKDjjbJgfuwkQAd.json plan D12 and criterion 3a: real capture session 666db83f, check schema-rec-producer-local exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/captures/pretool-toolu_016R9Q4oqD6VyuntTUkp7D9T.json plan D12 and criterion 3a: real capture session 666db83f, check schema-rec-producer-local exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/captures/subagentstop-a94a7b1e56703c327.json plan D12 and criterion 3a: real capture session 666db83f, check schema-rec-producer-local exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/captures/subagentstop-ad1480d6991849077.json plan D12 and criterion 3a: real capture session 666db83f, check schema-rec-producer-local exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/handoff.json plan D12 and criterion 3a: real capture session 666db83f, check schema-rec-producer-local exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/meta.json plan D12 and criterion 3a: real capture session 666db83f, check schema-rec-producer-local exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/output/log.md plan D12 and criterion 3a: real capture session 666db83f, check schema-rec-producer-local exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/output/meta-mapping.md plan D12 and criterion 3a: real capture session 666db83f, check schema-rec-producer-local exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/output/schema-recommendations.md plan D12 and criterion 3a: real capture session 666db83f, check schema-rec-producer-local exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/session.json plan D12 and criterion 3a: real capture session 666db83f, check schema-rec-producer-local exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/transcript-child.jsonl plan D12 and criterion 3a: real capture session 666db83f, check schema-rec-producer-local exit 0, SEO_PLAN_OK pages=4
```

### 7c36561c36 (TC4, accepted)

```text
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/captures/posttool-toolu_014jqWpxvxmroUzfFzHLPWc5.json plan D12 and criterion 3a: real capture session 95a1f3d9, check schema-rec-producer-national exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/captures/posttool-toolu_01TdSHYrnZLMb4zCUBbXP17e.json plan D12 and criterion 3a: real capture session 95a1f3d9, check schema-rec-producer-national exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/captures/pretool-toolu_014jqWpxvxmroUzfFzHLPWc5.json plan D12 and criterion 3a: real capture session 95a1f3d9, check schema-rec-producer-national exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/captures/subagentstop-a84da40f35ce98b8d.json plan D12 and criterion 3a: real capture session 95a1f3d9, check schema-rec-producer-national exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/captures/subagentstop-ad6a56a9e7f4da9c3.json plan D12 and criterion 3a: real capture session 95a1f3d9, check schema-rec-producer-national exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/handoff.json plan D12 and criterion 3a: real capture session 95a1f3d9, check schema-rec-producer-national exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/meta.json plan D12 and criterion 3a: real capture session 95a1f3d9, check schema-rec-producer-national exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/output/content-cluster-map.md plan D12 and criterion 3a: real capture session 95a1f3d9, check schema-rec-producer-national exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/output/log.md plan D12 and criterion 3a: real capture session 95a1f3d9, check schema-rec-producer-national exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/output/meta-mapping.md plan D12 and criterion 3a: real capture session 95a1f3d9, check schema-rec-producer-national exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/output/schema-recommendations.md plan D12 and criterion 3a: real capture session 95a1f3d9, check schema-rec-producer-national exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/session.json plan D12 and criterion 3a: real capture session 95a1f3d9, check schema-rec-producer-national exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/transcript-child.jsonl plan D12 and criterion 3a: real capture session 95a1f3d9, check schema-rec-producer-national exit 0, SEO_PLAN_OK pages=4
```

### 2105d6267c (TC4, accepted)

```text
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/captures/posttool-toolu_01H11jLjuBraMYV5iqHxdf6E.json plan D12 and criterion 3a: real capture session 9abebbb8, check schema-rec-producer-ecommerce exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/captures/posttool-toolu_01YPRn3sN4MPvy9nS1Mnvck2.json plan D12 and criterion 3a: real capture session 9abebbb8, check schema-rec-producer-ecommerce exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/captures/pretool-toolu_01H11jLjuBraMYV5iqHxdf6E.json plan D12 and criterion 3a: real capture session 9abebbb8, check schema-rec-producer-ecommerce exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/captures/subagentstop-ab4da373a515a029d.json plan D12 and criterion 3a: real capture session 9abebbb8, check schema-rec-producer-ecommerce exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/captures/subagentstop-ad4b7c98948d36d2f.json plan D12 and criterion 3a: real capture session 9abebbb8, check schema-rec-producer-ecommerce exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/handoff.json plan D12 and criterion 3a: real capture session 9abebbb8, check schema-rec-producer-ecommerce exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/meta.json plan D12 and criterion 3a: real capture session 9abebbb8, check schema-rec-producer-ecommerce exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/output/log.md plan D12 and criterion 3a: real capture session 9abebbb8, check schema-rec-producer-ecommerce exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/output/meta-mapping.md plan D12 and criterion 3a: real capture session 9abebbb8, check schema-rec-producer-ecommerce exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/output/schema-recommendations.md plan D12 and criterion 3a: real capture session 9abebbb8, check schema-rec-producer-ecommerce exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/session.json plan D12 and criterion 3a: real capture session 9abebbb8, check schema-rec-producer-ecommerce exit 0, SEO_PLAN_OK pages=4
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/transcript-child.jsonl plan D12 and criterion 3a: real capture session 9abebbb8, check schema-rec-producer-ecommerce exit 0, SEO_PLAN_OK pages=4
```

### 966e3a22ee (TC4, accepted)

```text
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/posttool-toolu_01D6uNNbNbDrfhiLEY4EQbjr.json plan D12 and criterion 3a: real capture session 086c212a on the re-recorded producer-local plan, check schema-rec-worker exit 0, schema-spine replay 33 pass
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/pretool-toolu_01D6uNNbNbDrfhiLEY4EQbjr.json plan D12 and criterion 3a: real capture session 086c212a on the re-recorded producer-local plan, check schema-rec-worker exit 0, schema-spine replay 33 pass
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/subagentstop-a2b5baa504e5a3d60.json plan D12 and criterion 3a: real capture session 086c212a on the re-recorded producer-local plan, check schema-rec-worker exit 0, schema-spine replay 33 pass
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/handoff.json plan D12 and criterion 3a: real capture session 086c212a on the re-recorded producer-local plan, check schema-rec-worker exit 0, schema-spine replay 33 pass
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/schema-recommendations.md plan D12 and criterion 3a: real capture session 086c212a on the re-recorded producer-local plan, check schema-rec-worker exit 0, schema-spine replay 33 pass
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/meta.json plan D12 and criterion 3a: real capture session 086c212a on the re-recorded producer-local plan, check schema-rec-worker exit 0, schema-spine replay 33 pass
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/astro.config.mjs plan D12 and criterion 3a: real capture session 086c212a on the re-recorded producer-local plan, check schema-rec-worker exit 0, schema-spine replay 33 pass
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/pages/contact.astro plan D12 and criterion 3a: real capture session 086c212a on the re-recorded producer-local plan, check schema-rec-worker exit 0, schema-spine replay 33 pass
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/pages/index.astro plan D12 and criterion 3a: real capture session 086c212a on the re-recorded producer-local plan, check schema-rec-worker exit 0, schema-spine replay 33 pass
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/pages/services/drain-cleaning.astro plan D12 and criterion 3a: real capture session 086c212a on the re-recorded producer-local plan, check schema-rec-worker exit 0, schema-spine replay 33 pass
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/pages/thank-you.astro plan D12 and criterion 3a: real capture session 086c212a on the re-recorded producer-local plan, check schema-rec-worker exit 0, schema-spine replay 33 pass
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/session.json plan D12 and criterion 3a: real capture session 086c212a on the re-recorded producer-local plan, check schema-rec-worker exit 0, schema-spine replay 33 pass
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/transcript-child.jsonl plan D12 and criterion 3a: real capture session 086c212a on the re-recorded producer-local plan, check schema-rec-worker exit 0, schema-spine replay 33 pass
```

### 2883108710 (TC6, accepted)

```text
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/ecommerce/business/business/info.md plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/ecommerce/page-plan.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/ecommerce/wireframes/_section-source-map/collection.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/ecommerce/wireframes/_section-source-map/functional.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/ecommerce/wireframes/_section-source-map/home.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/ecommerce/wireframes/_section-source-map/product.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/ecommerce/wireframes/wireframes/briefs/collection.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/ecommerce/wireframes/wireframes/briefs/functional.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/ecommerce/wireframes/wireframes/briefs/home.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/ecommerce/wireframes/wireframes/briefs/product.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/ecommerce/wireframes/wireframes/collection.md plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/ecommerce/wireframes/wireframes/functional.md plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/ecommerce/wireframes/wireframes/home.md plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/ecommerce/wireframes/wireframes/product.md plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/local/business/business/info.md plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/local/page-plan.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/local/wireframes/_section-source-map/home.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/local/wireframes/_section-source-map/secondary-contact.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/local/wireframes/_section-source-map/secondary.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/local/wireframes/_section-source-map/service.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/local/wireframes/wireframes/briefs/home.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/local/wireframes/wireframes/briefs/secondary-contact.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/local/wireframes/wireframes/briefs/secondary.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/local/wireframes/wireframes/briefs/service.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/local/wireframes/wireframes/home.md plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/local/wireframes/wireframes/secondary-contact.md plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/local/wireframes/wireframes/secondary.md plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/local/wireframes/wireframes/service.md plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/national/business/business/info.md plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/national/page-plan.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/national/wireframes/_section-source-map/home.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/national/wireframes/_section-source-map/secondary-contact.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/national/wireframes/_section-source-map/secondary.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/national/wireframes/_section-source-map/solution.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/national/wireframes/wireframes/briefs/home.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/national/wireframes/wireframes/briefs/secondary-contact.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/national/wireframes/wireframes/briefs/secondary.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/national/wireframes/wireframes/briefs/solution.yaml plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/national/wireframes/wireframes/home.md plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/national/wireframes/wireframes/secondary-contact.md plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/national/wireframes/wireframes/secondary.md plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/plan/national/wireframes/wireframes/solution.md plan D12 IN5 IN6: committed page plan, wireframe or business input for the schema-spine producers (added in a6f26e9fa1)
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/captures/pretool-toolu_01YPRn3sN4MPvy9nS1Mnvck2.json plan D12 and criterion 3a: hook capture of the old recording, replaced by the re-recorded session
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/captures/pretool-toolu_01G6pM5isDKDjjbJgfuwkQAd.json plan D12 and criterion 3a: hook capture of the old recording, replaced by the re-recorded session
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/captures/pretool-toolu_01TdSHYrnZLMb4zCUBbXP17e.json plan D12 and criterion 3a: hook capture of the old recording, replaced by the re-recorded session
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/posttool-toolu_018LGfyoABKBT6LM2aErxVyD.json plan D12 and criterion 3a: hook capture of the old recording, replaced by the re-recorded session
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/pretool-toolu_018LGfyoABKBT6LM2aErxVyD.json plan D12 and criterion 3a: hook capture of the old recording, replaced by the re-recorded session
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/subagentstop-a6aa9bf4bf9e81352.json plan D12 and criterion 3a: hook capture of the old recording, replaced by the re-recorded session
```

### 651f59213c (TC6, accepted)

```text
Test-Change: .claude/skills/test-verify/scripts/test-meta-content-coverage-cases.ts plan D10 and brief-1: cc6263ad48 adds the META_PLAN_MISMATCH:<route>:h1 comparison and the h1 field to MetaMappingRecord; no case or expectation changed, and the planning commit 7f5a06dab0 owns the plan h1 cases
```

## check.repair — 2026-11-17

Start head: `651f59213c6e096d02006c5d80c69b89c7746fa4`.
Repaired head: `72eb4b8c5e1e1184a23210bf1362036b37e60db3`.
Read both initial reviews. A has no Fix or operator action. B's F1 and F2 are the only blocking findings.

### F1 instruction repair

Commit `72eb4b8c5e1e1184a23210bf1362036b37e60db3` moves the existing planning-check command and exit handling into SKILL.md Final Verification. Its condition is `handoff.inputs.scope=planning`, and it applies after either the selected route targets or the whole-skill procedure. P5 now points to that shared check instead of keeping a second copy. The scoped target arrays and their order are unchanged. Plan D7 already requires this step, so no missing-step plan note or design edit was needed.

This is a docs/command Fix. No new test of prose wording was added. Before evidence shows Final Verification only checking the log, with the planning command confined to P5. After evidence shows the command required before DONE for both dispatch paths, with P5 referring to it:

- `check repair-b-f1-before: 0 implementation/check-repair-b-f1-before-1794931620875-796827.log`
- `check repair-b-f1-after: 0 implementation/check-repair-b-f1-after-1794931646251-797920.log`

Both logs were read back through `akrogon log`. This closes the instruction-location defect. Fresh model-stage evidence is still required as listed under Handed to A below, so this pass does not claim final recording freshness or merge readiness.

### Verification on the committed repair head

The existing planned mechanical proofs, written before B's repair, pass on `72eb4b8c5`. Their commands and cases were not changed:

| Command | Kept result | Outcome |
|---|---|---|
| `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` | `check repair-b-ia-spine: 0 implementation/check-repair-b-ia-spine-1794931674697-798250.log` | 118 pass |
| `bun test --isolate ./.claude/hooks/tests/schema-spine.test.ts` | `check repair-b-schema-spine: 0 implementation/check-repair-b-schema-spine-1794931662473-798251.log` | 33 pass |
| `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` | `check repair-b-handoff: 0 implementation/check-repair-b-handoff-1794931662737-798253.log` | 298 pass |
| `bun run skills:scan --json` | `check repair-b-skill-scan: 0 implementation/check-repair-b-skill-scan-1794931661144-798252.log` | no violations, shape findings or scanner errors |

Every cited log was read back. These replays prove the current checker, inputs and consumers against the existing recordings. They do not prove a new model run followed the moved instruction. Criterion 3's parser and H1-correspondence inputs did not change, so their earlier green proof is retained. The worktree is clean, and the repair changes only the two instruction files. No test or fixture was edited, no new test was written, and no full configured check set or merge check was run for this check.fix handoff.

### Handed to A

- F2: recorded model-choice/output exception. Change the local producer's instructions so its known business type produces a graph the existing schema reader and conformance checker can consume, then re-record Buffalo through `capture-seo-planning.ts --case buffalo` under the existing grant. The named harm remains `SCHEMA_MISSING_ENTITY:/:[Business_Schema_Type]` after real injection. Do not hand-patch the recording or write a test prescribing the model's type choice.
- F1 recording refresh, criteria 1, 3a, 5 and 6: missing-capture exception using existing helpers. The moved planning instruction changes model-facing input. After A's final F2 instruction change, refresh the three IA SEO recordings through `capture-seo-planning.ts --case <buffalo|national|ecommerce>` and the schema-spine recordings through `capture.ts --stage <producer-local|producer-national|producer-ecommerce|worker>` in the plan's order, then rerun their planned replay commands and consumers. Capture each case only after the final instructions are committed, so the F1 freshness repair and F2 correction share the needed runs. The existing runner and fixtures are present. No new proof machinery or widened live action is needed.

No paid or live launch occurred in this repair pass. Established prior use remains 7 of the 14-case grant, leaving seven cases for the planned refresh. A must write its own pre-launch count lines and compare each launch with readiness grants[0]. No operator action is open. Next phase requested: `check.fix`, slot A.
