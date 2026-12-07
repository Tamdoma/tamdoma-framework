# Review B: satellite-plan-trim-area

## check.repair, 2026-12-07

Merge exit: `conflict`. Recorded base: `8a5f5899f87e1b8978def5df01f335c264101b14`. The merge exit has no run, refusal, base_verdict or top fields. No initial review files or plan.md exist. The implementation report records the operator's no-lifecycle trim route, implemented from brief.md and design.md; this pass handles the merge conflict only.

Prior branch base: `efd22dd76cf0bd5ebb5bd8e65df269635f617055`.
Prior head: `87b19f624ce60df90d46c7a2bc2d03d414bc2bfa`.
Target: `8a5f5899f87e1b8978def5df01f335c264101b14` (origin/main after git fetch origin).
Resolved head: `ed0eb642f133492accc36916b8dd86759634c18f`.

### Repair and scope

Rebased all 12 leaf commits onto the supplied base. The only conflicts were in `network-plan.test.ts`, replaying `50dff04bf8` as `eee38502e2`: main had removed the timeout overrides on two cases this leaf deletes. Retained both original deletions, whose unchanged reasons are in that commit and implementation/report.md: the completed-entry bookkeeping duplicates the two-city run, and the extra CONFIG_HASH_MISMATCH vector duplicates the identity/domain edit refusal. No surviving assertion, fixture or recorded output was changed by the conflict resolution.

Main's reduced replan c10 crash-recovery case and its replan-kill-child.ts driver remain intact. Main's heavy-test and fixture deletions remain absent, including one-client-link-e2e. The final leaf diff is still 35 files, 2081 deletions, zero insertions. There are no product changes or additional commits beyond replaying the original 12. The installed removeRetiredLessons one-liner returned `none`.

Read the current planning SKILL.md, including the interrupted-replan recovery contract. No documented product behavior changed. No AREA.md changes. No new or widened live operation, paid launch, or proof machinery was needed. Existing plant records remain applicable because the rebase changes tests, fixtures and wiring, not the product inputs those six plants exercise.

### Verification

All checks ran on resolved committed head `ed0eb642f133492accc36916b8dd86759634c18f`. The worktree was clean after verification.

- `akrogon run-check --name repair-rebase-range -- git range-diff efd22dd76cf0bd5ebb5bd8e65df269635f617055..87b19f624ce60df90d46c7a2bc2d03d414bc2bfa 8a5f5899f87e1b8978def5df01f335c264101b14..ed0eb642f133492accc36916b8dd86759634c18f`: `check repair-rebase-range: 0 implementation/check-repair-rebase-range-1796635273837-3878784.log`. Eleven patches are unchanged. The twelfth differs only in the removed timeout text at the two conflict sites.
- `akrogon verify`: setup 0 (`implementation/check-setup-1796635275203-3878845.log`), cheap 0 (`implementation/check-cheap-1796635285059-3878845.log`), `verify leaf ed0eb642f133492accc36916b8dd86759634c18f: green`. About 11 seconds. No merge_checks command run by this seat.
- Before dependency-using targeted proofs, ran the configured setup under the worktree install lock: `bun install --frozen-lockfile --backend=copyfile`, exit 0, no changes.
- `akrogon run-check --name repair-rebased-archplan -- bun run test:satellite-network-plan`: `check repair-rebased-archplan: 0 implementation/check-repair-rebased-archplan-1796635834228-104392.log`. 254 pass, 0 fail, 13 files, 39.52 seconds. Replan c10 passes in 2.97 seconds. This uses the current lane after main removed the deleted e2e file's ignore argument.
- `akrogon run-check --name repair-rebased-rest -- bun test --isolate --timeout=30000 ./.claude/skills/admin-satellite-discard/test/ ./.claude/skills/admin-satellite-network-decommission/test/ ./.claude/skills/arch-define-entity/test/ ./.claude/skills/arch-differentiate-satellite-anatomy/test/ ./.claude/skills/arch-discover-providers/test/ ./.claude/workflow/scripts/run-satellite-cadence-capture.test.ts ./.claude/workflow/scripts/run-satellite-update-replay.test.ts ./.claude/workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts`: `check repair-rebased-rest: 0 implementation/check-repair-rebased-rest-1796635832169-104424.log`. 385 pass, 0 fail, 38 files, 37.41 seconds. The former 386th case was the e2e spine removed upstream by cut-heavy-satellite, not filtered by this pass.
- `check repair-survivor-readers: 0 implementation/check-repair-survivor-readers-1796635828295-115669.log`: package.json, verify-on-demand.txt and test-run-isolation-fixture-roots.test.ts have no references to any of the leaf's 16 deleted paths or their basenames.

All cited run-check logs were read back with akrogon log. No red or incomplete proof, no known-red judgment, no new finding or reusable Nit. Earlier deletion verdicts and protected catches remain covered by the original implementation record plus the current green survivor runs.

### Range diff

