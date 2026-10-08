# Slot B review: schema-machine-plan

Date: 2026-10-08
Base: `a1805af10e1013460b5c0891f6a5ec7373049cc8`
Reviewed head: `5044afbbd32939610ff28eba4d58751e822ba233`
Verdict: **fix**

Initial blind review. No peer review read. Debate is disabled, so positions-B.md and rebuttal-B.md are absent as expected. Read plan, design, brief, implementation report, reference index and affected live contracts before inspecting implementation. No code edited or commits created.

## Fixes

### F1: The worker's required emission contract cannot consume the injected graph

Locations: `.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md:30`, `_shared/scripts/inject-schema-facts.ts:110`, `_shared/libraries/schema-plan/index.js:58` and the producer machine-plan specifications.

Real source: the committed real planning-local output, its real injector output, and the recorded worker handoff for HOME. The plan template and injected `graph` contain only `@type`, `ids`, `required_entities`, `required_properties`, and `required_relationships`. They contain no JSON-LD entity bodies or property values. The reader also reconstructs templates from those five fields, discarding any additional graph content.

The live worker instruction says the emitted `@graph` **is** `schema_facts.graph`, and explicitly forbids composing a graph. Following that instruction produces requirement metadata rather than the planned entities. The real recorded worker instead constructs separate Plumber and WebPage entities with property values in `worker/output/site/src/pages/index.astro`. Its success depends on violating that instruction and interpreting the descriptors.

Proof: emit the actual recorded HOME `schema_facts.graph` into the already-built fixture page as instructed, preserving the real plan and published root. The live Node verifier exits 1 with `SCHEMA_PLANNED_CONTENT_MISSING:/:Plumber.name`, the other required properties, both `SCHEMA_MISSING_ID` findings, and the missing mainEntity relationship. This is a trace from a real producer artifact through the actual required worker action, not an invented plan.

Consequence today: a compliant assembly worker cannot emit valid planned schema. Template property values and structure are not carried through the sole authority. This breaks the design's template-graph/shared-rule contract and done-criteria 1 and 5.

Required repair: make the authoritative plan, reader, injected facts and worker emission instruction agree on actual renderable template graphs. Keep requirement descriptors separate from emitted entities. If prompts or fact shape change, re-record affected model stages as the design requires. Add a functional check that the emitted graph follows the injected authoritative template rather than merely satisfying a property-name checklist.

### F2: Creation dispatch accepts a planned unit whose injected facts were removed

Locations: `.claude/skills/_shared/scripts/batch-lane.ts:249` (`create`), `batch-size-fit.ts:81` (`createBatchItems`), `.claude/hooks/tests/schema-spine.test.ts:373`.

Blocking criterion: done-criterion 2 explicitly requires removing one unit's injected schema fact from its handoff to turn the spine red and name the missing fact. Criterion 5 requires a named input failure before dispatch when a planned binding has no facts.

Proof: after the focused spine ran successfully, remove only `schema_facts` from `drain-cleaning` in its generated creation manifest. Run:

```bash
bun .claude/skills/_shared/scripts/batch-lane.ts create \
  /.temp/schema-spine-test/lane/manifest.yaml \
  /.temp/schema-spine-test/lane/_batch-assignments.yaml \
  /.temp/schema-spine-test/missing-create-handoffs spine-missing 1 \
  /.temp/schema-spine-test/lane/objective.md \
  /.spec/development/logs/dev-assemble-batch \
  development-page-assembly dev-assemble-batch
```

Observed exit 0. It publishes `spine-missing-r1-b1.json 4`. Read-back of emitted items: home=true, contact=true, drain-cleaning=false, thank-you=true for presence of `schema_facts`. No `SCHEMA_FACTS_MISSING` is emitted.

The existing creation test covers only a complete manifest. Its missing-input test deletes a `facts.json.routes` entry before injection, not an injected fact at dispatch. The repair missing-facts test exercises only repair. None catches this criterion's creation failure.

Consequence today: a missing expected creation binding silently reaches the worker. Required repair: preserve enough expected-binding information at the real dispatch boundary to refuse this state, and add the exact criterion-2 negative through creation dispatch. Do not require schema facts for unplanned pages.

### F3: Finalize's built-output stage is skipped on the live route and replaced by a test stand-in

Locations: `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md:258`, `.claude/skills/dev-build-astro/SKILL.md:296`, `.claude/hooks/tests/schema-spine.test.ts:438`.

