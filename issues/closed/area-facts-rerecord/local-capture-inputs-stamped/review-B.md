# Slot B review

Base `c3a9d037044af255f02cc7c906550208203c0798`. Reviewed head `04540baacc85c79c985fe69a48752df4f65462ba`. Verdict `fix`.

## F1. The offline test bypasses two inputs from the S7 handoff

The actual `capture-local.ts --case local` invocation sends `localRewritePrepHandoff(rewriteUnitIds)` to S7 (`capture-local.ts:553–569`). Prep reads the emitted `inputs.rewrite_unit_ids` to enter rewrite mode and select specs (`extract-unit-specs.md:113–118`). The test extracts only file paths from that handoff and sends its own `selected` list to Step 5c (`recording-driver-inputs.test.ts:254–256,275–285`). If the builder drops the selection, the test still carries sports-injury in rewrite mode while real prep can enter create mode. The test also runs Step 4 only on `create.plan` (`:261`), without asserting that S7 names the same plan, so the green Step 4 result is tied only to S4. These are gaps in brief criterion 1, which calls for an offline regression test against both emitted handoffs. The current builder inherits the shared plan and emits the correct selection.

Use the emitted rewrite ids for Step 5c and assert that they name only sports-injury. Prove Step 4 for S7 by checking its plan equals the mapped S4 plan or by mapping its emitted plan directly. Rerun the criterion on the old wireframe set and on the resulting head. The existing runner and scratch helpers suffice.

## Verification

- Criterion 1. The base-layout log `implementation/check-c1-red-base-1795177537776-1917523.log` shows Step 4 passing and both carry calls exiting 1 at `readWireframes` because the nested `wireframes/` directory was missing. The earlier attempt stopped at dependency load (`js-yaml` missing), and the subsequent completed run supplies the fail-first evidence. The exact planned `c1` command passed on the reviewed head, `check c1: 0 implementation/check-c1-1795177810815-1964697.log`. F1 limits what that green result proves.
- Criterion 2. The existing test reads four carried specs separately. The three service sections fail in `implementation/check-c2-red-no-local-context-1795177543664-1918074.log`. Removing the section just from the sports-injury page brief fails only its row in `implementation/check-c2-red-one-page-missing-1795177552147-1918798.log`.
- Criterion 3. `implementation/check-c1c2-c3file-1795177685422-1927932.log` has 7 passes, including both the website and local tests. The full-file command is the planned C3 command and includes the same local case as the filtered C1 command. The test and its helpers were current. `implementation/check-c3-diff-1795177700749-1929174.log` passed, and an independent diff produced no paths under `website/`, `local/recording/` or `local/sab-inputs/`. Both driver changes are exports.
- Configured `cheap` passed at the reviewed head, receipt `556adf55-74a0-4478-bace-1086e030b5ff` and `implementation/check-cheap-1795177722756-1929326.log`. `readiness.yaml` grants no covered activity, and the kept logs and timing records show offline test, diff, setup and verify commands only.

## Criterion 2 brief reading

- Sports-injury `local-context` asks for a paragraph relating the service to a nearby town taken from its assigned area facts.
- Pelvic-floor `local-context` asks for a paragraph relating the service to a nearby town taken from its assigned area facts.
- Post-surgical-rehab `local-context` asks for a paragraph relating the service to a nearby town taken from its assigned area facts.
- Summit `areas-served` asks for nearby towns patients come from and explicitly limits the source to its assigned area facts. The shared rewrite text names nearby towns without specifying that source, which makes D6 necessary for the brief's local delta.

I read the three route-specific service briefs and the location stem brief, which supplies Summit's route. Each asks for the required local area content. Prep Step 5b's allocation and S5 writing are exercised by the later capture.

## Docs and scope

Opened the configured `docs/reference-index.md`, its hooks and skills AREA entries, the local fixture README and write-content's prep subroutine. The local README names the new layout, both local deltas and the reused stamped plan. Its named committed inputs resolve. Prep's documented contract still matches the code. The only affected doc is the local README. The sibling recording leaf lists this leaf in `blocked-by`.

## Test-Change trailers

Checked `src/test-files.ts` and matched the exact paths against each commit's diff. All 23 trailers cover fixture or test paths. For `04540baacc`, the README explains the fixture contract in D7. The four root-file deletions correspond to the obsolete per-type input that failed in `readWireframes` (brief What and chart P1). The 16 additions match the base rewrite set except for the local deltas traced to the old service and location fixtures and specified by D5–D6. For `4d5bb126ca`, the added case comes from criteria 1–2 and the two exports from the design's Leaf architecture. No existing test assertion or recorded result was changed.

### 04540baacc

- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/README.md describes the new local wireframe set and the reused page plan, per brief What and plan D7
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/_section-source-map/home.yaml added: rewrite wireframe set copy with the local deltas, per brief What and plan D4-D6
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/_section-source-map/location.yaml added: rewrite wireframe set copy with the local deltas, per brief What and plan D4-D6
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/_section-source-map/secondary-contact.yaml added: rewrite wireframe set copy with the local deltas, per brief What and plan D4-D6
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/_section-source-map/service.yaml added: rewrite wireframe set copy with the local deltas, per brief What and plan D4-D6
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/contact.md deleted: old per-type local wireframe replaced by the stamped set, per brief What
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/home.md deleted: old per-type local wireframe replaced by the stamped set, per brief What
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/location.md deleted: old per-type local wireframe replaced by the stamped set, per brief What
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/overrides.yaml added: rewrite wireframe set copy with the local deltas, per brief What and plan D4-D6
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/service.md deleted: old per-type local wireframe replaced by the stamped set, per brief What
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/wireframes/briefs/home.yaml added: rewrite wireframe set copy with the local deltas, per brief What and plan D4-D6
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/wireframes/briefs/location.yaml added: rewrite wireframe set copy with the local deltas, per brief What and plan D4-D6
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/wireframes/briefs/secondary-contact.yaml added: rewrite wireframe set copy with the local deltas, per brief What and plan D4-D6
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/wireframes/briefs/service.yaml added: rewrite wireframe set copy with the local deltas, per brief What and plan D4-D6
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/wireframes/briefs/service/services/pelvic-floor.yaml added: rewrite wireframe set copy with the local deltas, per brief What and plan D4-D6
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/wireframes/briefs/service/services/post-surgical-rehab.yaml added: rewrite wireframe set copy with the local deltas, per brief What and plan D4-D6
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/wireframes/briefs/service/services/sports-injury.yaml added: rewrite wireframe set copy with the local deltas, per brief What and plan D4-D6
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/wireframes/home.md added: rewrite wireframe set copy with the local deltas, per brief What and plan D4-D6
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/wireframes/location.md added: rewrite wireframe set copy with the local deltas, per brief What and plan D4-D6
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/wireframes/secondary-contact.md added: rewrite wireframe set copy with the local deltas, per brief What and plan D4-D6
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/wireframes/service.md added: rewrite wireframe set copy with the local deltas, per brief What and plan D4-D6

### 4d5bb126ca

- Test-Change: .claude/hooks/tests/recording-driver-inputs.test.ts adds the local capture-input case for brief criteria 1-2; no existing expectation changed
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts exports localPrepHandoff and localRewritePrepHandoff, per design Leaf architecture, so the criterion test builds the S4 and S7 handoffs; no behavior changed


## 2026-11-20 check.repair

Both initial reviews cover `04540baacc85c79c985fe69a48752df4f65462ba`. F1 is the only Fix. The current capture driver emits the expected S7 plan and unit ids. The gap is in the criterion test. There are no product fixes, new runs or repair commits in this pass.

## Handed to A

- F1, criterion 1. The existing Bun test `recording-driver-inputs.test.ts` and its scratch spec helpers can complete the missing S7 coverage. Read the emitted `inputs.rewrite_unit_ids`, assert it selects only the sports-injury unit and feed it to Step 5c. Prove S7's emitted plan at Step 4 by mapping it or by asserting it is the S4 plan already mapped. Use the planned `c1` command to show the corrected case fails at Step 5c with the base wireframes and passes with the committed set, then rerun the planned full-file proof.

## 2026-11-20 check.review after check.fix

Base `c3a9d037044af255f02cc7c906550208203c0798`. Prior head `04540baacc85c79c985fe69a48752df4f65462ba`. Reviewed head `b130ccd36b7ac199fd71fd5d4d2e94d54ab8ba17`. Verdict `ready`.

F1 is resolved. The test reads and checks S7's emitted rewrite ids, passes them to Step 5c and maps S7's emitted page plan in Step 4. The mapping matches S4, so the test's scratch specs use the same mapped units for both carries. Range-diff shows only the single test repair. Its `Test-Change` trailer names the exact path `.claude/hooks/tests/recording-driver-inputs.test.ts` and cites criterion 1 and F1 for the added coverage.

- `implementation/check-c1-break-no-rewrite-ids-1795177974403-1974261.log` fails on the empty S7 selection. `implementation/check-c1-break-s7-plan-1795177974780-1974387.log` fails when S7 maps the other stamped plan.
- `implementation/check-c1-fix-red-base-1795177981087-1975030.log` shows the S7 mapper exiting 0 and both carries exiting 1 at `readWireframes` on the base layout. The planned filtered test passes with the committed layout in `implementation/check-c1-fix-head-1795177963129-1973809.log`. The full-file command passed on the committed repair with all 7 cases in `implementation/check-c1c2-c3file-fix-1795177990595-1976250.log`.
- `implementation/check-c3-diff-fix-1795177990746-1976653.log` and the independent diff confirm criterion 3's path exclusions. The configured `cheap` check passed on the reviewed head, receipt `9033f731-ca62-4a09-8f06-53d0ded7af67` and `implementation/check-cheap-1795178012901-1976778.log`. The repair timing records show offline checks only.