```text
 1:  cc6cbc06e4 =  1:  3d76be7f8f test(satellite-plan-trim-area): delete decommission link-resolution and shutdown-proof runSteps tests
 2:  cbeb807580 =  2:  b251cf793b test(satellite-plan-trim-area): trim arch-define-entity wiring and tuple pins
 3:  80ad67dc4f =  3:  9b7be68127 test(satellite-plan-trim-area): anatomy duplicates out
 4:  50dff04bf8 !  4:  eee38502e2 test(satellite-plan-trim-area): network-plan 120 to 103 cases
    @@ .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts: test('two-
     -  const overlap = runEntries[0].deliverables.filter((path) => runEntries[1].deliverables.includes(path));
     -  expect(overlap.length === 0, 'no deliverable is shared between site entries').toBe(true);
     -  expect(union.size > 0, 'the per-site union covers the run').toBe(true);
    --}, { timeout: 120000 });
    +-});
     -
      test('a subset rerun keeps an excluded site\'s failure uncovered', async () => {
        const configPath = await setupNetwork(twoCityConfig);
        await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
     @@ .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts: test('sites omitting client_target_url fall back to primary_site and identity st
        assertAuthorIdentity('site-2', primary);
    - }, { timeout: 120000 });
    + });
      
     -test('adding client_target_url to a copy of a bound config refuses CONFIG_HASH_MISMATCH', async () => {
     -  const config = twoCityConfig;
    @@ .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts: test('site
     -  const error = await planError(configPath, NOW_RERUN);
     -  expect(error.message.includes('CONFIG_HASH_MISMATCH'), 'bound config change must halt CONFIG_HASH_MISMATCH, got: ' + error.message).toBe(true);
     -  expect(readLedger().phase_log.length, 'the refused replan must append no ledger entry').toBe(entriesBefore);
    --}, { timeout: 120000 });
    +-});
     -
      test('two affected sites draw disjoint record_ids, exclude the peer, and rerun byte-identical', async () => {
        const config = testConfig([
 5:  be86bb97fd =  5:  c44b035fc7 test(satellite-plan-trim-area): arch-plan small files trim
 6:  79d8325b54 =  6:  043add46cb test(satellite-plan-trim-area): site-draws and arch-discover trims
 7:  f558df9085 =  7:  9ce4623bb9 test(satellite-plan-trim-area): runner test trims
 8:  dd77680e80 =  8:  2bb0845416 test(satellite-plan-trim-area): discard two redundant rows
 9:  7bec67d3bd =  9:  7e7d9dce6d test(satellite-plan-trim-area): dead helpers after init trims
10:  61fe7fdba8 = 10:  188a9a4954 test(satellite-plan-trim-area): delete anatomy acceptance.test.ts
11:  f9e199d130 = 11:  71e8eb4196 test(satellite-plan-trim-area): orphan fixture sweep after acceptance deletion
12:  87b19f624c = 12:  ed0eb642f1 test(satellite-plan-trim-area): restore the three liveHosting cases
```

### Test-Change trailers

The rebased commits retain the original per-path trailers. The conflict resolution adds no test changes beyond the already cited deletions. The final liveHosting restoration supersedes the earlier deletion rationale for those three cases. Fixture deletion trailers each name their removed fixture. No trailer coverage was lost in the rebase.