Real source: the live `page-assembly-finalize` route orders `finalize/page-assembly-finalize`, then `phases/build-verify`, then `phases/post-build-gate`. `build-verify` is the owner that builds and outputs the published `dist_root`. On a first assembly run, Step 9 is reached before this build. Its new instruction says to skip when either input is absent, including the bound-plan case with no built root. If an old root is supplied, the check runs before the finalized source is rebuilt.

Consequence today: Step 9 does not verify the completed build of the finalized pages on the normal route. The later post-build gate still calls the verifier, so this is not a claim that all final verification is absent. It does mean the required finalize stage and its missing-root contract are not implemented as planned. Plan D8 requires a blocking check when the plan is bound. The consumed dist-root design requires a named missing-root failure, not skipping.

Blocking proof gap: criterion 1 requires real finalize in the spine with no stand-in. The test's `verify()` is an independently constructed direct CLI call after its own build. It never executes the finalize stage or its conditional input logic. Its companion test reads the Markdown and checks literal substrings. Both stay green with the live skip/order defect. The substring test is also a prose check prohibited by the review rules.

Required repair: wire schema verification to the completed published build in the actual finalize route, keep missing bound inputs fail-closed, and test that live stage/ordering instead of restating its command or checking Markdown wording. Preserve finalize's prohibition on writing graphs.

## Verification and scope

- Focused rerun for the dispatch/finalize/graph concerns: `bun test ./.claude/hooks/tests/schema-spine.test.ts ./.claude/hooks/tests/inject-schema-facts.test.ts ./.claude/skills/_shared/libraries/schema-plan/schema-plan.test.ts` → 48 pass, 0 fail, 252 assertions. This includes the real Astro build and live verifier. The first invocation lacked `./` and matched no tests, then the corrected invocation completed successfully.
- Deliberate missing-facts creation probe → exit 0 and an emitted handoff with the planned unit's facts absent (F2).
- Literal emission of actual injected HOME graph → live verifier exit 1, naming missing properties, IDs and relationship (F1).
- Reported configured checks are green: parity 23/0, contracts ok, selftest 2304/0. No additional whole-suite rerun was needed for their unchanged evidence. No merge checks run.
- Slot fit uses `batchHandoffJson` and the real slot render, including injected `work.items` bytes. Repair joins manifest facts and rejects schema findings without facts. Shared reader parses all three real producer recordings. Existing verifier negatives retain entity, ID, token and malformed-JSON checks. Planned noindex routes remain checked and double JSON-LD is review-only.
- Affected behavior docs were inspected, including unchanged post-build-gate. Its old claim that exactly one bound graph is required is stale; the blocking contract mismatch is recorded in F1/F3, rather than treating cosmetic wording as a separate Fix.
- No AREA.md changed in the reviewed diff, so the per-changed-area path-listing requirement does not apply.
- Probe files and generated focused-test scratch were removed. No repository changes remain from this review.

## Test-Change trailers

Read the changed-file rule in registered akrogon's `src/test-files.ts`. Trailers in `a1805af..HEAD` follow below verbatim. The wildcard trailer alone is not an exact-path citation, but the final trailer-only commit supplies all 25 concrete fixture paths for the batch. The cited leaf design supports migrating obsolete JSON bindings/descriptors to the single marked Markdown plan, and replacing the double-JSON-LD blocking expectation with review-only status. The batch-lane test change adds cases and does not remove old expectations. No unsupported old expectation change found.

- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/dangling-id/expected.json replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/dangling-id/schema-recommendations.json replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/double-jsonld/expected.json replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/double-jsonld/schema-recommendations.json replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/ecommerce/expected.json replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/ecommerce/schema-recommendations.json replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/local/expected.json replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/local/schema-recommendations.json replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/malformed-binding/.build-published.json replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/malformed-binding/dist/.build-origin.json replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/malformed-binding/dist/index.html replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/malformed-binding/schema-recommendations.json replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/malformed-jsonld/expected.json replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/malformed-jsonld/schema-recommendations.json replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/missing-entity/expected.json replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/missing-entity/schema-recommendations.json replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/missing-id/expected.json replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/missing-id/schema-recommendations.json replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/national/expected.json replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/national/schema-recommendations.json replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/residual-token/expected.json replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/residual-token/schema-recommendations.json replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/unreadable-binding/schema-recommendations.json replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/wrong-scope/expected.json replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `5044afbbd` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/wrong-scope/schema-recommendations.json replaced JSON descriptor/binding with marked-plan schema-recommendations.md per leaf design (bound artifact is markdown; plan is the descriptor)
- `fedcabe42` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/** replaced JSON descriptors with marked-plan .md per leaf design (bound artifact is markdown, plan is the descriptor)
- `e967e66f0` Test-Change: .claude/hooks/tests/batch-lane-fixtures.test.ts added cases dev-assemble-batch create carries schema_facts verbatim, repair joins manifest schema_facts, repair refuses SCHEMA_ finding without schema_facts; no existing expectation changed

## Operator actions

None.

## check.repair — 2026-10-08

Repair head: `a3a228523` (prior reviewed head `5044afbbd`). Read both initial reviews. A has Nits only. No operator actions are open.

### F2 repaired

- Test commit `76050b00a`: add the creation-boundary negative to the existing spine and persist the expected planned unit IDs in its generated manifest. This adds assertions without changing existing expectations. The commit carries the exact-path Test-Change trailer citing criteria 2 and 5.
- Fix commit `a3a228523`: prep records top-level `schema_unit_ids` independently of each row's `schema_facts`; shared create/fit loading validates the ID list and refuses an expected missing unit or absent/null facts with `SCHEMA_FACTS_MISSING:<unit_id>`. Unplanned IDs are not in the list. The live capture driver records the same metadata when generating future manifests. Its exact-path Test-Change trailer cites the same criteria. Prep version is 1.1.1.
- Fail before: `bun test ./.claude/hooks/tests/schema-spine.test.ts --test-name-pattern 'creation refuses'` exits 1, 0 pass / 1 fail. At the creation result assertion, expected exit 1, received 0.
- Pass after: `bun test ./.claude/hooks/tests/schema-spine.test.ts ./.claude/hooks/tests/batch-lane-fixtures.test.ts` exits 0, 44 pass / 0 fail, 276 assertions. The new negative verifies exit 1, `SCHEMA_FACTS_MISSING:drain-cleaning`, and an empty handoff directory. Existing unbound creation and schema creation/repair fixtures remain green.
- No plan/design edits or recording patches. The injected fact shape and emitted worker handoff are unchanged by this metadata addition, so this repair does not trigger the design's producer/worker re-record rule. F1's eventual shape/prompt repair does.

### Handed to A

- **F1**: the fix changes plan D2's authoritative template representation, reader/injector contracts and model prompts, followed by required live producer/worker recaptures. These are plan changes and required live runs excluded from B's repair pass by check-issue. Restore actual renderable graph authority and its functional proof. The original recorded source and failure evidence remain in F1 above.
- **F3**: requires revising D8's finalize/build stage design and implementing the missing real finalize spine stage. Current route finalizes source before the build, so moving all source finalization after build is not a valid repair. A must settle the stage split/order, wire verification to the completed published root, and replace the direct-CLI/prose stand-in with proof of the live stage. B leaves the affected route/docs/test untouched until that design change is implemented.

### Done-criteria proof after F2

1. Spine still replays real producer/worker recordings, reader, injection, build/publish and verifier. F1's emission authority and F3's missing finalize stage remain unsatisfied and handed to A.
2. Route removal, relationship removal, noindex and missing injected creation facts are covered by the current spine. The previously absent creation negative now fails before and passes after the F2 repair.
3. All three recorded producer artifacts still parse through the shared reader with recorded provenance checked. No recorded output was modified.
4. Reader no-marker/malformed/version/scope cases remain covered by blocking selftest; absent marker names migration/new producer revision.
5. Creation expected bindings now fail at the dispatch boundary. Existing handoff carry-through and real slot-fit sizing remain in use; repair joins and missing-facts refusal pass. F1's renderable graph contract remains open.
6. Verifier entity/property/relationship/ID/token negatives and review-only packaging behavior remain covered by spine and verifier fixtures in selftest.
7. Existing repair-dispatch handoff and facts join remain green. Finalize's graph-writing prohibition is unchanged, and its built-output stage repair remains with A under F3.

No merge checks run. A's N1-N3 are not B-held Nits and are not repaired or promoted here. No new reusable Nit held by B.

### Configured checks

All five configured checks completed with exit 0 on `a3a228523`: `parity`, `contracts`, `test`, `test_changed` (AKROGON_BASE set to the reviewed base), and `selftest`. Parity: 23 pass / 0 fail. Contracts: ok, with existing backlink-portfolio warnings. Selftest: **2305 pass / 0 fail**, 16449 assertions across 156 files, 100.85 seconds. Logs retained under `/tmp/akrogon-1000/schema-machine-plan-3e786e4f97c8/schema-machine-plan-repair-7vnr7dl_`, named `parity.log`, `contracts.log`, `test.log`, `test_changed.log`, `selftest.log`.

Generated schema-spine scratch removed. Worktree is clean. F2 is repaired. F1/F3 remain open under Handed to A, so the destination is check.fix, not merge.

## check.review re-check — 2026-10-08

Original base: `a1805af10e1013460b5c0891f6a5ec7373049cc8`.
Repair comparison base: `a3a228523dfc112b2ccc496398d047ef81bade39` (B's completed repair).
Reviewed head: `744dbb6f8220bd5f73549fbe76cbf43f8b45708b`.
Verdict: **fix**.

Reviewed only A's repair commits `80e307582`, `e1e48c68f`, `1406d13b6`, `744dbb6f8`, the updated plan notes/report and affected live contracts. No implementation edits or commits during this review.

### Earlier findings

- **F1 resolved:** graph-authored templates preserve actual entity bodies. The reader derives requirements, the injector emits the entity array, the worker instructions match it, and fresh captures replay those contracts. The new built-graph fidelity test passes. Value correctness issues introduced by the repair are separately recorded below.
- **F2 remains resolved:** independent `schema_unit_ids` still protect creation dispatch, and the creation missing-facts negative passes.
- **F3 resolved under the documented stage split:** source finalization remains before build; built-output conformance belongs to the finalize route's post-build gate after `build-verify`. Finalize no longer conditionally runs on a missing/stale root. The old prose-substring test is removed. The spine launches the real gate script/args from configuration after publishing the build and drives real gate error output into emit/repair. Hook enablement remains excluded by the design. This accepts the clarified route ownership in the plan notes rather than requiring pre-build source finalization to read future output.

### F4 — Repair collapses distinct business opening and closing times

Locations: `fixtures/schema-spine/family/facts.json` (`hh:mm` added by `1406d13b6`), fresh `recordings/producer-local/output/schema-recommendations.md:299`, fresh `recordings/worker/output/site/src/pages/index.astro:35`.

Real source: the producer capture's Business Info explicitly supplies `hours: Mo-Fr 08:00-18:00; Sa 09:00-14:00` (`scripts/capture.ts:181`). The worker's recorded shared business data also supplies those hours. The fixture facts retain distinct `opens: 08:00` and `closes: 18:00`.

Trace: the new machine graph repeats one `[HH:MM]` token in both required `opens` and `closes`. The repair adds one `hh:mm: 08:00` fact to make both substitutions resolve. The fresh recorded worker emits `opens: '08:00', closes: '08:00'`; the built page and fidelity test preserve that mistake. Before the repair, the recorded HOME page emitted opens 08:00 and closes 18:00. This is representative real model output on supplied business facts, not a fabricated entity or speculative model behavior.

Consequence today: the newly mandatory verbatim graph emits the wrong closing time and cannot represent the distinct supplied times using that single token. The report labels this a limitation, but source facts demonstrate wrong output now. This breaks the parent injection contract to resolve business facts accurately (criterion 5), and the rendering contract's token resolution from canonical business data. Graph equality proves copying, not correct substitution.

Required repair: preserve distinct opening/closing values in producer graphs and parent facts, using separate tokens or correctly stamped actual values. Correct affected prompt/template sources and re-record affected model stages according to the standing design. Add a functional check against the supplied business hours so graph fidelity cannot conceal this regression. Do not patch saved model output by hand.

### F5 — A required declared token introduced by the new graph passes unresolved

Locations: `verify-schema-conformance.js:14` (`TOKEN_PATTERN`), `isDeclaredToken`/`residualTokens`; fresh local graph and token declaration; spine injection residual-token assertion.

Real source: the fresh real local producer declares `hh:mm` in `plan.tokens` and emits `[HH:MM]` in required `OpeningHoursSpecification.opens`/`closes`. These tokens now enter the emitted graph through the graph-form repair. The previous descriptor-form injection did not carry these entity property tokens into its graph. The injector supports this spelling and leaves it unresolved when there is no corresponding fact.

Criterion proof: remove only the `hh:mm` fact from the real committed facts file in a temporary copy. Run the actual injector against the real committed local plan. The returned HOME entity contains `opens: '[HH:MM]'` and `closes: '[HH:MM]'`. Emit that actual injected graph into the real built fixture's HOME JSON-LD and run:

```bash
node .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js \
  <built-project> --schema-recommendations-path <real-recorded-local-plan> \
  --dist-root <published-built-root>
```

Observed exit **0** with `schema-conformance: ok` and `schema-conformance: 0 review findings`. All other facts, IDs and build records were preserved. The regex excludes `:`, so the verifier never compares this token with its actual declaration. The spine's residual-token regex uses the same restricted character class and also misses it.

Consequence today: required declared producer tokens can ship unresolved through this newly reachable graph-form path. Done-criterion 6 expressly requires an unresolved required token to fail. No incident or invented token is needed: the recording supplies the spelling and requirement.

Required repair: make token detection follow the actual declared-token contract shared with injection rather than an incompatible hard-coded spelling assumption. Add the live-verifier negative using the real recorded token, and prove a named residual-token finding and nonzero exit. Keep arbitrary bracketed prose outside declared tokens non-blocking as designed.

### Verification

- Concern-driven focused rerun: `bun test ./.claude/hooks/tests/schema-spine.test.ts ./.claude/hooks/tests/inject-schema-facts.test.ts ./.claude/skills/_shared/libraries/schema-plan/schema-plan.test.ts` → **52 pass / 0 fail**, 298 assertions. Includes the fresh producer parses, real worker replay/build, graph fidelity, configured gate, creation missing-facts refusal and gate-driven repair handoff.
- F4 live source/output comparison: canonical hours 08:00–18:00; actual fresh worker and built HOME output 08:00–08:00.
- F5 real-token negative through injection and Node verifier: unresolved `[HH:MM]` in both required fields, **exit 0**, no finding.
- A's report records parity 23/0, contracts ok, full selftest 2306/0, and verifier self-tests under Node/Bun on this head. No unrelated whole-suite rerun needed. No merge checks run.
- No AREA.md changed. Affected reader/worker/finalize/producer docs and validation docs match the new graph and stage contracts apart from the concrete token defects above.
- Temporary token-negative input and generated schema-spine scratch removed. Worktree clean. No operator actions or B-held Nits.

### Repair Test-Change trailers

All trailers from `a3a228523..744dbb6f8` follow verbatim. Fixture graph migrations are supported by F1 and plan's graph-authored refinement. Fresh recordings are supported by the standing re-record requirement. The removed prose-substring assertion is supported by F3 and replaced with a functional gate/repair check. Existing functional negatives remain. The facts citation in `1406d13b6` explains the addition but does not justify making both distinct times identical: F4 records that concrete source contradiction. New fidelity/derivation assertions are functional contracts, not prose checks.

- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/captures/posttool-toolu_01KK2yfEnaBFmFzEzN51VeXN.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/captures/pretool-toolu_01WK5RLfebN5E4bDa2UNnvdq.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/captures/subagentstop-a030f9e7b07c69f92.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/handoff.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/meta.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/output/log.md re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/output/meta-mapping.md re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/output/schema-recommendations.md re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/session.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/transcript-child.jsonl re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/captures/posttool-toolu_01Tkh6XjWp5eiCTPFNpjbuqA.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/captures/pretool-toolu_01W9sGxG5Zm9FMEHyxZPy1JL.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/captures/subagentstop-a25e40d1b13db3193.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/meta.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/output/facts.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/output/log.md re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/output/meta-mapping.md re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/output/schema-recommendations.md re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/session.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/transcript-child.jsonl re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/captures/posttool-toolu_01NzgtpGk4Mgrg7CrEQH4Mm4.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/captures/pretool-toolu_01WbyNmnk9UctGwhNKxXPEPg.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/captures/subagentstop-a67224d28c520748c.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/handoff.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/meta.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/output/content-cluster-map.md re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/output/log.md re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/output/meta-mapping.md re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/output/schema-recommendations.md re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/session.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/transcript-child.jsonl re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/posttool-toolu_01E7HH31CkZaX7eKdrg7LgXF.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/pretool-toolu_01VrcWQ9xzmbTcheRXBaSZiZ.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/subagentstop-a58e98ec185a4d157.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/handoff.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/facts.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/manifest.yaml re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/schema-recommendations.md re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/meta.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/pages/contact.astro re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/pages/index.astro re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/pages/services/drain-cleaning.astro re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/pages/thank-you.astro re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/session.json re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/transcript-child.jsonl re-recorded via capture.ts per the design re-record rule (F1 graph-form plan and prompt change)
- `744dbb6f8` Test-Change: .claude/hooks/tests/schema-spine.test.ts F1 repair adds the built-graph-equals-injected-graph fidelity test; no existing expectation changed
- `1406d13b6` Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/facts.json F1 repair resolves the fresh plan's hh:mm and service-description tokens per done-criterion 5 injection
- `e1e48c68f` Test-Change: .claude/hooks/tests/schema-spine.test.ts F3 repair replaces the direct-CLI call and prose-substring Step-9 test with the configured-gate driver plus a live gate-failure repair-path test
- `e1e48c68f` Test-Change: .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts F1/F3 repair adds a recorded-plan parse-guard so stale-consumer captures fail loudly instead of recording foreign-shape plans
- `e1e48c68f` Test-Change: .claude/hooks/tests/fixtures/schema-spine/stages.json F3 repair renames stage 9 to the post-build schema-conformance gate
- `e1e48c68f` Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/facts.json F1 repair adds provisional token values for entity-body tokens in graph-form plans
- `80e307582` Test-Change: .claude/skills/_shared/libraries/schema-plan/schema-plan.test.ts new graph-form plan assertions + derivation coverage per F1 repair
- `80e307582` Test-Change: .claude/hooks/tests/inject-schema-facts.test.ts graph is now an entity array per F1 repair
- `80e307582` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/local/schema-recommendations.md rewritten to templates.<name>.graph per F1 repair
- `80e307582` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/national/schema-recommendations.md rewritten to templates.<name>.graph per F1 repair
- `80e307582` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/ecommerce/schema-recommendations.md rewritten to templates.<name>.graph per F1 repair
- `80e307582` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/missing-entity/schema-recommendations.md rewritten to templates.<name>.graph per F1 repair
- `80e307582` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/wrong-scope/schema-recommendations.md rewritten to templates.<name>.graph per F1 repair
- `80e307582` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/dangling-id/schema-recommendations.md rewritten to templates.<name>.graph per F1 repair
- `80e307582` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/residual-token/schema-recommendations.md rewritten to templates.<name>.graph per F1 repair
- `80e307582` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/double-jsonld/schema-recommendations.md rewritten to templates.<name>.graph per F1 repair
- `80e307582` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/missing-id/schema-recommendations.md rewritten to templates.<name>.graph per F1 repair
- `80e307582` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/malformed-jsonld/schema-recommendations.md rewritten to templates.<name>.graph per F1 repair
- `80e307582` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/planned-route-missing/schema-recommendations.md rewritten to templates.<name>.graph per F1 repair
- `80e307582` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/planned-content-missing/schema-recommendations.md rewritten to templates.<name>.graph per F1 repair
- `80e307582` Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/noindex-planned/schema-recommendations.md rewritten to templates.<name>.graph per F1 repair

F5 check logs: `/tmp/akrogon-1000/schema-machine-plan-3e786e4f97c8/schema-machine-plan-F5-_jmo52ss`.

## check.repair — F4/F5, 2026-10-08

Started from latest reviewed head `744dbb6f8`. Latest re-check has F4 and F5 only; F1-F3 are closed. No operator actions are open.

### F5 repaired

Test commit `176b0a29c` adds the exact source negative: omit the real producer's `hh:mm` fact, inject its entity graph, emit that graph into built HOME, run the configured schema gate and require a named residual-token failure. Its exact-path Test-Change trailer cites F5 and criterion 6.

Fail-before command: `bun test ./.claude/hooks/tests/schema-spine.test.ts --test-name-pattern 'real declared HH:MM'` → exit 1, 0 pass / 1 fail. Expected verifier exit 1, received 0.

The fix exports the injector's existing token pattern and canonicalization from the shared reader module. Injection, verifier ID resolution and residual detection now use that same rule. Residual detection visits string values recursively instead of scanning JSON syntax, so array/object delimiters cannot become tokens. The bound verifier still checks declarations before blocking. The spine's injection proof uses the shared token pattern too.

Pass-after focused command: `bun test ./.claude/hooks/tests/schema-spine.test.ts ./.claude/hooks/tests/inject-schema-facts.test.ts ./.claude/skills/_shared/libraries/schema-plan/schema-plan.test.ts` → 53 pass / 0 fail, 301 assertions (before adding the undeclared-copy case). The source negative now verifies nonzero exit and `SCHEMA_RESIDUAL_TOKEN:/:[HH:MM]`.

Declared-only preservation check: `bun test ./.claude/hooks/tests/schema-spine.test.ts --test-name-pattern 'bracketed|HH:MM'` → 2 pass / 0 fail, 6 assertions. A required unresolved real token blocks, while undeclared `Business hours [note: call ahead]` stays non-blocking. Node verifier `--self-test` → PASS (17 cases).

No plan/design or model-prompt edits. Token recognition in injection is unchanged, only shared rather than duplicated; fact shape and successful recorded graph output are unchanged. No re-record trigger for this repair.

### Handed to A

- **F4**: repairing the ambiguous producer opening/closing token requires changing producer/template prompts and fresh affected model captures, which check-issue excludes from B's pass as required live runs. Preserve distinct source values (08:00 versus 18:00), correct their graph representation and parent facts, prove emitted hours against actual supplied business data, and re-record affected model stages. Do not patch saved model output. Preserve F5's real colon-token regression input when replacing those recordings.

### Done-criteria proof

1. Current spine exercises the recorded producers/worker, real reader, injector, creation dispatch, Astro build/publish, configured post-build gate and real error-driven repair handoff. Source-to-value accuracy for F4 remains open.
2. Route/relationship removal, missing creation/repair facts, and planned-noindex negatives remain covered.
3. All three real producer recordings and worker provenance still pass; none was edited.
4. Missing marker/version/scope and parse failures remain covered by reader cases in selftest.
5. Creation's independent binding inventory and repair join remain in place. Graph fidelity passes, but the F4 closing-time source mismatch still needs A's repair.
6. The newly reachable real declared `[HH:MM]` token now fails unresolved. ID/relationship/entity and existing token/packaging fixtures remain green, including undeclared bracketed copy staying non-blocking.
7. Real gate failure still emits a repair handoff carrying route facts, and source finalization still never writes graphs.

No merge checks run. No new B-held Nit. Configured check results and final repair commit(s) are recorded below after completion.

Final F5 check logs: `/tmp/akrogon-1000/schema-machine-plan-3e786e4f97c8/schema-machine-plan-F5-final-q4jvv654`.

### Final F5 repair shape

Fix commit: `95a97f3b0` (test commit remains `176b0a29c`). It also preserves the actual recorded HOME graph/binding in `fixtures/schema-spine/negative/unresolved-hours.md`, with source commit/session recorded. This is a regression input copied from the real source, not a patched model recording. The F5 test reads that stable source so F4's eventual producer recaptures cannot erase colon-token coverage. The stable-source targeted rerun passes (1 pass / 0 fail, 4 assertions). The fix commit's exact-path Test-Change trailer cites F5 and preservation of the declared-only contract.

Initial complete checks before decoupling the regression fixture passed (selftest 2308/0). All configured checks are being rerun on the final commit because the test source path changed. No further implementation changes are planned in this pass.

### Final configured checks and disposition

On `95a97f3b0`, all five configured checks (`parity`, `contracts`, `test`, `test_changed`, `selftest`) completed with exit 0. Parity 23/0, contracts ok with existing backlink-portfolio warnings, selftest **2308 pass / 0 fail**, 16481 assertions across 156 files in 99.45 seconds. Final logs are in the Final F5 check logs directory above, one `<check>.log` per command. No merge checks run.

F5 repaired in test `176b0a29c` and fix `95a97f3b0`. F4 remains under Handed to A. Generated schema-spine scratch removed and worktree clean. Request check.fix for A to repair F4.

## check.review re-check — F4 repair, 2026-10-08

Original base: `a1805af10e1013460b5c0891f6a5ec7373049cc8`.
Previous reviewed head: `744dbb6f8220bd5f73549fbe76cbf43f8b45708b`.
B's verified F5 repair: `95a97f3b0` (evidence recorded above).
New A repair comparison: `95a97f3b0..a924f8fac`.
Reviewed head: `a924f8fac14b0cca087a92417074d681e14e38ef`.
Verdict: **ready**.

Reviewed the F4 repair commits `347afdf4d` and `a924f8fac`, affected producer docs, new test and fresh recordings. B's F5 implementation remains as verified in the prior repair pass. No code changes or commits during this re-check.

### Findings disposition

- **F4 resolved:** kit 2.2.1 and local producer subroutine 1.0.3 use independent `[Opens]`/`[Closes]` and explicitly require distinct tokens for distinct values. Parent facts retain opens 08:00 and closes 18:00, with the collapsed `hh:mm` fact removed. The fresh producer graph preserves that distinction, the injector resolves it, and the fresh worker HOME output emits 08:00/18:00. The new test checks built HOME's Monday hours against supplied business facts instead of merely checking graph equality. A's report records the expected red result on the prior worker output and green after recapture.
- **F5 remains resolved:** shared injection/verifier token recognition is unchanged. The real `[HH:MM]` regression source is preserved independently of recaptured model stages; its named residual-token negative passes. Undeclared bracketed copy stays non-blocking.
- **F1-F3 remain resolved:** actual graph bodies still survive producer → reader → injection → worker → build, creation refuses missing planned facts, and built-output verification stays after publication on the finalize route. Fidelity and real gate-driven repair tests remain green.

No new repair-introduced Fix or Nit found. No B-held reusable Nit or operator action remains. No AREA.md changed.

### Verification

Concern-driven re-check: `bun test ./.claude/hooks/tests/schema-spine.test.ts ./.claude/hooks/tests/inject-schema-facts.test.ts ./.claude/skills/_shared/libraries/schema-plan/schema-plan.test.ts` → **55 pass / 0 fail**, 308 assertions.

This run includes fresh local/national/ecommerce producer parses and recording provenance, fresh worker replay, real Astro build/publish, graph fidelity, source-hours correctness, missing route/relationship/facts negatives, planned noindex checking, the preserved colon-token negative, and real gate-output → emit → repair handoff with schema facts. The live fixture ContentBlock accepts the fresh worker's `entry` prop. Producer/worker capture metadata identifies the repair framework revision and new sessions; the changed shared kit prompted all four recaptures as required.

A's final report on `a924f8fac` records configured parity 23/0, contracts ok, selftest **2309 pass / 0 fail** across 156 files, and verifier self-tests under Bun and Node. That same-head evidence has no unresolved cause requiring another full-suite rerun. No merge checks run in review.

Generated schema-spine scratch removed. Worktree clean. All five recorded Fixes are closed. Request merge with verdict ready.

### Latest repair Test-Change trailers

Trailers from `95a97f3b0..a924f8fac` follow verbatim. The facts removal is supported by F4's actual closing-time source contradiction. The hours assertion is new and checks function against supplied data. Model output replacements are supported by the standing re-record rule after the shared kit/local prompt change. Existing regression expectations, including F5's stable source, were preserved. No unsupported test change found.

- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/captures/posttool-toolu_01WK5RLfebN5E4bDa2UNnvdq.json re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/captures/pretool-toolu_01YPRn3sN4MPvy9nS1Mnvck2.json re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/captures/subagentstop-a45719f978e133e49.json re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/meta.json re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/output/log.md re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/output/meta-mapping.md re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/output/schema-recommendations.md re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/session.json re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/transcript-child.jsonl re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/captures/posttool-toolu_01W9sGxG5Zm9FMEHyxZPy1JL.json re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/captures/pretool-toolu_01G6pM5isDKDjjbJgfuwkQAd.json re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/captures/subagentstop-a3ce05290b3d3526d.json re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/meta.json re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/output/facts.json re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/output/log.md re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/output/meta-mapping.md re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/output/schema-recommendations.md re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/session.json re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/transcript-child.jsonl re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/captures/posttool-toolu_01WbyNmnk9UctGwhNKxXPEPg.json re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/captures/pretool-toolu_01TdSHYrnZLMb4zCUBbXP17e.json re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/captures/subagentstop-a5888092115494251.json re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/meta.json re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/output/content-cluster-map.md re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/output/log.md re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/output/meta-mapping.md re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/output/schema-recommendations.md re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/session.json re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/producer-national/transcript-child.jsonl re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/posttool-toolu_01VrcWQ9xzmbTcheRXBaSZiZ.json re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/pretool-toolu_018LGfyoABKBT6LM2aErxVyD.json re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/subagentstop-a69328add3caa7964.json re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/handoff.json re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/facts.json re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/manifest.yaml re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/schema-recommendations.md re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/meta.json re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/pages/contact.astro re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/pages/index.astro re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/pages/services/drain-cleaning.astro re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/pages/thank-you.astro re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/session.json re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `a924f8fac` Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/transcript-child.jsonl re-recorded via capture.ts per the design re-record rule (F4 distinct opening-hours tokens and prompt change)
- `347afdf4d` Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/facts.json F4 repair removes the collapsed hh:mm fact; opens/closes stay the distinct supplied hours
- `347afdf4d` Test-Change: .claude/hooks/tests/schema-spine.test.ts F4 repair adds the built-HOME-hours-equal-supplied-hours test; no existing expectation changed