```text
3d76be7f8f test(satellite-plan-trim-area): delete decommission link-resolution and shutdown-proof runSteps tests
Test-Change: .claude/skills/admin-satellite-network-decommission/test/link-resolution.test.ts deleted: negative branches redundant with shutdown-proof.ts runner cases negative.plan-version and negative.missing-slug over the real entry
Test-Change: .claude/skills/admin-satellite-network-decommission/test/shutdown-proof.test.ts deleted: tests the runner's own aggregation helper, no keep reason

b251cf793b test(satellite-plan-trim-area): trim arch-define-entity wiring and tuple pins
Test-Change: .claude/skills/arch-define-entity/test/generate-persona.test.ts trimmed 6 cases: canonical output path wiring, harness sweep distribution trivia, voice-pool depth tuples, local_qa archetype tuples, former text caps, sha256 mirror assertion; no existing expectation changed beyond the deletions
Test-Change: .claude/skills/arch-define-entity/test/business-name.test.ts trimmed 1 case: normalization redundant with locked-rule tuple coverage; no existing expectation changed beyond the deletion

9b7be68127 test(satellite-plan-trim-area): anatomy duplicates out
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts trimmed 6 cases: pool-build negatives byte-duplicated in build-pools.test.ts; no existing expectation changed beyond the deletions
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts trimmed 1 case: missing-group redundant with missing-slug on the same validation branch; no existing expectation changed beyond the deletion

eee38502e2 test(satellite-plan-trim-area): network-plan 120 to 103 cases
Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts trimmed 17 of 120 cases: halt-code pins on loud refusals and redundant second vectors, each deletion reason in the commit body; no existing expectation changed beyond the deletions

c44b035fc7 test(satellite-plan-trim-area): arch-plan small files trim
Test-Change: .claude/skills/arch-plan-satellite-network/test/artifact-contracts.test.ts trimmed 2 cases: source-shape grep scans, no keep reason; no existing expectation changed beyond the deletions
Test-Change: .claude/skills/arch-plan-satellite-network/test/slot-planner.test.ts trimmed 1 case: source-text regex pin, no keep reason; no existing expectation changed beyond the deletion
Test-Change: .claude/skills/arch-plan-satellite-network/test/init-early-check.test.ts trimmed 1 case: CLI replay redundant with in-process recorded-reply cases; no existing expectation changed beyond the deletion
Test-Change: .claude/skills/arch-plan-satellite-network/test/init.test.ts trimmed 7 cases: duplicate halt rows on the same branches, halt-code pins on loud refusals, CLI wiring smoke; no existing expectation changed beyond the deletions
Test-Change: .claude/skills/arch-plan-satellite-network/test/link-allocator.test.ts trimmed 2 cases: halt-code pins on loud refusals; no existing expectation changed beyond the deletions
Test-Change: .claude/skills/arch-plan-satellite-network/test/schema-mapper.test.ts trimmed 2 cases: redundant with the kept missing-token case on the same input-missing branch; no existing expectation changed beyond the deletions

043add46cb test(satellite-plan-trim-area): site-draws and arch-discover trims
Test-Change: .claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts trimmed 1 case: redundant with the size-matrix draw test and the exhaustion halt; no existing expectation changed beyond the deletion
Test-Change: .claude/skills/arch-discover-providers/test/topic-facts.test.ts trimmed 1 case: redundant with the EPA regression case on the same print path; no existing expectation changed beyond the deletion
Test-Change: .claude/skills/arch-discover-providers/test/build-providers.test.ts trimmed 2 cases: dossier label copy detail, no keep reason; no existing expectation changed beyond the deletions
Test-Change: .claude/skills/arch-discover-providers/test/build-pools.test.ts trimmed 6 cases: duplicate halt rows on the same validation and sizing branches; no existing expectation changed beyond the deletions

9ce4623bb9 test(satellite-plan-trim-area): runner test trims
Test-Change: .claude/workflow/scripts/run-satellite-update-replay.test.ts trimmed 4 cases: env-composition copy test and in-harness flag plumbing rows, no keep reason; no existing expectation changed beyond the deletions
Test-Change: .claude/workflow/scripts/run-satellite-cadence-capture.test.ts trimmed 2 cases: static source-content pins, harness self-checks; no existing expectation changed beyond the deletions

2bb0845416 test(satellite-plan-trim-area): discard two redundant rows
Test-Change: .claude/skills/admin-satellite-discard/test/reject-branch.test.ts trimmed 1 case: redundant with the fuller partial-reject case; no existing expectation changed beyond the deletion
Test-Change: .claude/skills/admin-satellite-discard/test/edge-cases.test.ts trimmed 1 case: detail pin subsumed by the peer-isolation case; no existing expectation changed beyond the deletion

7e7d9dce6d test(satellite-plan-trim-area): dead helpers after init trims
Test-Change: .claude/skills/arch-plan-satellite-network/test/init.test.ts removed dead helpers (spawnInitCli, SPAWN_SEED, closedCycle) left unused by the earlier deletions; no existing expectation changed

188a9a4954 test(satellite-plan-trim-area): delete anatomy acceptance.test.ts
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts deleted: no keep reason after redundant-case analysis, each ground covered by a named network-plan case or pool-smell-rows; no surviving expectation changed

71e8eb4196 test(satellite-plan-trim-area): orphan fixture sweep after acceptance deletion
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/jaccard-threshold.fixture.json deleted: orphan of the deleted acceptance.test.ts, no surviving reader
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/providers-inactive.json deleted: orphan of the deleted acceptance.test.ts, no surviving reader
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/providers-undersized.json deleted: orphan of the deleted acceptance.test.ts, no surviving reader
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/personas/persona-02.json deleted: orphan of the deleted acceptance.test.ts, no surviving reader
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/personas/persona-03.json deleted: orphan of the deleted acceptance.test.ts, no surviving reader
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/personas/persona-04.json deleted: orphan of the deleted acceptance.test.ts, no surviving reader
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/personas/persona-05.json deleted: orphan of the deleted acceptance.test.ts, no surviving reader
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/personas/persona-06.json deleted: orphan of the deleted acceptance.test.ts, no surviving reader
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/personas/persona-07.json deleted: orphan of the deleted acceptance.test.ts, no surviving reader
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/personas/persona-08.json deleted: orphan of the deleted acceptance.test.ts, no surviving reader
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/personas/persona-09.json deleted: orphan of the deleted acceptance.test.ts, no surviving reader
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/personas/persona-10.json deleted: orphan of the deleted acceptance.test.ts, no surviving reader
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/personas/persona-about.json deleted: orphan of the deleted acceptance.test.ts, no surviving reader

ed0eb642f1 test(satellite-plan-trim-area): restore the three liveHosting cases
Test-Change: .claude/workflow/scripts/run-satellite-update-replay.test.ts restored 3 cases: liveHosting gate rows are money/spend boundary logic, not harness plumbing; no existing expectation changed

```

### Disposition

Repaired the merge conflict. No Handed to A items or Operator actions. Ready to return to merge with the new leaf-green receipt.
